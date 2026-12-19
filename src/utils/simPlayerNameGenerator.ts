import { GAME_SERVERS, type GameServerId } from '../config/gameServers';
import { filterValidSimMachineTypes } from '../config/simPlayerMachines';
import type { BulkNicknameLanguage, BulkSimPlayerDraft } from '../types/simPlayers';
import { sanitizeSimNicknameInput } from './simNicknameTranslate';
import { generateSimFarmLoadout } from '../config/simPlayerFarm';
import { pickHighProductionMachinePreset } from '../config/simPlayerHighProduction';

export const SIM_PLAYER_NICKNAME_RE = /^[\p{L}\p{N}_]{3,16}$/u;

/** Apodos callejeros / gaming (espacios → guión bajo al sanitizar). */
const APODO_POOLS: Record<BulkNicknameLanguage, string[]> = {
  none: [
    'La Cabra', 'El Loco', 'El Jefe', 'La Bestia', 'El Crack', 'El Rey', 'El Toro',
    'El Lobo', 'El Gato', 'El Pibe', 'El Tanque', 'La Fiera', 'El Capo', 'El Mago',
    'El Fantasma', 'El Tuerto', 'El Pro', 'La Jefa', 'El Duro', 'El Matador',
    'Crypto Loco', 'Hash King', 'Block Boss', 'The Goat', 'Big Boss', 'Dark Wolf',
    'Iron Miner', 'Ghost Node', 'Mad Hash', 'Wild Crypto', 'El Capitan', 'Node King',
    'La Pantera', 'El Guapo', 'El Furioso', 'El Campeon', 'El Maestro', 'El Lider',
    'El Satoshi', 'La Minera', 'Miner Pro', 'El Negro', 'El Flaco', 'El Gordo',
    'El Turco', 'El Primo', 'El Viejo', 'El Nene', 'La Joya', 'El Mono', 'El Rata',
  ],
  es: [
    'La Cabra', 'El Loco', 'El Jefe', 'La Bestia', 'El Crack', 'El Rey', 'El Toro',
    'El Lobo', 'El Gato', 'El Pibe', 'El Tanque', 'La Fiera', 'El Capo', 'El Mago',
    'El Fantasma', 'El Tuerto', 'El Pro', 'La Jefa', 'El Duro', 'El Matador',
    'El Guapo', 'El Furioso', 'El Campeon', 'El Maestro', 'El Lider', 'La Pantera',
    'El Flaco', 'El Gordo', 'El Turco', 'El Primo', 'El Viejo', 'El Nene', 'La Joya',
    'El Mono', 'El Rata', 'La Muerte', 'El Negro', 'El Chino', 'El Gringo',
    'El Caño', 'La Reina', 'El Satoshi', 'Crypto Loco', 'Hash Loco',
    'El Minero', 'La Minera', 'Block Jefe', 'Node Rey', 'El Guerrero',
    'El Bichito', 'El Fiera', 'El Potro', 'El Leon', 'El Zorro',
  ],
  zh: [
    '老铁矿工', '大佬算力', '挖矿小王子', '链上大佬', '哈希之王', '节点狂魔',
    '区块老司机', '矿场老板', '币圈 goat', '算力狂魔', '链圈老炮', '矿神',
    '加密大佬', '矿场之王', '节点之王', '链上老炮', '算力之王', '区块之王',
  ],
  ru: [
    'Босс Shaft', 'Волк Mine', 'Козёл Hash', 'Братан Ku', 'Старый Miner',
    'Лидер Node', 'Король Ore', 'Призрак MC', 'Бешеный Pro', 'Танк Grid',
    'Маг Crypto', 'Кабан Mine', 'Медведь Ku', 'Лис Hash', 'Батя Node',
  ],
  pl: [
    'Szef Kop', 'Wilk Hash', 'Koza Mine', 'Boss Node', 'Król Ku', 'Duch MC',
    'Wariat Pro', 'Czołg Grid', 'Mag Crypto', 'Stary Miner', 'Brat Ore',
    'Lider Spark', 'Pan Hash', 'Kozak Ku', 'Diabeł Mine',
  ],
  ar: [
    'الأسطورة', 'الوحش', 'الزعيم', 'الملك', 'الشبح', 'المجنون', 'الذئب',
    'الأسد', 'الثور', 'القائد', 'البطل', 'المحترف', 'الكبير', 'القديم',
    'الفهد', 'الصقر', 'النمر', 'الذيب', 'الفارس', 'الأسطوري',
  ],
};

