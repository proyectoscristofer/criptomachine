import * as admin from 'firebase-admin';
import { logger } from 'firebase-functions/logger';
import { HttpsError, economyOnCall } from './callable';
import {
  assertBalance,
  assertFarmIntegrity,
  recalcFarmTotalsFromAsics,
  round2,
} from './security';
import { MACHINE_CONFIGS } from './machines';
import { suggestMarketplacePrice } from './marketplacePricing';
import {
  getSystemBuybackPrice,
  SYSTEM_SELL_COOLDOWN_MS,
  SYSTEM_SELL_COOLDOWN_MINUTES,
} from './systemBuybackPricing';
import { REPAIR_CYCLE_MS } from './machineBalance';
import { addMachineToFarmOrInventory } from './inventory';
import { logUserTransaction } from './userTransactions';

function getDb() {
  return admin.firestore();
}

interface ASIC {
  id: string;
  type: string;
  level: number;
  status: 'active' | 'offline' | 'broken' | 'maintenance';
  durability: number;
  maxDurability?: number;
  energyCost: number;
  production: number;
  lastClaim: number;
  lastEnergyPaid?: number;
  createdAt: number;
  boughtAt: number;
  nextRepairDue?: number;
  offlineSince?: number;
  disasterPaused?: boolean;
  profitMultiplier?: number;
  totalEarned?: number;
}

interface Farm {
  uid: string;
  asics: ASIC[];
  totalProduction: number;
  totalEnergyCost: number;
  createdAt: number;
  updatedAt: number;
}

interface User {
  uid: string;
  email: string;
  balance: number;
  coupons: number;
  farmExtraSlots?: number;
}

interface MarketplaceListing {
  id: string;
  sellerId: string;
  sellerEmail: string;
  asic: ASIC;
  askingPrice: number;
  suggestedPrice: number;
  listedAt: number;
}

const LISTINGS = 'marketplace_listings';

export const listAsicForSale = economyOnCall(
  'listAsicForSale',
  async (data, auth) => {
    const uid = auth.uid;
    const asicId = String(data?.asicId ?? '');
    const askingPrice = Number(data?.askingPrice);

    if (!asicId) {
      throw new HttpsError('invalid-argument', 'ASIC ID required');
    }
    if (!Number.isFinite(askingPrice) || askingPrice <= 0) {
      throw new HttpsError('invalid-argument', 'Indica un precio válido');
    }

    const sellerEmail = (auth.token.email || '').trim().toLowerCase();

    const result = await getDb().runTransaction(async (transaction) => {
      const farmRef = getDb().collection('farms').doc(uid);
      const farmSnap = await transaction.get(farmRef);
      if (!farmSnap.exists) {
        throw new HttpsError('not-found', 'Granja no encontrada');
      }

      const farm = farmSnap.data() as Farm;
      assertFarmIntegrity(farm.asics, MACHINE_CONFIGS);

      const listedQuery = getDb().collection(LISTINGS).where('sellerId', '==', uid);
      const listedSnap = await transaction.get(listedQuery);
      for (const doc of listedSnap.docs) {
        const listing = doc.data() as MarketplaceListing;
        if (listing.asic?.id === asicId) {
          throw new HttpsError('failed-precondition', 'Esta máquina ya está en el marketplace');
        }
      }

      const idx = farm.asics.findIndex((a) => a.id === asicId);
      if (idx < 0) {
        throw new HttpsError('not-found', 'Máquina no encontrada en tu granja');
      }

      const asic = farm.asics[idx];
      if (asic.disasterPaused) {
        throw new HttpsError('failed-precondition', 'Reanuda la máquina antes de venderla');
      }

      if (Date.now() - asic.boughtAt < SYSTEM_SELL_COOLDOWN_MS) {
        throw new HttpsError(
          'failed-precondition',
          `Debes esperar ${SYSTEM_SELL_COOLDOWN_MINUTES} min tras comprar o fusionar antes de vender`
        );
      }

      const breakdown = suggestMarketplacePrice(asic);
      if (askingPrice < breakdown.minPrice || askingPrice > breakdown.maxPrice) {
        throw new HttpsError(
          'invalid-argument',
          `Precio fuera de rango (${breakdown.minPrice}–${breakdown.maxPrice} MCM)`
        );
      }

      const listingId = `listing-${uid}-${Date.now()}`;
      const listing: MarketplaceListing = {
        id: listingId,
        sellerId: uid,
        sellerEmail,
        asic: { ...asic },
        askingPrice: round2(askingPrice),
        suggestedPrice: breakdown.suggestedPrice,
        listedAt: Date.now(),
      };

      const updatedAsics = farm.asics.filter((a) => a.id !== asicId);
      assertFarmIntegrity(updatedAsics, MACHINE_CONFIGS);
      const totals = recalcFarmTotalsFromAsics(updatedAsics);

      transaction.update(farmRef, {
        asics: updatedAsics,
        ...totals,
        updatedAt: Date.now(),
      });
      transaction.set(getDb().collection(LISTINGS).doc(listingId), listing);

      return {
        success: true,
        message: 'Anuncio publicado en el marketplace',
        data: {
          listingId,
          askingPrice: listing.askingPrice,
          suggestedPrice: listing.suggestedPrice,
        },
      };
    });

    logger.info('listAsicForSale', { uid, asicId });
    return result;
  }
);

