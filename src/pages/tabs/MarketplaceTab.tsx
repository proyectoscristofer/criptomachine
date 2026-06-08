import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { MarketplaceListingCard } from '../../components/MarketplaceListingCard';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import { useToast } from '../../context/ToastContext';
import { useSound } from '../../context/SoundContext';
import { useAuth } from '../../context/AuthContext';
import { translateServerMessage } from '../../utils/translateServerMessage';
import type { MarketplaceListing, User } from '../../types';

interface MarketplaceTabProps {
  userData: User | null;
  listings: MarketplaceListing[];
  loading?: boolean;
  loadError?: string | null;
}

const MarketplaceTab: React.FC<MarketplaceTabProps> = ({
  userData,
  listings,
  loading = false,
  loadError = null,
}) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const { play } = useSound();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const uid = currentUser?.uid ?? '';
  const balance = userData?.balance ?? 0;

  const { mine, others } = useMemo(() => {
    const mineList: MarketplaceListing[] = [];
    const otherList: MarketplaceListing[] = [];
    for (const l of listings) {
      if (l.sellerId === uid) mineList.push(l);
      else otherList.push(l);
    }
    return { mine: mineList, others: otherList };
  }, [listings, uid]);

  const run = async (id: string, action: () => Promise<{ success: boolean; message: string; error?: string }>) => {
    setLoadingId(id);
    try {
      const result = await action();
      if (result.success) {
        void play('claim');
        showToast(translateServerMessage(result.message), 'success');
      } else {
        void play('error');
        showToast(translateServerMessage(result.error || result.message), 'error');
      }
    } finally {
      setLoadingId(null);
    }
  };

  if (loading && listings.length === 0) {
    return (
      <div className="space-y-8">
        <SectionHeader title={t('marketplace.title')} subtitle={t('marketplace.subtitle')} />
        <p className="text-center text-slate-500 py-12">{t('marketplace.loading')}</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="space-y-8">
        <SectionHeader title={t('marketplace.title')} subtitle={t('marketplace.subtitle')} />
        <EmptyState
          icon="⚠️"
          title={t('marketplace.loadErrorTitle')}
          description={loadError}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <SectionHeader
        title={t('marketplace.title')}
        subtitle={t('marketplace.subtitle')}
      />

      {mine.length > 0 && (
        <>
          <SectionHeader
            title={t('marketplace.myListings')}
            subtitle={t('marketplace.myListingsSubtitle', { count: mine.length })}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
            {mine.map((listing) => (
              <MarketplaceListingCard
                key={listing.id}
                listing={listing}
                balance={balance}
                action={
                  <Button
                    variant="ghost"
                    fullWidth
                    size="md"
                    loading={loadingId === listing.id}
                    onClick={() =>
                      run(listing.id, () =>
                        cloudFunctionsService.cancelMarketplaceListing(listing.id)
                      )
                    }
                  >
                    {t('marketplace.cancelAndRecover')}
                  </Button>
                }
              />
            ))}
          </div>
        </>
      )}

      <SectionHeader
        title={t('marketplace.onSale')}
        subtitle={
          others.length === 0
            ? t('marketplace.onSaleEmpty')
            : t('marketplace.onSaleCount', { count: others.length })
        }
      />

      {others.length === 0 ? (
        <EmptyState
          icon="📭"
          title={t('marketplace.noOtherListings')}
          description={t('marketplace.noOtherListingsDescription')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
          {others.map((listing) => {
            const canAfford = balance >= listing.askingPrice;
            return (
              <MarketplaceListingCard
                key={listing.id}
                listing={listing}
                balance={balance}
                showSeller
                action={
                  <Button
                    fullWidth
                    size="md"
                    loading={loadingId === listing.id}
                    disabled={!canAfford}
                    variant={canAfford ? 'success' : 'ghost'}
                    onClick={() =>
                      run(listing.id, () =>
                        cloudFunctionsService.buyMarketplaceListing(listing.id)
                      )
                    }
                  >
                    {canAfford
                      ? t('marketplace.buy', { price: listing.askingPrice.toFixed(2) })
                      : t('marketplace.insufficientBalance')}
                  </Button>
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MarketplaceTab;