/** Apodos realistas por idioma/cultura (3–16 caracteres, válidos en juego). */
const NAME_POOLS: Record<BulkNicknameLanguage, string[]> = {
  none: [
    'CarlosMiner', 'LunaCrypto', 'MarcoHash', 'SofiaNode', 'DiegoMCM', 'ElenaSpark',
    'PabloChain', 'LuciaByte', 'HugoBlock', 'MartaKu', 'RubenAce', 'IreneGrid',
    'VictorMine', 'AlbaNode', 'SergioPro', 'NoraHash', 'AdrianX', 'ClaraMCM',
    'BrunoChain', 'PaulaSpark', 'FelixOre', 'LauraKu', 'MarioHash', 'SaraMine',
    'AlexCrypto', 'NinaBlock', 'LeoMiner', 'MayaNode', 'OmarChain', 'ZoeGrid',
    'IvanHash', 'KiraMCM', 'NoahByte', 'RosaAce', 'TeoMine', 'VeraSpark',
  ],
  es: [
    'CarlosMiner', 'LunaCripto', 'MarcoHash', 'SofiaNodo', 'DiegoMCM', 'ElenaMin',
    'PabloChain', 'LuciaByte', 'HugoBloque', 'MartaKu', 'RubenAs', 'IreneRed',
    'VictorMin', 'AlbaNodo', 'SergioPro', 'NoraHash', 'AdrianX', 'ClaraMCM',
    'BrunoCad', 'PaulaSpark', 'FelixMina', 'LauraKu', 'MarioHash', 'SaraMin',
    'JavierOr', 'CarmenKu', 'RaulNode', 'TeresaMC', 'AndresHash', 'PatriciaX',
  ],
  zh: [
    '李伟矿工', '王芳链上', '张浩挖矿', '刘洋节点', '陈静哈希', '赵磊矿场',
    '孙娜加密', '周强区块', '吴敏算力', '郑凯链矿', '冯雪节点', '何明矿工',
    '林小玉', '黄大伟', '徐芳矿', '马超Hash', '朱丽娜', '胡建国',
    '郭晨Miner', '梁雪Crypto', '宋涛Node', '唐雨Ku', '韩冰MCM', '曹阳Pro',
    '邓华Mine', '彭丽Grid', '吕刚Spark', '丁玲Hash', '任飞Ore', '姚婷Ku',
  ],
  ru: [
    'АлексMiner', 'МарияKu', 'ДмитрийX', 'ОльгаHash', 'ИванMCM', 'НаташаPro',
    'СергейOre', 'ЕленаNode', 'ПавелGrid', 'АннаSpark', 'МихаилKu', 'ТатьянаX',
    'АндрейMC', 'ЮлияHash', 'НикитаMin', 'КатяNode', 'РоманOre', 'СветаKu',
    'ВикторPro', 'ЛенаGrid', 'КириллX', 'ДашаMCM', 'МаксимHash', 'ИраMine',
    'АртемKu', 'ПолинаNode', 'ГлебOre', 'ВераSpark', 'СтасMiner', 'ЖеняKu',
  ],
  pl: [
    'KasiaKop', 'PiotrMCM', 'AniaHash', 'MarekNode', 'OlaMine', 'TomekPro',
    'EwaGrid', 'KubaSpark', 'MagdaKu', 'BartekX', 'ZosiaOre', 'DamianMC',
    'NataliaH', 'KamilNode', 'AgaMiner', 'WojtekKu', 'BasiaHash', 'MichalPro',
    'PaulinaG', 'RadekOre', 'MonikaX', 'LukaszMC', 'Karolina', 'PatrykKu',
    'Weronika', 'JakubHash', 'Dominika', 'SzymonN', 'IzabelaM', 'HubertKu',
  ],
  ar: [
    'محمدMiner', 'فاطمةKu', 'عليHash', 'سارةNode', 'أحمدMCM', 'نورPro',
    'خالدOre', 'ليلىGrid', 'يوسفSpark', 'مريمKu', 'عمرHash', 'هدىMine',
    'كريمNode', 'سلمىX', 'طارقMC', 'رناKu', 'ساميOre', 'داناHash',
    'فيصلPro', 'ليناGrid', 'زيادKu', 'مهاNode', 'وليدX', 'جنانMC',
    'راميMiner', 'هبةKu', 'عادلHash', 'يasmine', 'باسمOre', 'ليانKu',
  ],
};

export interface BulkPreviewOptions {
  count: number;
  serverId?: GameServerId;
  nicknameLanguage: BulkNicknameLanguage;
  machineTypes?: string[];
  randomMachines: boolean;
  highProduction?: boolean;
  highProductionRandom?: boolean;
  metaBotActive: boolean;
  takenNicknames?: Iterable<string>;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickRandomServer(): GameServerId {
  const servers = GAME_SERVERS.map((s) => s.id);
  return servers[Math.floor(Math.random() * servers.length)];
}

function normalizeTaken(taken: Iterable<string> | undefined): Set<string> {
  const set = new Set<string>();
  if (!taken) return set;
  for (const n of taken) {
    set.add(n.trim().normalize('NFKC').toLocaleLowerCase('und'));
  }
  return set;
}

function nicknameKey(raw: string): string | null {
  try {
    return sanitizeSimNicknameInput(raw).normalize('NFKC').toLocaleLowerCase('und');
  } catch {
    return null;
  }
}

/** Quita duplicados del pool y apodos ya usados en BD u otro lote. */
function buildUniquePool(candidates: string[], used: Set<string>): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of candidates) {
    const key = nicknameKey(raw);
    if (!key || used.has(key) || seen.has(key)) continue;
    seen.add(key);
    result.push(raw);
  }
  return result;
}

