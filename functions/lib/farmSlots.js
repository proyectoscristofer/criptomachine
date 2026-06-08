"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.purchaseFarmSlot = void 0;
exports.assertFarmHasSlotForMachine = assertFarmHasSlotForMachine;
const logger_1 = require("firebase-functions/logger");
const callable_1 = require("./callable");
const security_1 = require("./security");
const farmSlots_1 = require("./config/farmSlots");
const firebaseAdmin_1 = require("./firebaseAdmin");
function assertFarmHasSlotForMachine(currentMachineCount, user) {
    if (!(0, farmSlots_1.canAddMachineToFarm)(currentMachineCount, user.farmExtraSlots)) {
        const capacity = (0, farmSlots_1.getFarmSlotCapacity)(user.farmExtraSlots);
        const nextPrice = (0, farmSlots_1.getNextFarmSlotPrice)(user.farmExtraSlots);
        throw new callable_1.HttpsError('failed-precondition', `Farm slot limit reached (${capacity}/${capacity}) · next slot ${nextPrice} MCM`);
    }
}
exports.purchaseFarmSlot = (0, callable_1.economyOnCall)('purchaseFarmSlot', async (_data, auth) => {
    try {
        if (!auth) {
            throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        const uid = auth.uid;
        const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
            const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
            const userSnap = await transaction.get(userRef);
            if (!userSnap.exists) {
                throw new callable_1.HttpsError('not-found', 'User not found');
            }
            const userData = userSnap.data();
            (0, security_1.assertBalance)(userData.balance);
            const extra = (0, farmSlots_1.getFarmExtraSlots)(userData.farmExtraSlots);
            const price = (0, farmSlots_1.getNextFarmSlotPrice)(extra);
            if (userData.balance < price) {
                throw new callable_1.HttpsError('failed-precondition', 'Insufficient balance');
            }
            const newExtra = extra + 1;
            const newBalance = (0, security_1.round2)(userData.balance - price);
            const now = Date.now();
            transaction.update(userRef, {
                balance: newBalance,
                farmExtraSlots: newExtra,
                updatedAt: now,
            });
            return {
                success: true,
                message: `Farm slot purchased (${(0, farmSlots_1.getFarmSlotCapacity)(newExtra)} total)`,
                data: {
                    farmExtraSlots: newExtra,
                    slotCapacity: (0, farmSlots_1.getFarmSlotCapacity)(newExtra),
                    price,
                    newBalance,
                    nextSlotPrice: (0, farmSlots_1.getNextFarmSlotPrice)(newExtra),
                },
            };
        });
        logger_1.logger.info('purchaseFarmSlot completed', { uid });
        return result;
    }
    catch (error) {
        logger_1.logger.error('purchaseFarmSlot error:', error);
        if (error instanceof callable_1.HttpsError)
            throw error;
        throw new callable_1.HttpsError('internal', error instanceof Error ? error.message : 'Unknown error');
    }
});
//# sourceMappingURL=farmSlots.js.map