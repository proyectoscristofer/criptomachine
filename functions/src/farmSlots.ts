import { logger } from 'firebase-functions/logger';
import { HttpsError, economyOnCall } from './callable';
import { assertBalance, round2 } from './security';
import {
  canAddMachineToFarm,
  getFarmExtraSlots,
  getFarmSlotCapacity,
  getNextFarmSlotPrice,
} from './config/farmSlots';
import { db } from './firebaseAdmin';

interface UserLike {
  balance: number;
  farmExtraSlots?: number;
}

export function assertFarmHasSlotForMachine(
  currentMachineCount: number,
  user: Pick<UserLike, 'farmExtraSlots'>
): void {
  if (!canAddMachineToFarm(currentMachineCount, user.farmExtraSlots)) {
    const capacity = getFarmSlotCapacity(user.farmExtraSlots);
    const nextPrice = getNextFarmSlotPrice(user.farmExtraSlots);
    throw new HttpsError(
      'failed-precondition',
      `Farm slot limit reached (${capacity}/${capacity}) · next slot ${nextPrice} MCM`
    );
  }
}

export const purchaseFarmSlot = economyOnCall('purchaseFarmSlot', async (_data, auth) => {
  try {
    if (!auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const uid = auth.uid;

    const result = await db.runTransaction(async (transaction) => {
      const userRef = db.collection('users').doc(uid);
      const userSnap = await transaction.get(userRef);

      if (!userSnap.exists) {
        throw new HttpsError('not-found', 'User not found');
      }

      const userData = userSnap.data() as UserLike;
      assertBalance(userData.balance);

      const extra = getFarmExtraSlots(userData.farmExtraSlots);
      const price = getNextFarmSlotPrice(extra);

      if (userData.balance < price) {
        throw new HttpsError('failed-precondition', 'Insufficient balance');
      }

      const newExtra = extra + 1;
      const newBalance = round2(userData.balance - price);
      const now = Date.now();

      transaction.update(userRef, {
        balance: newBalance,
        farmExtraSlots: newExtra,
        updatedAt: now,
      });

      return {
        success: true,
        message: `Farm slot purchased (${getFarmSlotCapacity(newExtra)} total)`,
        data: {
          farmExtraSlots: newExtra,
          slotCapacity: getFarmSlotCapacity(newExtra),
          price,
          newBalance,
          nextSlotPrice: getNextFarmSlotPrice(newExtra),
        },
      };
    });

    logger.info('purchaseFarmSlot completed', { uid });
    return result;
  } catch (error: unknown) {
    logger.error('purchaseFarmSlot error:', error);
    if (error instanceof HttpsError) throw error;
    throw new HttpsError('internal', error instanceof Error ? error.message : 'Unknown error');
  }
});