class BatchNicknameAllocator {
  private readonly used: Set<string>;
  private apodoQueue: string[];
  private nameQueue: string[];
  private readonly nameBases: string[];

  constructor(language: BulkNicknameLanguage, taken: Iterable<string> | undefined) {
    this.used = normalizeTaken(taken);
    const lang = language in NAME_POOLS ? language : 'none';
    this.apodoQueue = shuffle(buildUniquePool(APODO_POOLS[lang] ?? APODO_POOLS.none, this.used));
    this.nameQueue = shuffle(buildUniquePool(NAME_POOLS[lang] ?? NAME_POOLS.none, this.used));
    this.nameBases = NAME_POOLS[lang] ?? NAME_POOLS.none;
  }

  private reserve(raw: string): string | null {
    const key = nicknameKey(raw);
    if (!key || this.used.has(key)) return null;
    try {
      const nickname = sanitizeSimNicknameInput(raw);
      this.used.add(key);
      return nickname;
    } catch {
      return null;
    }
  }

  private takeApodo(): string | null {
    while (this.apodoQueue.length) {
      const raw = this.apodoQueue.pop()!;
      const nickname = this.reserve(raw);
      if (nickname) return nickname;
    }
    return null;
  }

  private takeName(): string | null {
    while (this.nameQueue.length) {
      const raw = this.nameQueue.pop()!;
      const nickname = this.reserve(raw);
      if (nickname) return nickname;
    }
    return null;
  }

  next(): string {
    const preferApodo = Math.random() < 0.5;
    const first = preferApodo ? this.takeApodo() : this.takeName();
    if (first) return first;
    const second = preferApodo ? this.takeName() : this.takeApodo();
    if (second) return second;

    for (let attempt = 0; attempt < 120; attempt++) {
      const base = this.nameBases[Math.floor(Math.random() * this.nameBases.length)] ?? 'Miner';
      const suffix = Math.floor(Math.random() * 900) + 100;
      const nickname = this.reserve(`${base}${suffix}`);
      if (nickname) return nickname;
    }

    throw new Error('could_not_generate_nickname');
  }
}

function pickMachineTypes(
  options: BulkPreviewOptions,
  nicknameLower: string,
  createdAt: number
): string[] {
  if (options.highProductionRandom) {
    return pickHighProductionMachinePreset();
  }
  if (options.highProduction) {
    return generateSimFarmLoadout({
      nicknameLower,
      createdAt,
      band: 'high',
      machineTypes: ['GenesisPrime-V5'],
    });
  }
  if (options.machineTypes?.length) {
    return filterValidSimMachineTypes(options.machineTypes);
  }
  return generateSimFarmLoadout({
    nicknameLower,
    createdAt,
    machineTypes: ['Spark-V1'],
  });
}

export function generateBulkSimPlayerPreview(options: BulkPreviewOptions): BulkSimPlayerDraft[] {
  const count = Math.min(100, Math.max(1, Math.floor(options.count)));
  const allocator = new BatchNicknameAllocator(options.nicknameLanguage, options.takenNicknames);
  const fixedMachines =
    options.highProduction || options.highProductionRandom
    ? null
    : options.machineTypes?.length
      ? filterValidSimMachineTypes(options.machineTypes)
      : null;
  const createdAt = Date.now();

  const drafts: BulkSimPlayerDraft[] = [];
  for (let i = 0; i < count; i++) {
    const nickname = allocator.next();
    const nicknameLower = nickname.normalize('NFKC').toLocaleLowerCase('und');
    drafts.push({
      nickname,
      serverId: options.serverId ?? pickRandomServer(),
      machineTypes: fixedMachines?.length
        ? [...fixedMachines]
        : pickMachineTypes(options, nicknameLower, createdAt),
      metaBotActive: options.metaBotActive,
    });
  }
  return drafts;
}

export function validateBulkSimPlayerDrafts(
  drafts: BulkSimPlayerDraft[],
  takenNicknames?: Iterable<string>
): string | null {
  const taken = new Set<string>();
  if (takenNicknames) {
    for (const n of takenNicknames) {
      taken.add(n.trim().normalize('NFKC').toLocaleLowerCase('und'));
    }
  }
  const batchSeen = new Set<string>();
  for (let i = 0; i < drafts.length; i++) {
    const row = drafts[i];
    const nickname = row.nickname.trim();
    if (!SIM_PLAYER_NICKNAME_RE.test(nickname)) {
      return `invalid_nickname:${i + 1}`;
    }
    const key = nickname.normalize('NFKC').toLocaleLowerCase('und');
    if (batchSeen.has(key)) {
      return `duplicate_batch:${i + 1}`;
    }
    if (taken.has(key)) {
      return `duplicate_existing:${i + 1}`;
    }
    batchSeen.add(key);
    if (!row.machineTypes?.length) {
      return `no_machines:${i + 1}`;
    }
  }
  return null;
}
