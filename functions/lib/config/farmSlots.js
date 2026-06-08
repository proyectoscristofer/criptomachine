"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FARM_SLOT_PRICE_BASE_MCM = exports.FARM_BASE_SLOTS = void 0;
exports.getFarmExtraSlots = getFarmExtraSlots;
exports.getFarmSlotCapacity = getFarmSlotCapacity;
exports.getNextFarmSlotPrice = getNextFarmSlotPrice;
exports.canAddMachineToFarm = canAddMachineToFarm;
exports.FARM_BASE_SLOTS = 4;
exports.FARM_SLOT_PRICE_BASE_MCM = 10;
function getFarmExtraSlots(extra) {
    return extra != null && extra > 0 ? Math.floor(extra) : 0;
}
function getFarmSlotCapacity(extraSlotsPurchased) {
    return exports.FARM_BASE_SLOTS + getFarmExtraSlots(extraSlotsPurchased);
}
function getNextFarmSlotPrice(extraSlotsPurchased) {
    const extra = getFarmExtraSlots(extraSlotsPurchased);
    return exports.FARM_SLOT_PRICE_BASE_MCM * 2 ** extra;
}
function canAddMachineToFarm(currentMachineCount, extraSlotsPurchased) {
    return currentMachineCount < getFarmSlotCapacity(extraSlotsPurchased);
}
//# sourceMappingURL=farmSlots.js.map