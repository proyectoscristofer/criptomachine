import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button';
import { useGameServer } from '../../context/GameServerContext';
import { GAME_SERVERS } from '../../config/gameServers';
import { ServerLoadBar } from '../server/ServerLoadBar';

interface ServerSettingsPanelProps {
  onChangeRequested?: () => void;
}

export const ServerSettingsPanel: React.FC<ServerSettingsPanelProps> = ({ onChangeRequested }) => {
  const { t } = useTranslation();
  const { selectedServer, clearServer, getLoadPercent } = useGameServer();

  if (!selectedServer) return null;

  const current = GAME_SERVERS.find((s) => s.id === selectedServer);

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-400">{t('settings.server.hint')}</p>
      {current && (
        <div className="mcm-glass rounded-xl border border-white/10 p-4">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-2xl" aria-hidden>
              {current.icon}
            </span>
            <div>
              <p className="font-display font-bold text-white">
                {t(`gates.serverSelection.servers.${current.id}.name`)}
              </p>
              <p className="text-xs text-slate-400">
                {t(`gates.serverSelection.servers.${current.id}.region`)}
              </p>
            </div>
          </div>
          <ServerLoadBar loadPercent={getLoadPercent(current.id)} />
        </div>
      )}
      <Button
        type="button"
        variant="ghost"
        fullWidth
        onClick={() => {
          clearServer();
          onChangeRequested?.();
        }}
      >
        {t('settings.server.change')}
      </Button>
    </div>
  );
};
