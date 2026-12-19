import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useUserData } from '../hooks/useUserData';
import { useMetaBotSync } from '../hooks/useMetaBotSync';
import { GameShell } from '../components/layout/GameShell';
import { TabNav } from '../components/layout/TabNav';
import { HudChip } from '../components/ui/HudChip';
import { DashHudOverlay, HudFrame } from '../components/ui/HudFrame';
import { McmLogo } from '../components/branding/McmLogo';
import { Button, HudIconButton } from '../components/Button';
import { Stat } from '../components/Stat';
import { GtaLoadingScreen } from '../components/loading/GtaLoadingScreen';
import { SettingsMenu } from '../components/settings/SettingsMenu';
import { whitepaperUrl } from '../config/whitepaperRoute';
import { FarmTotalHashCounter } from '../components/effects/FarmTotalHashCounter';
import { DashHeaderStats } from '../components/ui/DashHeaderStats';
import { useDeviceMode } from '../hooks/useDeviceMode';
import { SMARTPHONE_UI_SCALE } from '../config/deviceMode';
import { DevDayCounter } from '../components/effects/DevDayCounter';
import { DisasterAlertBanner } from '../components/effects/NaturalDisasterOverlay';
import { useActiveDisaster } from '../hooks/useActiveDisaster';
import { useUiScale } from '../hooks/useUiScale';
import { UiScaleControls } from '../components/ui/UiScaleControls';
import { getDisasterBannerEffect } from '../config/naturalDisasters';
import FarmTab from './tabs/FarmTab';
import ShopTab from './tabs/ShopTab';
import FusionTab from './tabs/FusionTab';
import BankTab from './tabs/BankTab';
import MarketplaceTab from './tabs/MarketplaceTab';
import JobsTab from './tabs/JobsTab';
import InventoryTab from './tabs/InventoryTab';
import AdministrationTab from './tabs/AdministrationTab';
import { ProfileSetupModal } from '../components/onboarding/ProfileSetupModal';
import { formatNationalityLabel } from '../utils/formatNationality';
import { AreaTutorialOverlay } from '../components/onboarding/AreaTutorialOverlay';
import { needsProfileSetup, isAreaTutorialSeen } from '../utils/profileValidation';
import type { TutorialAreaId } from '../config/areaTutorials';
import { farmTabIcon } from '../components/icons/FanCoolerIcon';
import { FarmActionBarHostContext } from '../context/FarmActionBarHostContext';
import { ReferralProgramPanel } from '../components/ReferralProgramPanel';
import { ProfileMenuModal } from '../components/ProfileMenuModal';
import { NotificationsMenu } from '../components/notifications/NotificationsMenu';
import { useGameServer } from '../context/GameServerContext';
import { ServerLeaderboardModal } from '../components/leaderboard/ServerLeaderboardModal';

type TabType = TutorialAreaId | 'administration';

function isTutorialArea(tab: TabType): tab is TutorialAreaId {
  return tab !== 'administration';
}

const FARM_LOAD_ACK_PREFIX = 'mcm-farm-load-ack:';

function readFarmLoadAck(uid: string | undefined, server: string | null): boolean {
  if (!uid || !server) return false;
  try {
    return sessionStorage.getItem(`${FARM_LOAD_ACK_PREFIX}${uid}:${server}`) === '1';
  } catch {
    return false;
  }
}

function writeFarmLoadAck(uid: string | undefined, server: string | null): void {
  if (!uid || !server) return;
  try {
    sessionStorage.setItem(`${FARM_LOAD_ACK_PREFIX}${uid}:${server}`, '1');
  } catch {
    /* ignore quota / private mode */
  }
}

