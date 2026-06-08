/**
 * Strip implementation/code details from player manuals (ES/EN/PL/RU).
 * Run: node scripts/sanitize-player-manual.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const locales = ['', 'en', 'pl', 'ru'];
const chapterDirs = [
  'introduccion', 'primeros-pasos', 'granja', 'maquinas', 'economia',
  'automatizacion', 'ecosistema', 'faq', 'glosario',
];

const SECTION_START =
  /^## (Callable|Server scheduler|Harmonogram serwera|Планировщик сервера|Modo desarrollo|Development mode|Tryb deweloperski|Dev-режим|Firebase App Check|Rate limiting|Rate limiting|Auditoría|Auditoria|Audit|Аудит|Integridad de máquinas|Machine integrity|Integridad|Integracja|Целостность|Acciones solo servidor|Server-only|Akcje tylko|Только сервер|Reglas Firestore|Firestore rules|Reguły Firestore|Правила Firestore|Bloqueo de usuarios|User blocking|Blokada|Блокировка|Modelo de confianza|Trust model|Model zaufania|Модель доверия)/i;

const SUBSECTION_START = /^### Firebase \/ Google Cloud/i;

const SKIP_LINE =
  /Callables?:|Cloud Functions|Firestore|App Check|machineBalance|functions\/src|VITE_MOBILE_ONLY|referralFirstMachine|referrerId|syncCryptoDeposit|syncWithdrawals|processMetaBot|MACHINE_CONFIGS|economy_ledger|admin_logs|setUserAccessBlocked|META_BOT_PERMANENT|META_BOT_DAILY|EVOLUTION_FUSE|EVOLUTION_COST|FRAGMENTS_REQUIRED|ENTRY_TIER_PAYBACK|REPAIR_CYCLE_DAYS|BLIZZARD_ENERGY|STORM_PRODUCTION|ENFORCE_APP_CHECK|reCAPTCHA|Rate limit|rate limit|user_transactions deployed|Config: `|Konfiguracja: `|Конфиг: `|Constante: `|Constant: `|Stała: `|Константа: `|\*\*Callable\*\*|Firebase Auth|Firebase account|cuenta Firebase|konta Firebase|аккаунт Firebase|modo local en desarrollo|local mode in development|lokalnie w trybie|локально в dev|buyAsic|repairAsic|payEnergy|claimRewards|fuseMachines|buySurpriseBox|purchaseMetaBot|setMetaBotEnabled|syncMetaBot|claimReferralReward|purchaseFarmSlot|transferAsic|getPublicFarmByNickname|Callable `|App Check,|reglas Firestore|Firestore rules|правила Firestore|reguły Firestore|Protect\*\* \| App|Protege\*\* \| App/i;

const SERVER_NOTE = /^> \*\*(Nota servidor|Server note|Uwaga serwera|Примечание сервера)/i;

function collectMdFiles(base) {
  const files = [];
  const readme = path.join(base, 'README.md');
  if (fs.existsSync(readme)) files.push(readme);
  for (const dir of chapterDirs) {
    const d = path.join(base, dir);
    if (!fs.existsSync(d)) continue;
    for (const name of fs.readdirSync(d)) {
      if (name.endsWith('.md')) files.push(path.join(d, name));
    }
  }
  return files;
}

function cleanLine(line) {
  let l = line;
  l = l.replace(/`disasterPaused`/g, 'congeladas por el desastre');
  l = l.replace(/disasterPaused flag/gi, 'estado de congelación');
  l = l.replace(/flag `disasterPaused`/gi, 'estado de congelación');
  l = l.replace(/\(except `VITE_MOBILE_ONLY`\)/gi, '');
  l = l.replace(/\(salvo `VITE_MOBILE_ONLY`\)/gi, '');
  l = l.replace(/\(oprócz `VITE_MOBILE_ONLY`\)/gi, '');
  l = l.replace(/\(кроме `VITE_MOBILE_ONLY`\)/gi, '');
  l = l.replace(/Firebase Cloud Functions/gi, 'el servidor del juego');
  l = l.replace(/Cloud Functions/gi, 'el servidor del juego');
  l = l.replace(/\| Compra adicional \| Callable `purchaseFarmSlot` \|/g, '| Compra adicional | Desde el menú de la granja |');
  l = l.replace(/\| Additional purchase \| Callable `purchaseFarmSlot` \|/g, '| Additional purchase | From the farm menu |');
  l = l.replace(/\| Dodatkowy zakup \| Callable `purchaseFarmSlot` \|/g, '| Dodatkowy zakup | Z menu farmy |');
  l = l.replace(/\| Дополнительная покупка \| Callable `purchaseFarmSlot` \|/g, '| Дополнительная покупка | Из меню фермы |');
  l = l.replace(/callable `transferAsic`/gi, 'desde el juego');
  l = l.replace(/Callable `transferAsic`/gi, 'From the game');
  l = l.replace(/\(callable `transferAsic`\)/gi, '(desde el juego)');
  return l;
}

function processContent(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let skipSection = false;
  let skipSubsection = false;
  let skipBlockquote = false;

  for (const raw of lines) {
    const line = raw;

    if (skipBlockquote) {
      if (line.startsWith('>')) continue;
      skipBlockquote = false;
    }
    if (SERVER_NOTE.test(line)) {
      skipBlockquote = true;
      continue;
    }

    if (SECTION_START.test(line)) {
      skipSection = true;
      continue;
    }
    if (skipSection) {
      if (/^## /.test(line)) skipSection = false;
      else continue;
    }

    if (SUBSECTION_START.test(line)) {
      skipSubsection = true;
      continue;
    }
    if (skipSubsection) {
      if (/^### /.test(line) || /^## /.test(line) || /^---/.test(line)) skipSubsection = false;
      else continue;
    }

    if (SKIP_LINE.test(line)) continue;

    out.push(cleanLine(line));
  }

  let result = out.join('\n');
  result = result.replace(/\n{3,}/g, '\n\n');
  result = result.replace(
    /seguridad-y-economia-servidor\.md\)/g,
    'preguntas-frecuentes.md)',
  );
  result = result.replace(
    /security-and-server-economy\.md\)/g,
    'preguntas-frecuentes.md)',
  );
  result = result.replace(
    /All operations affecting balance, farm, or marketplace are \*\*validated on the server\*\* via el servidor del juego\./g,
    'All operations affecting balance, farm, or marketplace are **validated on the server** for fair play.',
  );
  result = result.replace(
    /Todas las operaciones que afectan al balance, a la granja o al marketplace se validan en \*\*servidor\*\* mediante el servidor del juego\. El cliente muestra el estado; no puede alterar la economía directamente\./g,
    'Todas las operaciones que afectan al balance, la granja o el marketplace se validan en el **servidor** para garantizar un juego justo.',
  );
  result = result.replace(
    /Wszystkie operacje wpływające na saldo, farmę lub marketplace są \*\*walidowane na serwerze\*\* przez el servidor del juego\./g,
    'Wszystkie operacje wpływające na saldo, farmę lub marketplace są **weryfikowane na serwerze**, aby zapewnić uczciwą rozgrywkę.',
  );
  result = result.replace(
    /Все операции, влияющие на баланс, ферму или маркетплейс, \*\*проверяются на сервере\*\* через el servidor del juego\./g,
    'Все операции, влияющие на баланс, ферму или marketplace, **проверяются на сервере** для честной игры.',
  );
  result = result.replace(
    /Valores calculados por el motor de balance \(`machineBalance\.ts`\)\./g,
    'Valores de referencia del juego.',
  );
  result = result.replace(
    /Values calculated by the balance engine \(`machineBalance\.ts`\)\./g,
    'Reference values used in the game.',
  );
  result = result.replace(
    /Wartości obliczane przez silnik balansu \(`machineBalance\.ts`\)\./g,
    'Wartości referencyjne w grze.',
  );
  result = result.replace(
    /Значения рассчитывает балансовый движок \(`machineBalance\.ts`\)\./g,
    'Справочные значения в игре.',
  );
  return result.trimEnd() + '\n';
}

function patchSummary(file) {
  if (!fs.existsSync(file)) return;
  let s = fs.readFileSync(file, 'utf8');
  s = s.replace(/\n## Referencia técnica[\s\S]*?(?=\n## Apéndices)/, '');
  s = s.replace(/\n## Technical reference[\s\S]*?(?=\n## Appendices)/, '');
  s = s.replace(/\n## Referencja techniczna[\s\S]*?(?=\n## Dodatki)/, '');
  s = s.replace(/\n## Техническая справка[\s\S]*?(?=\n## Приложения)/, '');
  fs.writeFileSync(file, s);
}

function patchReadme(file) {
  if (!fs.existsSync(file)) return;
  let s = fs.readFileSync(file, 'utf8');
  s = s.replace(/\n8\. \*\*Referencia técnica\*\*[^\n]*\n/, '\n');
  s = s.replace(/\n8\. \*\*Technical reference\*\*[^\n]*\n/, '\n');
  s = s.replace(/\n8\. \*\*Referencja techniczna\*\*[^\n]*\n/, '\n');
  s = s.replace(/\n8\. \*\*Техническая справка\*\*[^\n]*\n/, '\n');
  s = s.replace(/\| Avanzado \|[^\n]*seguridad[^\n]*\n/i, '| Avanzado | Evolución, Meta Bot, desastres, marketplace |\n');
  s = s.replace(/\| Advanced \|[^\n]*security[^\n]*\n/i, '| Advanced | Evolution, Meta Bot, disasters, marketplace |\n');
  s = s.replace(/\| Zaawansowany \|[^\n]*Bezpieczeństwo[^\n]*\n/i, '| Zaawansowany | Ewolucja, Meta Bot, katastrofy, marketplace |\n');
  s = s.replace(/\| Продвинутый \|[^\n]*Безопасность[^\n]*\n/i, '| Продвинутый | Эволюция, Meta Bot, бедствия, marketplace |\n');
  fs.writeFileSync(file, s);
}

for (const loc of locales) {
  const base = loc ? path.join(root, 'docs', loc) : path.join(root, 'docs');
  const tecnico = path.join(base, 'tecnico');
  if (fs.existsSync(tecnico)) {
    fs.rmSync(tecnico, { recursive: true, force: true });
    console.log('Removed', path.relative(root, tecnico));
  }
  for (const file of collectMdFiles(base)) {
    fs.writeFileSync(file, processContent(fs.readFileSync(file, 'utf8')));
    console.log('Sanitized', path.relative(root, file));
  }
  patchSummary(path.join(base, 'SUMMARY.md'));
  patchReadme(path.join(base, 'README.md'));
}

for (const extra of ['docs/en/technical']) {
  const p = path.join(root, extra);
  if (fs.existsSync(p)) {
    fs.rmSync(p, { recursive: true, force: true });
    console.log('Removed', extra);
  }
}

console.log('Done.');
