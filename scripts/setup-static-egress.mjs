#!/usr/bin/env node
/**
 * Provisions static egress IP for Firebase Cloud Functions (PayKassa withdrawals).
 *
 * Creates: VPC network, VPC connector, Cloud Router, Cloud NAT, regional static IP.
 *
 * Usage:
 *   node scripts/setup-static-egress.mjs
 *   node scripts/setup-static-egress.mjs --project studio-504420323-4ac72
 *
 * After success:
 *   1. Paste the printed IP into PayKassa → API » Request IP
 *   2. firebase deploy --only functions
 */

import { spawnSync } from 'node:child_process';

const PROJECT = process.argv.includes('--project')
  ? process.argv[process.argv.indexOf('--project') + 1]
  : 'studio-504420323-4ac72';
const REGION = 'us-central1';
const VPC = 'mcm-vpc';
const CONNECTOR = 'mcm-functions-egress';
const CONNECTOR_RANGE = '10.8.0.0/28';
const STATIC_IP = 'mcm-functions-egress-ip';
const ROUTER = 'mcm-functions-router';
const NAT = 'mcm-functions-nat';

function run(cmd, args, { ignoreError = false } = {}) {
  const label = `gcloud ${args.join(' ')}`;
  console.log(`\n→ ${label}`);
  const res = spawnSync(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32' });
  if (res.status !== 0 && !ignoreError) {
    throw new Error(`Command failed: ${label}`);
  }
  return res.status === 0;
}

function gcloud(...args) {
  return run('gcloud', ['--project', PROJECT, ...args]);
}

function exists(resource, ...describeArgs) {
  return run('gcloud', ['--project', PROJECT, ...describeArgs], { ignoreError: true });
}

async function main() {
  console.log(`Project: ${PROJECT} | Region: ${REGION}`);

  gcloud('config', 'set', 'project', PROJECT);

  gcloud('services', 'enable', 'vpcaccess.googleapis.com', 'compute.googleapis.com', 'run.googleapis.com');

  if (!exists('vpc', 'compute', 'networks', 'describe', VPC)) {
    gcloud('compute', 'networks', 'create', VPC, '--subnet-mode=custom');
  } else {
    console.log(`\n✓ VPC ${VPC} already exists`);
  }

  if (!exists('ip', 'compute', 'addresses', 'describe', STATIC_IP, `--region=${REGION}`)) {
    gcloud('compute', 'addresses', 'create', STATIC_IP, `--region=${REGION}`);
  } else {
    console.log(`\n✓ Static IP ${STATIC_IP} already exists`);
  }

  if (
    !exists(
      'connector',
      'compute',
      'networks',
      'vpc-access',
      'connectors',
      'describe',
      CONNECTOR,
      `--region=${REGION}`
    )
  ) {
    gcloud(
      'compute',
      'networks',
      'vpc-access',
      'connectors',
      'create',
      CONNECTOR,
      `--region=${REGION}`,
      `--network=${VPC}`,
      `--range=${CONNECTOR_RANGE}`
    );
    console.log('\n⏳ Waiting for VPC connector (can take 2–5 min)...');
    gcloud(
      'compute',
      'networks',
      'vpc-access',
      'connectors',
      'describe',
      CONNECTOR,
      `--region=${REGION}`,
      '--format=value(state)'
    );
  } else {
    console.log(`\n✓ VPC connector ${CONNECTOR} already exists`);
  }

  if (!exists('router', 'compute', 'routers', 'describe', ROUTER, `--region=${REGION}`)) {
    gcloud('compute', 'routers', 'create', ROUTER, `--network=${VPC}`, `--region=${REGION}`);
  } else {
    console.log(`\n✓ Router ${ROUTER} already exists`);
  }

  if (!exists('nat', 'compute', 'routers', 'nats', 'describe', NAT, `--router=${ROUTER}`, `--region=${REGION}`)) {
    gcloud(
      'compute',
      'routers',
      'nats',
      'create',
      NAT,
      `--router=${ROUTER}`,
      `--region=${REGION}`,
      '--nat-all-subnet-ip-ranges',
      `--nat-external-ip-pool=${STATIC_IP}`,
      '--enable-logging'
    );
  } else {
    console.log(`\n✓ Cloud NAT ${NAT} already exists`);
  }

  const ipRes = spawnSync(
    'gcloud',
    [
      '--project',
      PROJECT,
      'compute',
      'addresses',
      'describe',
      STATIC_IP,
      `--region=${REGION}`,
      '--format=value(address)',
    ],
    { encoding: 'utf8', shell: process.platform === 'win32' }
  );
  const egressIp = (ipRes.stdout || '').trim();

  console.log('\n════════════════════════════════════════════════════════');
  console.log(' Static egress IP (add to PayKassa → Request IP):');
  console.log(`   ${egressIp || '(run describe manually)'}`);
  console.log(' VPC connector name (already wired in code):');
  console.log(`   ${CONNECTOR}`);
  console.log(' Next steps:');
  console.log('   1. Plisio → Site settings → Request IP = IP above');
  console.log('   2. Uncheck "Disable withdrawal via API"');
  console.log('   3. cd functions && npm run build && cd ..');
  console.log('   4. firebase deploy --only functions');
  console.log('════════════════════════════════════════════════════════\n');
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