export const sellAsicToSystem = economyOnCall(
  'sellAsicToSystem',
  async (data, auth) => {
    const uid = auth.uid;
    const asicId = String(data?.asicId ?? '');

    if (!asicId) {
      throw new HttpsError('invalid-argument', 'ASIC ID required');
    }

    const result = await getDb().runTransaction(async (transaction) => {
      const userRef = getDb().collection('users').doc(uid);
      const farmRef = getDb().collection('farms').doc(uid);

      const [userSnap, farmSnap] = await Promise.all([
        transaction.get(userRef),
        transaction.get(farmRef),
      ]);

      if (!userSnap.exists) {
        throw new HttpsError('not-found', 'Usuario no encontrado');
      }
      if (!farmSnap.exists) {
        throw new HttpsError('not-found', 'Granja no encontrada');
      }

      const user = userSnap.data() as User;
      const farm = farmSnap.data() as Farm;
      assertFarmIntegrity(farm.asics, MACHINE_CONFIGS);

      const listedQuery = getDb().collection(LISTINGS).where('sellerId', '==', uid);
      const listedSnap = await transaction.get(listedQuery);
      for (const doc of listedSnap.docs) {
        const listing = doc.data() as MarketplaceListing;
        if (listing.asic?.id === asicId) {
          throw new HttpsError(
            'failed-precondition',
            'Cancela el anuncio del marketplace antes de vender al sistema'
          );
        }
      }

      const idx = farm.asics.findIndex((a) => a.id === asicId);
      if (idx < 0) {
        throw new HttpsError('not-found', 'Máquina no encontrada en tu granja');
      }

      const asic = farm.asics[idx];
      if (asic.disasterPaused) {
        throw new HttpsError('failed-precondition', 'Reanuda la máquina antes de venderla');
      }

      if (Date.now() - asic.boughtAt < SYSTEM_SELL_COOLDOWN_MS) {
        throw new HttpsError(
          'failed-precondition',
          `Debes esperar ${SYSTEM_SELL_COOLDOWN_MINUTES} min tras comprar o fusionar antes de vender`
        );
      }

      const buybackPrice = getSystemBuybackPrice(asic.type);
      if (buybackPrice <= 0) {
        throw new HttpsError('failed-precondition', 'Esta máquina no puede venderse al sistema');
      }

      const updatedAsics = farm.asics.filter((a) => a.id !== asicId);
      assertFarmIntegrity(updatedAsics, MACHINE_CONFIGS);
      const totals = recalcFarmTotalsFromAsics(updatedAsics);

      const newBalance = round2(user.balance + buybackPrice);
      assertBalance(newBalance);

      transaction.update(userRef, {
        balance: newBalance,
        updatedAt: Date.now(),
      });
      transaction.update(farmRef, {
        asics: updatedAsics,
        ...totals,
        updatedAt: Date.now(),
      });

      return {
        success: true,
        message: `Vendiste al sistema por ${buybackPrice} MCM`,
        data: {
          asicId,
          buybackPrice,
          newBalance,
          machineType: asic.type,
        },
      };
    });

    if (result.success && result.data) {
      await logUserTransaction({
        uid,
        type: 'marketplace_sale',
        amountMcm: result.data.buybackPrice as number,
        machineType: result.data.machineType as string,
        asicId: result.data.asicId as string,
      });
    }

    logger.info('sellAsicToSystem', { uid, asicId });
    return result;
  }
);

export const cancelMarketplaceListing = economyOnCall(
  'cancelMarketplaceListing',
  async (data, auth) => {
    const uid = auth.uid;
    const listingId = String(data?.listingId ?? '');
    if (!listingId) {
      throw new HttpsError('invalid-argument', 'Listing ID required');
    }

    const result = await getDb().runTransaction(async (transaction) => {
      const listingRef = getDb().collection(LISTINGS).doc(listingId);
      const listingSnap = await transaction.get(listingRef);
      if (!listingSnap.exists) {
        throw new HttpsError('not-found', 'Anuncio no encontrado');
      }

      const listing = listingSnap.data() as MarketplaceListing;
      if (listing.sellerId !== uid) {
        throw new HttpsError('permission-denied', 'Solo puedes cancelar tus propios anuncios');
      }

      const farmRef = getDb().collection('farms').doc(uid);
      const farmSnap = await transaction.get(farmRef);
      if (!farmSnap.exists) {
        throw new HttpsError('not-found', 'Granja no encontrada');
      }

      const userRef = getDb().collection('users').doc(uid);
      const userSnap = await transaction.get(userRef);
      if (!userSnap.exists) {
        throw new HttpsError('not-found', 'Usuario no encontrado');
      }
      const user = userSnap.data() as User;
      const farm = farmSnap.data() as Farm;
      const returned = { ...listing.asic };

      const { destination } = await addMachineToFarmOrInventory(
        transaction,
        uid,
        returned,
        user
      );

      transaction.delete(listingRef);

      return {
        success: true,
        message:
          destination === 'inventory'
            ? 'Anuncio cancelado · máquina enviada a tu inventario'
            : 'Anuncio cancelado · máquina devuelta a tu granja',
        data: { asicId: returned.id, listingId, destination },
      };
    });

    logger.info('cancelMarketplaceListing', { uid, listingId });
    return result;
  }
);

