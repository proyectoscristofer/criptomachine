import React from 'react';
import { useTranslation } from 'react-i18next';
import { GtaLoadingScreen } from '../components/loading/GtaLoadingScreen';
import { useGameServer } from '../context/GameServerContext';

export const ServerConnectingPage: React.FC = () => {
  const { t } = useTranslation();
  const {
    connectingServer,
    isConnecting,
    awaitingConnectAck,
    acknowledgeConnection,
  } = useGameServer();

  const serverName = connectingServer
    ? t(`gates.serverSelection.servers.${connectingServer}.name`)
    : '';

  const ready = awaitingConnectAck && !isConnecting;

  return (
    <GtaLoadingScreen
      ready={ready}
      seed={connectingServer ? connectingServer.charCodeAt(0) : 2}
      minDurationMs={2200}
      statusMessage={
        ready
          ? t('gates.serverConnecting.ready', { server: serverName })
          : t('gates.serverConnecting.title', { server: serverName })
      }
      onContinue={acknowledgeConnection}
    />
  );
};
