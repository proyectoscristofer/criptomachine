import React, { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useUserData } from '../hooks/useUserData';
import { GAME_APP_PATH } from '../config/siteUrls';
import { Button } from '../components/Button';
import FarmTab from './tabs/FarmTab';
import type { Farm } from '../types';

export const MotorGraficoPage: React.FC = () => {
  const { t } = useTranslation();
  const { userData, farmData } = useUserData();
  const publishHandlerRef = useRef<(() => void) | null>(null);
  const [publishReady, setPublishReady] = useState(false);

  const editorFarm = useMemo<Farm>(
    () =>
      farmData ?? {
        uid: userData?.uid ?? 'editor',
        asics: [],
        totalProduction: 0,
        totalEnergyCost: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    [farmData, userData?.uid]
  );

  const handleRegisterPublishHandler = useCallback((handler: (() => void) | null) => {
    publishHandlerRef.current = handler;
    setPublishReady(handler != null);
  }, []);

  const handlePublishToGame = () => {
    publishHandlerRef.current?.();
  };

  return (
    <div className="mcm-motorgrafico mcm-game-viewport">
      <header className="mcm-motorgrafico__header">
        <a className="mcm-motorgrafico__back" href={GAME_APP_PATH}>
          ← {t('motorgrafico.backToGame')}
        </a>
        <div className="mcm-motorgrafico__titles">
          <h1 className="mcm-motorgrafico__title">{t('motorgrafico.title')}</h1>
          <p className="mcm-motorgrafico__subtitle">{t('motorgrafico.subtitle')}</p>
        </div>
        <div className="mcm-motorgrafico__header-actions">
          <Button
            variant="primary"
            size="sm"
            disabled={!publishReady}
            onClick={handlePublishToGame}
            aria-label={t('motorgrafico.publishHint')}
          >
            {t('motorgrafico.publishChanges')}
          </Button>
        </div>
      </header>
      <main className="mcm-motorgrafico__main">
        <FarmTab
          farmData={editorFarm}
          userData={userData}
          farmMode="editor"
          onRegisterPublishHandler={handleRegisterPublishHandler}
        />
      </main>
    </div>
  );
};