export const buyMarketplaceListing = economyOnCall(
  'buyMarketplaceListing',
  async (data, auth) => {
    const buyerUid = auth.uid;
    const listingId = String(data?.listingId ?? '');
    if (!listingId) {
      throw new HttpsError('invalid-argument', 'Listing ID required');
    }

    const result = await getDb().runTransaction(async (transaction) => {
      const listingRef = getDb().collection(LISTINGS).doc(listingId);
      const listingSnap = await transaction.get(listingRef);
      if (!listingSnap.exists) {
        throw new HttpsError('not-found', 'Anuncio no encontrado');
      }

      const listing = listingSnap.data() as MarketplaceListing;
      if (listing.sellerId === buyerUid) {
        throw new HttpsError('failed-precondition', 'No puedes comprar tu propio anuncio');
      }

      const buyerRef = getDb().collection('users').doc(buyerUid);
      const sellerRef = getDb().collection('users').doc(listing.sellerId);
      const buyerFarmRef = getDb().collection('farms').doc(buyerUid);

      const [buyerSnap, sellerSnap, buyerFarmSnap] = await Promise.all([
        transaction.get(buyerRef),
        transaction.get(sellerRef),
        transaction.get(buyerFarmRef),
      ]);

      if (!buyerSnap.exists) {
        throw new HttpsError('not-found', 'Comprador no encontrado');
      }
      if (!sellerSnap.exists) {
        throw new HttpsError('not-found', 'Vendedor no encontrado');
      }
      if (!buyerFarmSnap.exists) {
        throw new HttpsError('not-found', 'Granja del comprador no encontrada');
      }

      const buyer = buyerSnap.data() as User;
      const seller = sellerSnap.data() as User;
      const buyerFarm = buyerFarmSnap.data() as Farm;
      const price = listing.askingPrice;

      if (buyer.balance < price) {
        throw new HttpsError('failed-precondition', 'Saldo insuficiente');
      }

      const purchased: ASIC = {
        ...listing.asic,
        id: `${listing.asic.type}-bought-${Date.now()}`,
        boughtAt: Date.now(),
        lastClaim: Date.now(),
        lastEnergyPaid: Date.now(),
        nextRepairDue: Date.now() + REPAIR_CYCLE_MS,
      };

      const { destination } = await addMachineToFarmOrInventory(
        transaction,
        buyerUid,
        purchased,
        buyer
      );

      const newBuyerBalance = round2(buyer.balance - price);
      const newSellerBalance = round2(seller.balance + price);
      assertBalance(newBuyerBalance);
      assertBalance(newSellerBalance);

      transaction.update(buyerRef, {
        balance: newBuyerBalance,
        updatedAt: Date.now(),
      });
      transaction.update(sellerRef, {
        balance: newSellerBalance,
        updatedAt: Date.now(),
      });
      transaction.delete(listingRef);

      return {
        success: true,
        message:
          destination === 'inventory'
            ? 'Compra realizada · máquina enviada a tu inventario'
            : 'Compra realizada · máquina añadida a tu granja',
        data: {
          asicId: purchased.id,
          price,
          newBalance: newBuyerBalance,
          listingId,
          sellerId: listing.sellerId,
          sellerAsicId: listing.asic.id,
          machineType: listing.asic.type,
          destination,
        },
      };
    });

    if (result.success && result.data) {
      const price = result.data.price as number;
      const machineType = result.data.machineType as string;
      const listingIdLogged = result.data.listingId as string;
      const asicId = result.data.asicId as string;
      const sellerId = result.data.sellerId as string;
      const sellerAsicId = result.data.sellerAsicId as string;

      await Promise.all([
        logUserTransaction({
          uid: buyerUid,
          type: 'marketplace_purchase',
          amountMcm: price,
          machineType,
          listingId: listingIdLogged,
          asicId,
        }),
        logUserTransaction({
          uid: sellerId,
          type: 'marketplace_sale',
          amountMcm: price,
          machineType,
          listingId: listingIdLogged,
          asicId: sellerAsicId,
        }),
      ]);
    }

    logger.info('buyMarketplaceListing', { buyerUid, listingId });
    return result;
  }
);
