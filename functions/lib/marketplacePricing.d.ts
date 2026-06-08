interface AsicLike {
    type: string;
    durability: number;
    maxDurability?: number;
    totalEarned?: number;
}
/** Precio sugerido simplificado (servidor) para listados P2P */
export declare function suggestMarketplacePrice(asic: AsicLike): {
    suggestedPrice: number;
    minPrice: number;
    maxPrice: number;
};
export declare function catalogNetDaily(type: string): number;
export {};
//# sourceMappingURL=marketplacePricing.d.ts.map