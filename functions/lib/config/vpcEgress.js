"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VPC_EGRESS_CONNECTOR = void 0;
exports.getVpcEgressOptions = getVpcEgressOptions;
exports.isVpcEgressEnabled = isVpcEgressEnabled;
/** Serverless VPC Access connector (us-central1). Created by scripts/setup-static-egress.mjs */
exports.VPC_EGRESS_CONNECTOR = 'mcm-functions-egress';
/** PayKassa withdraw API requires a whitelisted egress IP — route via Cloud NAT when configured. */
function getVpcEgressOptions() {
    if (process.env.FUNCTIONS_VPC_EGRESS_DISABLED === 'true')
        return {};
    const connector = process.env.FUNCTIONS_VPC_CONNECTOR?.trim() || exports.VPC_EGRESS_CONNECTOR;
    return {
        vpcConnector: connector,
        vpcConnectorEgressSettings: 'ALL_TRAFFIC',
    };
}
function isVpcEgressEnabled() {
    return Object.keys(getVpcEgressOptions()).length > 0;
}
//# sourceMappingURL=vpcEgress.js.map