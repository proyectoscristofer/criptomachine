/* Reset de datos de juego en Firestore (proyecto studio-504420323-4ac72).
 * Mantiene: acceso (email/uid), nickname, seguridad (withdrawPin, withdrawalAddress, flags de bloqueo).
 * Resetea: balance, coupons, fragments, referralPoints, metaBot, farmExtraSlots, tutorial, welcomeBonus, createdAt.
 * Borra: farms, inventory, marketplace_listings, economy_ledger, withdrawals, crypto_deposits, referral_relations.
 * Uso: node reset.cjs <accessToken> [--yes]
 */
const fs = require('fs');
const path = require('path');

const PROJECT = 'studio-504420323-4ac72';
const TOKEN = process.argv[2];
const CONFIRM = process.argv.includes('--yes');
if (!TOKEN) {
  console.error('Falta access token');
  process.exit(1);
}
if (!CONFIRM) {
  console.error('Modo dry-run. Pasa --yes para ejecutar.');
}

const DATA_DIR = path.join(__dirname, 'data');
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;

function docName(col, id) {
  return `projects/${PROJECT}/databases/(default)/documents/${col}/${id}`;
}

async function commit(writes) {
  let total = 0;
  for (let i = 0; i < writes.length; i += 500) {
    const batch = writes.slice(i, i + 500);
    if (CONFIRM) {
      const res = await fetch(`${BASE}:commit`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ writes: batch }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`commit: ${res.status} ${text.slice(0, 300)}`);
      }
    }
    total += batch.length;
    console.log(`  batch ${Math.floor(i / 500) + 1}: ${batch.length} writes (${CONFIRM ? 'OK' : 'dry-run'})`);
  }
  return total;
}

function load(col) {
  const file = path.join(DATA_DIR, `${col}.json`);
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

(async () => {
  // 1) Actualizar users: resetear progreso, mantener acceso/seguridad
  const users = load('users');
  const now = Date.now();
  const userWrites = users.map((u) => {
    const id = u.name.split('/').pop();
    const fields = {
      balance: { integerValue: '0' },
      coupons: { integerValue: '0' },
      hasRecharged: { booleanValue: false },
      fragments: { integerValue: '0' },
      referralPoints: { integerValue: '0' },
      totalDepositedMcm: { integerValue: '0' },
      metaBotEnabled: { booleanValue: false },
      farmExtraSlots: { integerValue: '0' },
      tutorialCompleted: { booleanValue: false },
      tutorialAreasSeen: { arrayValue: { values: [] } },
      welcomeBonusClaimed: { booleanValue: false },
      profileComplete: { booleanValue: false },
      createdAt: { integerValue: String(now) },
      updatedAt: { integerValue: String(now) },
    };
    const updateMask = {
      fieldPaths: [
        'balance', 'coupons', 'hasRecharged', 'fragments', 'referralPoints',
        'totalDepositedMcm', 'metaBotEnabled', 'farmExtraSlots',
        'tutorialCompleted', 'tutorialAreasSeen', 'welcomeBonusClaimed',
        'profileComplete', 'createdAt', 'updatedAt',
        // Campos a ELIMINAR (en mask, sin valor en doc)
        'metaBotExpiresAt', 'metaBotLastRunAt', 'referralLinkedAt', 'referrerId',
        'referralFirstMachineCouponRewardGranted', 'referralFirstPurchaseDiscountEligible',
      ],
    };
    return { update: { name: docName('users', id), fields }, updateMask };
  });
  console.log(`users: ${userWrites.length} updates`);
  await commit(userWrites);

  // 2) Borrar colecciones de juego
  const DELETE_COLLECTIONS = [
    'farms', 'inventory', 'marketplace_listings', 'economy_ledger',
    'withdrawals', 'crypto_deposits', 'referral_relations',
  ];
  for (const col of DELETE_COLLECTIONS) {
    const docs = load(col);
    const writes = docs.map((d) => ({ delete: docName(col, d.name.split('/').pop()) }));
    console.log(`${col}: ${writes.length} deletes`);
    await commit(writes);
  }

  console.log(CONFIRM ? 'RESET COMPLETO.' : 'Dry-run OK. Pasa --yes para ejecutar.');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
