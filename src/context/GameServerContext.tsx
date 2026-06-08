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
  selectServer: (serverId: GameServerId) => void;
  clearServer: () => void;
  getLoadPercent: (serverId: GameServerId) => number;
}

const GameServerContext = createContext<GameServerContextType | null>(null);

export const GameServerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  const [selectedServer, setSelectedServer] = useState<GameServerId | null>(null);
  const [preferredServer, setPreferredServer] = useState<GameServerId | null>(null);
  const [ready, setReady] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectingServer, setConnectingServer] = useState<GameServerId | null>(null);
  const [connectDurationMs, setConnectDurationMs] = useState(0);
  const [loadTick, setLoadTick] = useState(() => Date.now());
  const connectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearConnectTimer = useCallback(() => {
    if (connectTimerRef.current) {
      clearTimeout(connectTimerRef.current);
      connectTimerRef.current = null;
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
    setReady(true);
  }, [currentUser?.uid, clearConnectTimer]);

  useEffect(() => {
    const id = window.setInterval(() => setLoadTick(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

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

      connectTimerRef.current = setTimeout(() => {
        if (!currentUser) return;
        setStoredGameServer(currentUser.uid, serverId);
        confirmServerForSession(currentUser.uid);
        setSelectedServer(serverId);
        setIsConnecting(false);
        setConnectingServer(null);
        connectTimerRef.current = null;
      }, duration);
    },
    [currentUser, isConnecting, clearConnectTimer]
  );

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
  }, [currentUser, clearConnectTimer]);

  const getLoadPercent = useCallback(
    (serverId: GameServerId) => getSimulatedServerLoad(serverId, loadTick),
    [loadTick]
  );

  const value = useMemo(
    () => ({
      selectedServer,
      preferredServer,
      ready,
      isConnecting,
      connectingServer,
      connectDurationMs,
      selectServer,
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
      selectServer,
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
