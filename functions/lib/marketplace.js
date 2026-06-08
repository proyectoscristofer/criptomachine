"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.buyMarketplaceListing = exports.cancelMarketplaceListing = exports.sellAsicToSystem = exports.listAsicForSale = void 0;
const admin = __importStar(require("firebase-admin"));
const logger_1 = require("firebase-functions/logger");
const callable_1 = require("./callable");
const security_1 = require("./security");
const machines_1 = require("./machines");
const marketplacePricing_1 = require("./marketplacePricing");
const systemBuybackPricing_1 = require("./systemBuybackPricing");
const machineBalance_1 = require("./machineBalance");
const farmSlots_1 = require("./farmSlots");
const userTransactions_1 = require("./userTransactions");
function getDb() {
    return admin.firestore();
}
const LISTINGS = 'marketplace_listings';
exports.listAsicForSale = (0, callable_1.economyOnCall)('listAsicForSale', async (data, auth) => {
    const uid = auth.uid;
    const asicId = String(data?.asicId ?? '');
    const askingPrice = Number(data?.askingPrice);
    if (!asicId) {
        throw new callable_1.HttpsError('invalid-argument', 'ASIC ID required');
    }
    if (!Number.isFinite(askingPrice) || askingPrice <= 0) {
        throw new callable_1.HttpsError('invalid-argument', 'Indica un precio válido');
    }
    const sellerEmail = (auth.token.email || '').trim().toLowerCase();
    const result = await getDb().runTransaction(async (transaction) => {
        const farmRef = getDb().collection('farms').doc(uid);
        const farmSnap = await transaction.get(farmRef);
        if (!farmSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'Granja no encontrada');
        }
        const farm = farmSnap.data();
        (0, security_1.assertFarmIntegrity)(farm.asics, machines_1.MACHINE_CONFIGS);
        const listedQuery = getDb().collection(LISTINGS).where('sellerId', '==', uid);
        const listedSnap = await transaction.get(listedQuery);
        for (const doc of listedSnap.docs) {
            const listing = doc.data();
            if (listing.asic?.id === asicId) {
                throw new callable_1.HttpsError('failed-precondition', 'Esta máquina ya está en el marketplace');
            }
        }
        const idx = farm.asics.findIndex((a) => a.id === asicId);
        if (idx < 0) {
            throw new callable_1.HttpsError('not-found', 'Máquina no encontrada en tu granja');
        }
        const asic = farm.asics[idx];
        if (asic.disasterPaused) {
            throw new callable_1.HttpsError('failed-precondition', 'Reanuda la máquina antes de venderla');
        }
        const breakdown = (0, marketplacePricing_1.suggestMarketplacePrice)(asic);
        if (askingPrice < breakdown.minPrice || askingPrice > breakdown.maxPrice) {
            throw new callable_1.HttpsError('invalid-argument', `Precio fuera de rango (${breakdown.minPrice}–${breakdown.maxPrice} MCM)`);
        }
        const listingId = `listing-${uid}-${Date.now()}`;
        const listing = {
            id: listingId,
            sellerId: uid,
            sellerEmail,
            asic: { ...asic },
            askingPrice: (0, security_1.round2)(askingPrice),
            suggestedPrice: breakdown.suggestedPrice,
            listedAt: Date.now(),
        };
        const updatedAsics = farm.asics.filter((a) => a.id !== asicId);
        (0, security_1.assertFarmIntegrity)(updatedAsics, machines_1.MACHINE_CONFIGS);
        const totals = (0, security_1.recalcFarmTotalsFromAsics)(updatedAsics);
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
    logger_1.logger.info('listAsicForSale', { uid, asicId });
    return result;
});
exports.sellAsicToSystem = (0, callable_1.economyOnCall)('sellAsicToSystem', async (data, auth) => {
    const uid = auth.uid;
    const asicId = String(data?.asicId ?? '');
    if (!asicId) {
        throw new callable_1.HttpsError('invalid-argument', 'ASIC ID required');
    }
    const result = await getDb().runTransaction(async (transaction) => {
        const userRef = getDb().collection('users').doc(uid);
        const farmRef = getDb().collection('farms').doc(uid);
        const [userSnap, farmSnap] = await Promise.all([
            transaction.get(userRef),
            transaction.get(farmRef),
        ]);
        if (!userSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'Usuario no encontrado');
        }
        if (!farmSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'Granja no encontrada');
        }
        const user = userSnap.data();
        const farm = farmSnap.data();
        (0, security_1.assertFarmIntegrity)(farm.asics, machines_1.MACHINE_CONFIGS);
        const listedQuery = getDb().collection(LISTINGS).where('sellerId', '==', uid);
        const listedSnap = await transaction.get(listedQuery);
        for (const doc of listedSnap.docs) {
            const listing = doc.data();
            if (listing.asic?.id === asicId) {
                throw new callable_1.HttpsError('failed-precondition', 'Cancela el anuncio del marketplace antes de vender al sistema');
            }
        }
        const idx = farm.asics.findIndex((a) => a.id === asicId);
        if (idx < 0) {
            throw new callable_1.HttpsError('not-found', 'Máquina no encontrada en tu granja');
        }
        const asic = farm.asics[idx];
        if (asic.disasterPaused) {
            throw new callable_1.HttpsError('failed-precondition', 'Reanuda la máquina antes de venderla');
        }
        if (Date.now() - asic.boughtAt < systemBuybackPricing_1.SYSTEM_SELL_COOLDOWN_MS) {
            throw new callable_1.HttpsError('failed-precondition', 'Debes esperar 24 h tras comprar o fusionar antes de vender al sistema');
        }
        const buybackPrice = (0, systemBuybackPricing_1.getSystemBuybackPrice)(asic.type);
        if (buybackPrice <= 0) {
            throw new callable_1.HttpsError('failed-precondition', 'Esta máquina no puede venderse al sistema');
        }
        const updatedAsics = farm.asics.filter((a) => a.id !== asicId);
        (0, security_1.assertFarmIntegrity)(updatedAsics, machines_1.MACHINE_CONFIGS);
        const totals = (0, security_1.recalcFarmTotalsFromAsics)(updatedAsics);
        const newBalance = (0, security_1.round2)(user.balance + buybackPrice);
        (0, security_1.assertBalance)(newBalance);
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
        await (0, userTransactions_1.logUserTransaction)({
            uid,
            type: 'marketplace_sale',
            amountMcm: result.data.buybackPrice,
            machineType: result.data.machineType,
            asicId: result.data.asicId,
        });
    }
    logger_1.logger.info('sellAsicToSystem', { uid, asicId });
    return result;
});
exports.cancelMarketplaceListing = (0, callable_1.economyOnCall)('cancelMarketplaceListing', async (data, auth) => {
    const uid = auth.uid;
    const listingId = String(data?.listingId ?? '');
    if (!listingId) {
        throw new callable_1.HttpsError('invalid-argument', 'Listing ID required');
    }
    const result = await getDb().runTransaction(async (transaction) => {
        const listingRef = getDb().collection(LISTINGS).doc(listingId);
        const listingSnap = await transaction.get(listingRef);
        if (!listingSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'Anuncio no encontrado');
        }
        const listing = listingSnap.data();
        if (listing.sellerId !== uid) {
            throw new callable_1.HttpsError('permission-denied', 'Solo puedes cancelar tus propios anuncios');
        }
        const farmRef = getDb().collection('farms').doc(uid);
        const farmSnap = await transaction.get(farmRef);
        if (!farmSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'Granja no encontrada');
        }
        const userRef = getDb().collection('users').doc(uid);
        const userSnap = await transaction.get(userRef);
        if (!userSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'Usuario no encontrado');
        }
        const user = userSnap.data();
        const farm = farmSnap.data();
        (0, farmSlots_1.assertFarmHasSlotForMachine)(farm.asics.length, user);
        const returned = { ...listing.asic };
        const updatedAsics = [...farm.asics, returned];
        (0, security_1.assertFarmIntegrity)(updatedAsics, machines_1.MACHINE_CONFIGS);
        const totals = (0, security_1.recalcFarmTotalsFromAsics)(updatedAsics);
        transaction.update(farmRef, {
            asics: updatedAsics,
            ...totals,
            updatedAt: Date.now(),
        });
        transaction.delete(listingRef);
        return {
            success: true,
            message: 'Anuncio cancelado · máquina devuelta a tu granja',
            data: { asicId: returned.id, listingId },
        };
    });
    logger_1.logger.info('cancelMarketplaceListing', { uid, listingId });
    return result;
});
exports.buyMarketplaceListing = (0, callable_1.economyOnCall)('buyMarketplaceListing', async (data, auth) => {
    const buyerUid = auth.uid;
    const listingId = String(data?.listingId ?? '');
    if (!listingId) {
        throw new callable_1.HttpsError('invalid-argument', 'Listing ID required');
    }
    const result = await getDb().runTransaction(async (transaction) => {
        const listingRef = getDb().collection(LISTINGS).doc(listingId);
        const listingSnap = await transaction.get(listingRef);
        if (!listingSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'Anuncio no encontrado');
        }
        const listing = listingSnap.data();
        if (listing.sellerId === buyerUid) {
            throw new callable_1.HttpsError('failed-precondition', 'No puedes comprar tu propio anuncio');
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
            throw new callable_1.HttpsError('not-found', 'Comprador no encontrado');
        }
        if (!sellerSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'Vendedor no encontrado');
        }
        if (!buyerFarmSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'Granja del comprador no encontrada');
        }
        const buyer = buyerSnap.data();
        const seller = sellerSnap.data();
        const buyerFarm = buyerFarmSnap.data();
        const price = listing.askingPrice;
        if (buyer.balance < price) {
            throw new callable_1.HttpsError('failed-precondition', 'Saldo insuficiente');
        }
        (0, farmSlots_1.assertFarmHasSlotForMachine)(buyerFarm.asics.length, buyer);
        const purchased = {
            ...listing.asic,
            id: `${listing.asic.type}-bought-${Date.now()}`,
            boughtAt: Date.now(),
            lastClaim: Date.now(),
            lastEnergyPaid: Date.now(),
            nextRepairDue: Date.now() + machineBalance_1.REPAIR_CYCLE_MS,
        };
        const updatedBuyerAsics = [...buyerFarm.asics, purchased];
        (0, security_1.assertFarmIntegrity)(updatedBuyerAsics, machines_1.MACHINE_CONFIGS);
        const totals = (0, security_1.recalcFarmTotalsFromAsics)(updatedBuyerAsics);
        const newBuyerBalance = (0, security_1.round2)(buyer.balance - price);
        const newSellerBalance = (0, security_1.round2)(seller.balance + price);
        (0, security_1.assertBalance)(newBuyerBalance);
        (0, security_1.assertBalance)(newSellerBalance);
        transaction.update(buyerRef, {
            balance: newBuyerBalance,
            updatedAt: Date.now(),
        });
        transaction.update(sellerRef, {
            balance: newSellerBalance,
            updatedAt: Date.now(),
        });
        transaction.update(buyerFarmRef, {
            asics: updatedBuyerAsics,
            ...totals,
            updatedAt: Date.now(),
        });
        transaction.delete(listingRef);
        return {
            success: true,
            message: 'Compra realizada · máquina añadida a tu granja',
            data: {
                asicId: purchased.id,
                price,
                newBalance: newBuyerBalance,
                listingId,
                sellerId: listing.sellerId,
                sellerAsicId: listing.asic.id,
                machineType: listing.asic.type,
            },
        };
    });
    if (result.success && result.data) {
        const price = result.data.price;
        const machineType = result.data.machineType;
        const listingIdLogged = result.data.listingId;
        const asicId = result.data.asicId;
        const sellerId = result.data.sellerId;
        const sellerAsicId = result.data.sellerAsicId;
        await Promise.all([
            (0, userTransactions_1.logUserTransaction)({
                uid: buyerUid,
                type: 'marketplace_purchase',
                amountMcm: price,
                machineType,
                listingId: listingIdLogged,
                asicId,
            }),
            (0, userTransactions_1.logUserTransaction)({
                uid: sellerId,
                type: 'marketplace_sale',
                amountMcm: price,
                machineType,
                listingId: listingIdLogged,
                asicId: sellerAsicId,
            }),
        ]);
    }
    logger_1.logger.info('buyMarketplaceListing', { buyerUid, listingId });
    return result;
});
//# sourceMappingURL=marketplace.js.map