/** Serverless VPC Access connector (us-central1). Created by scripts/setup-static-egress.mjs */
export const VPC_EGRESS_CONNECTOR = 'mcm-functions-egress';

export type VpcEgressSettings = {
  vpcConnector: string;
  vpcConnectorEgressSettings: 'ALL_TRAFFIC';
};

/** PayKassa withdraw API requires a whitelisted egress IP — route via Cloud NAT when configured. */
export function getVpcEgressOptions(): VpcEgressSettings | Record<string, never> {
  if (process.env.FUNCTIONS_VPC_EGRESS_DISABLED === 'true') return {};
  const connector = process.env.FUNCTIONS_VPC_CONNECTOR?.trim() || VPC_EGRESS_CONNECTOR;
  return {
    vpcConnector: connector,
    vpcConnectorEgressSettings: 'ALL_TRAFFIC',
  };
}

export function isVpcEgressEnabled(): boolean {
  return Object.keys(getVpcEgressOptions()).length > 0;
}
