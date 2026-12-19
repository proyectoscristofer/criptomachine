import { logger } from 'firebase-functions/logger';
import { HttpsError, userOnCall } from './callable';
import { isGameServerId, type GameServerId } from './config/gameServers';
import { isMetaBotActive } from './config/metaBot';
import { db } from './firebaseAdmin';
import type { SimPlayerDoc } from './simPlayers';
import { resolveSimFarmForDisplay } from './simPlayerFarm';

const MAX_USER_DOCS = 2000;
const FARM_BATCH_SIZE = 100;
const LEADERBOARD_TOP_N = 100;

export interface ServerLeaderboardEntry {
  rank: number;
  nickname: string;
  isSim: boolean;
  totalProduction: number;
  machineCount: number;
  metaBotActive: boolean;
}

interface LeaderboardCandidate {
  nickname: string;
  nicknameLower: string;
  isSim: boolean;
  totalProduction: number;
  machineCount: number;
  metaBotActive: boolean;
}

function nicknameKey(nickname: string): string {
  return nickname.trim().normalize('NFKC').toLocaleLowerCase('und');
}

function simCandidate(sim: SimPlayerDoc): LeaderboardCandidate | null {
  const nickname = sim.nickname?.trim();
  if (!nickname) return null;

  const farm = resolveSimFarmForDisplay(sim);

  return {
    nickname,
    nicknameLower: nicknameKey(nickname),
    isSim: true,
    totalProduction: farm.totalProduction,
    machineCount: farm.machineTypes.length,
    metaBotActive: sim.metaBotActive === true,
  };
}

function compareCandidates(a: LeaderboardCandidate, b: LeaderboardCandidate): number {
  if (b.totalProduction !== a.totalProduction) {
    return b.totalProduction - a.totalProduction;
  }
  if (b.machineCount !== a.machineCount) {
    return b.machineCount - a.machineCount;
  }
  return a.nickname.localeCompare(b.nickname, undefined, { sensitivity: 'base' });
}

function upsertCandidate(
  map: Map<string, LeaderboardCandidate>,
  candidate: LeaderboardCandidate
): void {
  const existing = map.get(candidate.nicknameLower);
  if (!existing) {
    map.set(candidate.nicknameLower, candidate);
    return;
  }
  if (existing.isSim && !candidate.isSim) {
    map.set(candidate.nicknameLower, candidate);
  }
}

function userVisibleOnServer(user: Record<string, unknown>, serverId: GameServerId): boolean {
  const assigned = user.gameServerId as string | undefined;
  if (assigned && isGameServerId(assigned)) {
    return assigned === serverId;
  }
  return true;
}

async function loadFarmStatsByUid(
  uids: string[]
): Promise<Map<string, { totalProduction: number; machineCount: number }>> {
  const stats = new Map<string, { totalProduction: number; machineCount: number }>();
  if (!uids.length) return stats;

  for (let i = 0; i < uids.length; i += FARM_BATCH_SIZE) {
    const chunk = uids.slice(i, i + FARM_BATCH_SIZE);
    const refs = chunk.map((uid) => db.collection('farms').doc(uid));
    const snaps = await db.getAll(...refs);
    for (let j = 0; j < chunk.length; j++) {
      const farm = snaps[j].exists ? snaps[j].data() : null;
      const asics = (farm?.asics ?? []) as unknown[];
      stats.set(chunk[j], {
        totalProduction: Number(farm?.totalProduction ?? 0),
        machineCount: asics.length,
      });
    }
  }
  return stats;
}

export const syncGameServer = userOnCall(async (data, auth) => {
  const serverId = String(data?.serverId ?? '');
  if (!isGameServerId(serverId)) {
    throw new HttpsError('invalid-argument', 'Invalid serverId');
  }

  const now = Date.now();
  await db.collection('users').doc(auth.uid).set(
    {
      gameServerId: serverId,
      gameServerUpdatedAt: now,
      updatedAt: now,
    },
    { merge: true }
  );

  return { success: true, message: 'Server synced' };
});

export const getServerLeaderboard = userOnCall(
  async (data, auth) => {
    const serverId = String(data?.serverId ?? '');
    if (!isGameServerId(serverId)) {
      throw new HttpsError('invalid-argument', 'Invalid serverId');
    }

    const byNickname = new Map<string, LeaderboardCandidate>();
    const now = Date.now();

    const simSnap = await db
      .collection('simPlayers')
      .where('serverId', '==', serverId)
      .where('enabled', '==', true)
      .get();
    for (const doc of simSnap.docs) {
      const entry = simCandidate(doc.data() as SimPlayerDoc);
      if (entry) upsertCandidate(byNickname, entry);
    }

    const usersSnap = await db.collection('users').limit(MAX_USER_DOCS).get();
    const realUsers = usersSnap.docs.filter((doc) => {
      const user = doc.data();
      if (!user.nickname?.trim() || user.blocked === true) return false;
      return userVisibleOnServer(user, serverId);
    });

    if (realUsers.length > 0) {
      const farmStats = await loadFarmStatsByUid(realUsers.map((doc) => doc.id));

      for (const doc of realUsers) {
        const user = doc.data();
        const nickname = String(user.nickname).trim();
        const stats = farmStats.get(doc.id) ?? { totalProduction: 0, machineCount: 0 };

        upsertCandidate(byNickname, {
          nickname,
          nicknameLower: nicknameKey(nickname),
          isSim: false,
          totalProduction: stats.totalProduction,
          machineCount: stats.machineCount,
          metaBotActive: isMetaBotActive(user.metaBotExpiresAt, now),
        });
      }
    }

    const candidates = [...byNickname.values()].sort(compareCandidates);
    const totalBots = candidates.filter((c) => c.isSim).length;
    const totalRealPlayers = candidates.length - totalBots;
    const topCandidates = candidates.slice(0, LEADERBOARD_TOP_N);

    const entries: ServerLeaderboardEntry[] = topCandidates.map((entry, index) => ({
      rank: index + 1,
      nickname: entry.nickname,
      isSim: entry.isSim,
      totalProduction: entry.totalProduction,
      machineCount: entry.machineCount,
      metaBotActive: entry.metaBotActive,
    }));

    const meSnap = await db.collection('users').doc(auth.uid).get();
    const myNickname = meSnap.data()?.nickname as string | undefined;
    let myRank: number | null = null;
    if (myNickname?.trim()) {
      const lower = nicknameKey(myNickname);
      const idx = candidates.findIndex((c) => c.nicknameLower === lower);
      if (idx >= 0) myRank = idx + 1;
    }

    logger.info('getServerLeaderboard', {
      serverId,
      simDocs: simSnap.size,
      realUsers: realUsers.length,
      totalEntries: candidates.length,
      returnedEntries: entries.length,
    });

    return {
      success: true,
      message: 'Leaderboard loaded',
      data: {
        serverId: serverId as GameServerId,
        entries,
        myRank,
        totalPlayers: candidates.length,
        totalRealPlayers,
        totalBots,
        updatedAt: now,
      },
    };
  },
  { timeoutSeconds: 120, memory: '512MiB' }
);