export const Dashboard: React.FC = () => {
  const { t } = useTranslation();
  const { logout, currentUser, isLocalMode } = useAuth();
  const {
    userData,
    farmData,
    withdrawalHistory,
    marketplaceListings,
    marketplaceLoading,
    marketplaceError,
    inventoryData,
    loading,
    error,
  } =
    useUserData();
  useMetaBotSync(userData);
  const [activeTab, setActiveTab] = useState<TabType>('bank');
  const [farmActionBarHost, setFarmActionBarHost] = useState<HTMLElement | null>(null);
  const [showProfile, setShowProfile] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [leaderboardOpenId, setLeaderboardOpenId] = useState(0);
  const [farmVisitNickname, setFarmVisitNickname] = useState<string | null>(null);
  const { selectedServer } = useGameServer();
  const [optimisticSeenAreas, setOptimisticSeenAreas] = useState<Record<string, boolean>>({});
  const activeDisaster = useActiveDisaster();
  const uiScale = useUiScale();
  const { isSmartphone } = useDeviceMode();
  const effectiveScale = isSmartphone ? uiScale.scale * SMARTPHONE_UI_SCALE : uiScale.scale;

  const tabs = useMemo(
    () => [
      { id: 'farm' as const, label: t('nav.tabs.farm'), icon: farmTabIcon },
      { id: 'shop' as const, label: t('nav.tabs.shop'), icon: '🛒' },
      { id: 'fusion' as const, label: t('nav.tabs.fusion'), icon: '⚡' },
      { id: 'inventory' as const, label: t('nav.tabs.inventory'), icon: '🎒' },
      {
        id: 'marketplace' as const,
        label: t('nav.tabs.marketplace'),
        shortLabel: t('nav.tabs.market'),
        icon: '🏪',
      },
      { id: 'jobs' as const, label: t('nav.tabs.jobs'), icon: '👷' },
      { id: 'bank' as const, label: t('nav.tabs.bank'), icon: '💰' },
      {
        id: 'administration' as const,
        label: t('nav.tabs.administration'),
        shortLabel: t('nav.tabs.admin'),
        icon: '📊',
      },
    ],
    [t]
  );

  const handleAreaTutorialDismissed = useCallback(() => {
    setOptimisticSeenAreas((prev) => ({ ...prev, [activeTab]: true }));
  }, [activeTab]);

  const [farmLoadAck, setFarmLoadAck] = useState(() =>
    readFarmLoadAck(currentUser?.uid, selectedServer)
  );
  const [farmLoadSeed] = useState(() => Math.floor(Math.random() * 1000));

  useEffect(() => {
    setFarmLoadAck(readFarmLoadAck(currentUser?.uid, selectedServer));
  }, [currentUser?.uid, selectedServer]);

  if (!farmLoadAck) {
    return (
      <GtaLoadingScreen
        statusMessage={t('app.loading.farm')}
        ready={!loading}
        onContinue={() => {
          writeFarmLoadAck(currentUser?.uid, selectedServer);
          setFarmLoadAck(true);
        }}
        seed={farmLoadSeed}
      />
    );
  }

  if (error && !userData && !isLocalMode) {
    return (
      <GameShell>
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="mcm-glass max-w-md w-full rounded-2xl border border-red-500/30 p-6 text-center">
            <p className="text-red-200 text-sm mb-4">{error}</p>
            <Button
              variant="primary"
              onClick={() => {
                void logout();
              }}
            >
              {t('app.error.reload')}
            </Button>
          </div>
        </div>
      </GameShell>
    );
  }

  const machineCount =
    farmData?.asics?.filter((a) => a.status === 'active').length ?? 0;

  const showProfileSetup = !isLocalMode && needsProfileSetup(userData);

  const areaTutorialSeen =
    !isTutorialArea(activeTab) ||
    optimisticSeenAreas[activeTab] ||
    isAreaTutorialSeen(userData, activeTab);
  const showAreaTutorial = !showProfileSetup && isTutorialArea(activeTab) && !areaTutorialSeen;

  const avatarLetter = (
    userData?.nickname?.[0] ||
    currentUser?.email?.[0] ||
    'J'
  ).toUpperCase();

  return (
    <GameShell fillViewport>
      <ProfileSetupModal open={showProfileSetup} />
      {showLeaderboard && selectedServer && (
        <ServerLeaderboardModal
          key={leaderboardOpenId}
          serverId={selectedServer}
          onClose={() => setShowLeaderboard(false)}
          onVisitFarm={(nickname) => {
            setFarmVisitNickname(nickname);
            setActiveTab('farm');
          }}
        />
      )}
      <AreaTutorialOverlay
        areaId={isTutorialArea(activeTab) ? activeTab : null}
        open={showAreaTutorial}
        nickname={userData?.nickname}
        uid={currentUser?.uid}
        onDismissed={handleAreaTutorialDismissed}
      />

      <div
        className={`mcm-dash relative flex flex-col h-full min-h-0 overflow-hidden${showProfile && !isSmartphone ? ' mcm-dash-profile-open' : ''}${showProfileSetup ? ' mcm-dash-onboarding-active' : ''}${showAreaTutorial ? ' mcm-dash-tutorial-active' : ''}`}
      >
      <DashHudOverlay />
      <HudFrame
        as="header"
        variant="bar"
        accent="cyan"
        data-mcm-tutorial-target="dash-header"
        className="mcm-dash-header shrink-0"
        surfaceClassName="px-0 py-0"
      >
        <div className="max-w-6xl mx-auto px-2 sm:px-4 py-1 sm:py-2 min-w-0">
          <div className="mcm-dash-header-row flex items-center gap-1 sm:gap-2 w-full min-w-0 shrink-0">
            {isSmartphone && (
              <DashHeaderStats
                production={farmData?.totalProduction ?? 0}
                energyCost={farmData?.totalEnergyCost ?? 0}
                activeMachines={machineCount}
                asics={farmData?.asics ?? []}
                productionHint={
                  activeDisaster
                    ? getDisasterBannerEffect(activeDisaster, userData)
                    : undefined
                }
              />
            )}
            <FarmTotalHashCounter asics={farmData?.asics ?? []} className="flex-1 min-w-0" />
            {isLocalMode && <DevDayCounter />}
            <HudChip
              label={t('dashboard.balance')}
              value={`${(userData?.balance ?? 0).toFixed(1)}`}
              icon={<McmLogo size={22} className="rounded-md" alt="" />}
              accent="cyan"
              compact
              iconOnly={isSmartphone}
            />
            <HudChip
              label={t('dashboard.coupons')}
              value={userData?.coupons ?? 0}
              icon="⚡"
              accent="purple"
              compact
              iconOnly={isSmartphone}
            />
            <HudIconButton
              accent="amber"
              onClick={() => {
                setLeaderboardOpenId((id) => id + 1);
                setShowLeaderboard(true);
              }}
              disabled={!selectedServer}
              title={t('leaderboard.open')}
              aria-label={t('leaderboard.open')}
              className="shrink-0"
            >
              <span className="text-base leading-none" aria-hidden>
                🏆
              </span>
            </HudIconButton>
            <NotificationsMenu onOpenJobs={() => setActiveTab('jobs')} />
            {!isSmartphone && (
              <UiScaleControls
                scale={uiScale.scale}
                canIncrease={uiScale.canIncrease}
                canDecrease={uiScale.canDecrease}
                onIncrease={uiScale.increase}
                onDecrease={uiScale.decrease}
              />
            )}
            <SettingsMenu />
            <HudIconButton
              accent="purple"
              size="md"
              onClick={() => (isSmartphone ? setShowProfile(true) : setShowProfile((v) => !v))}
              aria-label={t('nav.profileMenu')}
              aria-expanded={showProfile}
              className="shrink-0"
            >
              <span className="text-white font-bold font-display text-sm sm:text-base">{avatarLetter}</span>
            </HudIconButton>
          </div>

          {!isSmartphone && (
          <AnimatePresence>
            {showProfile && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden min-w-0"
              >
                <div className="mt-4 mcm-glass rounded-xl p-4 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="min-w-0">
                      {userData?.nickname && (
                        <p className="text-sm text-white font-display font-bold truncate">
                          {userData.nickname}
                        </p>
                      )}
                      <p className="text-sm text-slate-400 font-mono truncate max-w-full">
                        {currentUser?.email}
                      </p>
                      {userData?.nationality && (
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          {formatNationalityLabel(userData.nationality, t)}
                        </p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        logout();
                        setShowProfile(false);
                      }}
                    >
                      {isLocalMode ? t('dashboard.restartGame') : t('dashboard.logout')}
                    </Button>
                  </div>
                  <ReferralProgramPanel
                    compact
                    showMyReferrals={false}
                    userData={userData}
                    farmMachineCount={farmData?.asics.length ?? 0}
                    onVisitReferralFarm={(nickname) => {
                      setFarmVisitNickname(nickname);
                      setActiveTab('farm');
                      setShowProfile(false);
                    }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          )}
        </div>
        <DisasterAlertBanner userData={userData} />
      </HudFrame>

      {activeTab === 'farm' && (
        <HudFrame variant="bar" accent="cyan" decor={false} className="mcm-farm-action-bar shrink-0">
          <div
            ref={setFarmActionBarHost}
            className="w-full"
            data-mcm-tutorial-target="farm-action-bar"
          />
        </HudFrame>
      )}

      <FarmActionBarHostContext.Provider
        value={activeTab === 'farm' ? farmActionBarHost : null}
      >
      <div
        className="mcm-dash-body flex flex-1 min-h-0 max-w-6xl w-full mx-auto min-w-0"
        style={{ ['--mcm-ui-scale' as string]: effectiveScale }}
      >
        <div className="mcm-dash-scale-inner flex flex-1 min-h-0 w-full px-2 sm:px-4 py-2 sm:py-4 gap-2 sm:gap-4">
        <aside className="mcm-dash-sidebar hidden mcm-show-sidebar shrink-0 min-w-0">
          <TabNav tabs={tabs} active={activeTab} onChange={setActiveTab} layout="vertical" />
        </aside>

      <main className="mcm-dash-main flex-1 min-w-0 min-h-0 overflow-y-auto overflow-x-hidden">
        <HudFrame variant="panel" accent="cyan" className="min-h-full" surfaceClassName="p-2 sm:p-4">
        <div className="mcm-dash-stats grid grid-cols-3 gap-2 sm:gap-4 mb-3 sm:mb-6">
          <Stat
            label={t('dashboard.totalProduction')}
            value={farmData?.totalProduction ?? 0}
            unit={t('dashboard.unitPerDay')}
            icon="📈"
            color="cyan"
            trend={
              activeDisaster
                ? getDisasterBannerEffect(activeDisaster, userData)
                : undefined
            }
          />
          <Stat
            label={t('dashboard.energyCost')}
            value={farmData?.totalEnergyCost ?? 0}
            unit={t('dashboard.unitPerDay')}
            icon="⚡"
            color="purple"
          />
          <Stat
            label={t('dashboard.activeMachines')}
            value={machineCount}
            icon="🖥️"
            color="green"
            trend={machineCount === 0 ? t('dashboard.buyFirstAsic') : undefined}
          />
        </div>

        <div className="mcm-dash-tabs-horizontal mb-3 sm:mb-6">
          <TabNav tabs={tabs} active={activeTab} onChange={setActiveTab} />
        </div>

        {isSmartphone ? (
          <div className="mcm-dash-tab-panel mt-2 sm:mt-4 pb-4">
            {activeTab === 'farm' && (
              <FarmTab
                farmData={farmData}
                userData={userData}
                externalVisitNickname={farmVisitNickname}
                onExternalVisitConsumed={() => setFarmVisitNickname(null)}
              />
            )}
            {activeTab === 'shop' && (
              <ShopTab
                userData={userData}
                inventoryData={inventoryData}
                farmProduction={farmData?.totalProduction ?? 0}
                farmMachineCount={farmData?.asics?.length ?? 0}
                onOpenInventory={() => setActiveTab('inventory')}
              />
            )}
            {activeTab === 'fusion' && <FusionTab farmData={farmData} userData={userData} />}
            {activeTab === 'inventory' && (
              <InventoryTab
                inventoryData={inventoryData}
                userData={userData}
                farmData={farmData}
              />
            )}
            {activeTab === 'marketplace' && (
              <MarketplaceTab
                userData={userData}
                listings={marketplaceListings}
                loading={marketplaceLoading}
                loadError={marketplaceError}
              />
            )}
            {activeTab === 'jobs' && (
              <JobsTab farmProduction={farmData?.totalProduction ?? 0} />
            )}
            {activeTab === 'bank' && (
              <BankTab
                userData={userData}
                withdrawalHistory={withdrawalHistory}
                farmMachineCount={farmData?.asics.length ?? 0}
              />
            )}
            {activeTab === 'administration' && (
              <AdministrationTab
                userData={userData}
                farmData={farmData}
                onVisitReferralFarm={(nickname) => {
                  setFarmVisitNickname(nickname);
                  setActiveTab('farm');
                }}
              />
            )}
          </div>
        ) : (
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.25, 0.8, 0.25, 1] }}
            className="mcm-dash-tab-panel mt-2 sm:mt-4 pb-4"
          >
            {activeTab === 'farm' && (
              <FarmTab
                farmData={farmData}
                userData={userData}
                externalVisitNickname={farmVisitNickname}
                onExternalVisitConsumed={() => setFarmVisitNickname(null)}
              />
            )}
            {activeTab === 'shop' && (
              <ShopTab
                userData={userData}
                inventoryData={inventoryData}
                farmProduction={farmData?.totalProduction ?? 0}
                farmMachineCount={farmData?.asics?.length ?? 0}
                onOpenInventory={() => setActiveTab('inventory')}
              />
            )}
            {activeTab === 'fusion' && <FusionTab farmData={farmData} userData={userData} />}
            {activeTab === 'inventory' && (
              <InventoryTab
                inventoryData={inventoryData}
                userData={userData}
                farmData={farmData}
              />
            )}
            {activeTab === 'marketplace' && (
              <MarketplaceTab
                userData={userData}
                listings={marketplaceListings}
                loading={marketplaceLoading}
                loadError={marketplaceError}
              />
            )}
            {activeTab === 'jobs' && (
              <JobsTab farmProduction={farmData?.totalProduction ?? 0} />
            )}
            {activeTab === 'bank' && (
              <BankTab
                userData={userData}
                withdrawalHistory={withdrawalHistory}
                farmMachineCount={farmData?.asics.length ?? 0}
              />
            )}
            {activeTab === 'administration' && (
              <AdministrationTab
                userData={userData}
                farmData={farmData}
                onVisitReferralFarm={(nickname) => {
                  setFarmVisitNickname(nickname);
                  setActiveTab('farm');
                }}
              />
            )}
          </motion.div>
        )}
        </HudFrame>
      </main>
        </div>
      </div>
      </FarmActionBarHostContext.Provider>

      {isSmartphone && (
        <HudFrame
          as="nav"
          variant="nav"
          accent="cyan"
          decor={false}
          className="mcm-dash-bottom-nav shrink-0"
          aria-label={t('nav.mainAria')}
        >
          <div className="max-w-6xl mx-auto">
            <TabNav
              tabs={tabs}
              active={activeTab}
              onChange={setActiveTab}
              variant="bottom"
            />
          </div>
        </HudFrame>
      )}

      <footer className="mcm-dash-footer shrink-0 max-w-6xl mx-auto px-4 py-2 sm:py-6 text-center text-[10px] sm:text-xs text-slate-600">
        <p>{t('app.footer')}</p>
        <p className="mt-1">
          <a
            href={whitepaperUrl()}
            className="text-slate-500 hover:text-cyan-400/90 underline-offset-2 hover:underline transition-colors"
          >
            {t('whitepaper.footerLink')}
          </a>
        </p>
      </footer>

      {isSmartphone && (
        <ProfileMenuModal
          open={showProfile}
          onClose={() => setShowProfile(false)}
          userData={userData}
          email={currentUser?.email}
          isLocalMode={isLocalMode}
          farmMachineCount={farmData?.asics.length ?? 0}
          onVisitReferralFarm={(nickname) => {
            setFarmVisitNickname(nickname);
            setActiveTab('farm');
          }}
          onLogout={logout}
        />
      )}
      </div>
    </GameShell>
  );
};
