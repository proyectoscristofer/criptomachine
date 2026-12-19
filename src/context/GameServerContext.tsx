import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  getSimulatedServerLoad,
  type GameServerId,
} from '../config/gameServers';
import type { ServerPresenceData } from '../types/simPlayers';
import { cloudFunctionsService } from '../services/cloudFunctionsService';
import {
  clearServerSessionConfirmation,
  clearStoredGameServer,
  confirmServerForSession,
  getStoredGameServer,
  isServerConfirmedForSession,
  setStoredGameServer,
} from '../utils/gameServerStorage';
import { useAuth } from './AuthContext';

function randomConnectDurationMs(): number {
  return 2000 + Math.floor(Math.random() * 2001);
}

interface GameServerContextType {
  selectedServer: GameServerId | null;
  preferredServer: GameServerId | null;
  ready: boolean;
  isConnecting: boolean;
  connectingServer: GameServerId | null;
  connectDurationMs: number;
  awaitingConnectAck: boolean;
  selectServer: (serverId: GameServerId) => void;
  acknowledgeConnection: () => void;
  clearServer: () => void;
  getLoadPercent: (serverId: GameServerId) => number;
}

const GameServerContext = createContext<GameServerContextType | null>(null);

const PRESENCE_POLL_MS = 5 * 60_000;

export const GameServerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  const [selectedServer, setSelectedServer] = useState<GameServerId | null>(null);
  const [preferredServer, setPreferredServer] = useState<GameServerId | null>(null);
  const [ready, setReady] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectingServer, setConnectingServer] = useState<GameServerId | null>(null);
  const [connectDurationMs, setConnectDurationMs] = useState(0);
  const [awaitingConnectAck, setAwaitingConnectAck] = useState(false);
  const [loadTick, setLoadTick] = useState(() => Date.now());
  const [serverPresence, setServerPresence] = useState<ServerPresenceData | null>(null);
  const connectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearConnectTimer = useCallback(() => {
    if (connectTimerRef.current) {
      clearTimeout(connectTimerRef.current);
      connectTimerRef.current = null;
    }
  }, []);

  const fetchPresence = useCallback(async () => {
    const res = await cloudFunctionsService.getServerPresence();
    if (res.success && res.data) {
      setServerPresence(res.data);
    }
  }, []);

  useEffect(() => {
    if (!currentUser) {
      clearConnectTimer();
      setSelectedServer(null);
      setPreferredServer(null);
      setIsConnecting(false);
      setConnectingServer(null);
      setConnectDurationMs(0);
      setAwaitingConnectAck(false);
      setServerPresence(null);
      setReady(true);
      return;
    }

    setReady(false);
    const stored = getStoredGameServer(currentUser.uid);
    setPreferredServer(stored);
    const confirmed = isServerConfirmedForSession(currentUser.uid);
    setSelectedServer(confirmed && stored ? stored : null);
    setIsConnecting(false);
    setConnectingServer(null);
    setConnectDurationMs(0);
    setAwaitingConnectAck(false);
    setReady(true);
    void fetchPresence();
  }, [currentUser?.uid, clearConnectTimer, fetchPresence]);

  useEffect(() => {
    if (!currentUser || !selectedServer) return;
    void cloudFunctionsService.syncGameServer(selectedServer);
  }, [currentUser?.uid, selectedServer]);

  useEffect(() => {
    if (!currentUser) return;
    const id = window.setInterval(() => {
      setLoadTick(Date.now());
      void fetchPresence();
    }, PRESENCE_POLL_MS);
    return () => window.clearInterval(id);
  }, [currentUser, fetchPresence]);

  useEffect(() => () => clearConnectTimer(), [clearConnectTimer]);

  const selectServer = useCallback(
    (serverId: GameServerId) => {
      if (!currentUser || isConnecting) return;

      clearConnectTimer();
      const duration = randomConnectDurationMs();
      setPreferredServer(serverId);
      setConnectingServer(serverId);
      setConnectDurationMs(duration);
      setIsConnecting(true);
      setAwaitingConnectAck(false);

      connectTimerRef.current = setTimeout(() => {
        if (!currentUser) return;
        setStoredGameServer(currentUser.uid, serverId);
        confirmServerForSession(currentUser.uid);
        setIsConnecting(false);
        setAwaitingConnectAck(true);
        connectTimerRef.current = null;
      }, duration);
    },
    [currentUser, isConnecting, clearConnectTimer]
  );

  const acknowledgeConnection = useCallback(() => {
    if (!connectingServer) return;
    setSelectedServer(connectingServer);
    setConnectingServer(null);
    setAwaitingConnectAck(false);
    setConnectDurationMs(0);
  }, [connectingServer]);

  const clearServer = useCallback(() => {
    clearConnectTimer();
    if (currentUser) {
      clearStoredGameServer(currentUser.uid);
      clearServerSessionConfirmation(currentUser.uid);
    }
    setPreferredServer(null);
    setSelectedServer(null);
    setIsConnecting(false);
    setConnectingServer(null);
    setConnectDurationMs(0);
    setAwaitingConnectAck(false);
  }, [currentUser, clearConnectTimer]);

  const getLoadPercent = useCallback(
    (serverId: GameServerId) => {
      const fromApi = serverPresence?.[serverId]?.loadPercent;
      if (fromApi != null && Number.isFinite(fromApi)) {
        return fromApi;
      }
      return getSimulatedServerLoad(serverId, loadTick);
    },
    [serverPresence, loadTick]
  );

  const value = useMemo(
    () => ({
      selectedServer,
      preferredServer,
      ready,
      isConnecting,
      connectingServer,
      connectDurationMs,
      awaitingConnectAck,
      selectServer,
      acknowledgeConnection,
      clearServer,
      getLoadPercent,
    }),
    [
      selectedServer,
      preferredServer,
      ready,
      isConnecting,
      connectingServer,
      connectDurationMs,
      awaitingConnectAck,
      selectServer,
      acknowledgeConnection,
      clearServer,
      getLoadPercent,
    ]
  );

  return <GameServerContext.Provider value={value}>{children}</GameServerContext.Provider>;
};

export function useGameServer(): GameServerContextType {
  const ctx = useContext(GameServerContext);
  if (!ctx) {
    throw new Error('useGameServer must be used within GameServerProvider');
  }
  return ctx;
}
