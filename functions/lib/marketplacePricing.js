"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.suggestMarketplacePrice = suggestMarketplacePrice;
exports.catalogNetDaily = catalogNetDaily;
const machines_1 = require("./machines");
const REPAIR_CYCLE_DAYS = 7;
function round2(n) {
    return Math.round(n * 100) / 100;
}
/** Precio sugerido simplificado (servidor) para listados P2P */
function suggestMarketplacePrice(asic) {
    const cfg = machines_1.MACHINE_CONFIGS[asic.type];
    const catalogPrice = cfg?.price ?? 100;
    const maxDur = asic.maxDurability ?? 100;
    const condition = Math.max(0, Math.min(1, asic.durability / maxDur));
    const earned = asic.totalEarned ?? 0;
    const usageBonus = round2(Math.min(earned * 0.08, catalogPrice * 0.35));
    const suggested = round2(catalogPrice * (0.55 + condition * 0.25) + usageBonus);
    const minPrice = round2(suggested * 0.5);
    const maxPrice = round2(suggested * 2.5);
    return { suggestedPrice: suggested, minPrice, maxPrice };
}
function catalogNetDaily(type) {
    const cfg = machines_1.MACHINE_CONFIGS[type];
    if (!cfg)
        return 0;
    return cfg.production - cfg.energyCost - cfg.repairCost / REPAIR_CYCLE_DAYS;
}
//# sourceMappingURL=marketplacePricing.js.map