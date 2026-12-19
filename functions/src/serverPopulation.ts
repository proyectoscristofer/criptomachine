import { isGameServerId, type GameServerId } from './config/gameServers';
import { db } from './firebaseAdmin';
import type { SimPlayerDoc } from './simPlayers';

const MAX_USER_DOCS = 2000;
const GAME_SERVERS: GameServerId[] = ['asia', 'europe', 'latam'];

export interface ServerPopulationBreakdown {
  real: number;
  sim: number;
  total: number;
}

export interface ServerPopulationStats {
  byServer: Record<GameServerId, ServerPopulationBreakdown>;
  uniqueRealPlayers: number;
  totalSimPlayers: number;
  totalListedFarms: number;
}

function nicknameKey(nickname: string): string {
  return nickname.trim().normalize('NFKC').toLocaleLowerCase('und');
}

function userVisibleOnServer(user: Record<string, unknown>, serverId: GameServerId): boolean {
  const assigned = user.gameServerId as string | undefined;
  if (assigned && isGameServerId(assigned)) {
    return assigned === serverId;
  }
  return true;
}

function emptyBreakdown(): ServerPopulationBreakdown {
  return { real: 0, sim: 0, total: 0 };
}

function computeServerBreakdown(
  serverId: GameServerId,
  simDocs: FirebaseFirestore.QueryDocumentSnapshot[],
  realUsers: FirebaseFirestore.QueryDocumentSnapshot[]
): ServerPopulationBreakdown {
  const byNickname = new Map<string, boolean>();

  for (const doc of simDocs) {
    const sim = doc.data() as SimPlayerDoc;
    if (sim.serverId !== serverId || sim.enabled !== true) continue;
    const nickname = sim.nickname?.trim();
    if (!nickname) continue;
    byNickname.set(nicknameKey(nickname), true);
  }

  for (const doc of realUsers) {
    const user = doc.data() as Record<string, unknown>;
    if (!userVisibleOnServer(user, serverId)) continue;
    const nickname = String(user.nickname ?? '').trim();
    if (!nickname) continue;
    byNickname.set(nicknameKey(nickname), false);
  }

  let sim = 0;
  for (const isSim of byNickname.values()) {
    if (isSim) sim += 1;
  }

  const total = byNickname.size;
  return { real: total - sim, sim, total };
}

export async function computeAllServerPopulation(): Promise<ServerPopulationStats> {
  const [simSnap, usersSnap] = await Promise.all([
    db.collection('simPlayers').where('enabled', '==', true).get(),
    db.collection('users').limit(MAX_USER_DOCS).get(),
  ]);

  const realUsers = usersSnap.docs.filter((doc) => {
    const user = doc.data();
    return Boolean(user.nickname?.trim()) && user.blocked !== true;
  });

  const byServer = {
    asia: emptyBreakdown(),
    europe: emptyBreakdown(),
    latam: emptyBreakdown(),
  } satisfies Record<GameServerId, ServerPopulationBreakdown>;

  for (const serverId of GAME_SERVERS) {
    byServer[serverId] = computeServerBreakdown(serverId, simSnap.docs, realUsers);
  }

  const totalListedFarms = GAME_SERVERS.reduce((sum, id) => sum + byServer[id].total, 0);

  return {
    byServer,
    uniqueRealPlayers: realUsers.length,
    totalSimPlayers: simSnap.size,
    totalListedFarms,
  };
}
