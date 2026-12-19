/** Serverless VPC Access connector (us-central1). Created by scripts/setup-static-egress.mjs */
export declare const VPC_EGRESS_CONNECTOR = "mcm-functions-egress";
export type VpcEgressSettings = {
    vpcConnector: string;
    vpcConnectorEgressSettings: 'ALL_TRAFFIC';
};
/** PayKassa withdraw API requires a whitelisted egress IP — route via Cloud NAT when configured. */
export declare function getVpcEgressOptions(): VpcEgressSettings | Record<string, never>;
export declare function isVpcEgressEnabled(): boolean;
//# sourceMappingURL=vpcEgress.d.ts.map