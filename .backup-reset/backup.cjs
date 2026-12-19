/* Backup de Firestore (proyecto studio-504420323-4ac72) a JSON local.
 * Uso: node backup.js <accessToken>
 */
const fs = require('fs');
const path = require('path');

const PROJECT = 'studio-504420323-4ac72';
const TOKEN = process.argv[2];
if (!TOKEN) {
  console.error('Falta access token');
  process.exit(1);
}

const OUT_DIR = path.join(__dirname, 'data');
fs.mkdirSync(OUT_DIR, { recursive: true });

const COLLECTIONS = [
  'users',
  'farms',
  'inventory',
  'marketplace_listings',
  'economy_ledger',
  'withdrawals',
  'crypto_deposits',
  'referral_relations',
];

async function fetchAll(collection) {
  const docs = [];
  let pageToken = null;
  do {
    let uri = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/${collection}?pageSize=300`;
    if (pageToken) uri += `&pageToken=${encodeURIComponent(pageToken)}`;
    const res = await fetch(uri, { headers: { Authorization: `Bearer ${TOKEN}` } });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`GET ${collection}: ${res.status} ${text.slice(0, 200)}`);
    }
    const json = await res.json();
    if (json.documents) docs.push(...json.documents);
    pageToken = json.nextPageToken || null;
  } while (pageToken);
  return docs;
}

(async () => {
  for (const col of COLLECTIONS) {
    const docs = await fetchAll(col);
    const file = path.join(OUT_DIR, `${col}.json`);
    fs.writeFileSync(file, JSON.stringify(docs, null, 2));
    console.log(`${col}: ${docs.length} docs -> ${file}`);
  }
  console.log('Backup completo.');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
