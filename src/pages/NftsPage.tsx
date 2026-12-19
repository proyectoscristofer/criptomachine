import { useTranslation } from 'react-i18next';
import { useNftsNews } from '../hooks/useNftsNews';
import { MCM_COLLABORATORS } from '../config/nftsEditorial';
import { articlesByNftsSection } from '../utils/nftsArticleSections';
import { mcmGameArticles, spotlightNftsArticles } from '../utils/nftsFeedSections';
import { NftsShell } from '../components/nfts/NftsShell';
import { NftsArticleCard, NftsTrendingList } from '../components/nfts/NftsArticleCard';

export function NftsPage() {
  const { t } = useTranslation();
  const { feed, loading, error, refresh, refreshing } = useNftsNews();

  const articles = feed?.articles ?? [];
  const ecosystem = spotlightNftsArticles(articles);
  const mcmStories = mcmGameArticles(articles);
  const hasRssContent = ecosystem.length > 0;

  if (loading && !hasRssContent) {
    return (
      <NftsShell>
        <div className="mcm-nfts-state">{t('nfts.loading')}</div>
      </NftsShell>
    );
  }

  if (error && !hasRssContent) {
    return (
      <NftsShell onRefresh={refresh}>
        <div className="mcm-nfts-state mcm-nfts-state--error">
          <p>{t('nfts.error')}</p>
          <button type="button" onClick={refresh}>
            {t('nfts.retry')}
          </button>
        </div>
      </NftsShell>
    );
  }

  if (!hasRssContent && articles.length === 0) {
    return (
      <NftsShell onRefresh={refresh} updatedAt={feed?.updatedAt}>
        <div className="mcm-nfts-state">{t('nfts.empty')}</div>
      </NftsShell>
    );
  }

  const hero = ecosystem.find((a) => a.imageUrl) ?? ecosystem[0]!;
  const rail = ecosystem.filter((a) => a.id !== hero.id).slice(0, 14);
  const pool = ecosystem.filter((a) => a.id !== hero.id);
  const gamefiArticles = articlesByNftsSection(pool, 'gamefi', 12);
  const p2eArticles = articlesByNftsSection(ecosystem, 'p2e', 12);
  const collectiblesArticles = articlesByNftsSection(ecosystem, 'collectibles', 9);
  const trending = ecosystem.slice(0, 8);

  return (
    <NftsShell updatedAt={feed?.updatedAt} onRefresh={refresh} refreshing={refreshing || loading}>
      <NftsArticleCard article={hero} variant="hero" />

      <section className="mcm-nfts-rail-section" aria-label={t('nfts.trending')}>
        <div className="mcm-nfts-section-head">
          <h2>{t('nfts.trending')}</h2>
        </div>
        <div className="mcm-nfts-rail-scroll">
          {rail.map((article) => (
            <NftsArticleCard key={article.id} article={article} variant="rail" />
          ))}
        </div>
      </section>

      <div className="mcm-nfts-layout">
        <div className="mcm-nfts-primary">
          <section className="mcm-nfts-grid-section" id="gamefi">
            <div className="mcm-nfts-section-head">
              <h2>{t('nfts.sections.gamefi')}</h2>
            </div>
            <div className="mcm-nfts-grid">
              {gamefiArticles.map((article) => (
                <NftsArticleCard key={article.id} article={article} variant="card" />
              ))}
            </div>
          </section>

          <section className="mcm-nfts-grid-section mcm-nfts-grid-section--p2e" id="p2e">
            <div className="mcm-nfts-section-head">
              <h2>{t('nfts.sections.p2e')}</h2>
              <p className="mcm-nfts-section-dek">{t('nfts.p2eDek')}</p>
            </div>
            <div className="mcm-nfts-grid">
              {p2eArticles.map((article) => (
                <NftsArticleCard key={article.id} article={article} variant="card" />
              ))}
            </div>
          </section>

          {collectiblesArticles.length > 0 && (
            <section className="mcm-nfts-grid-section" id="collectibles">
              <div className="mcm-nfts-section-head">
                <h2>{t('nfts.sections.collectibles')}</h2>
              </div>
              <div className="mcm-nfts-grid mcm-nfts-grid--compact">
                {collectiblesArticles.map((article) => (
                  <NftsArticleCard key={article.id} article={article} variant="card" />
                ))}
              </div>
            </section>
          )}

          {mcmStories.length > 0 && (
            <section className="mcm-nfts-grid-section mcm-nfts-grid-section--mcm" id="mcm">
              <div className="mcm-nfts-section-head">
                <h2>{t('nfts.mcmStories')}</h2>
                <p className="mcm-nfts-section-dek">{t('nfts.mcmStoriesDek')}</p>
              </div>
              <div className="mcm-nfts-grid mcm-nfts-grid--compact">
                {mcmStories.map((article) => (
                  <NftsArticleCard key={article.id} article={article} variant="card" />
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="mcm-nfts-sidebar">
          <section className="mcm-nfts-sidebar-block">
            <h3>{t('nfts.featured')}</h3>
            <div className="mcm-nfts-mini-list">
              {ecosystem.slice(0, 8).map((article) => (
                <NftsArticleCard key={article.id} article={article} variant="mini" />
              ))}
            </div>
          </section>

          <section className="mcm-nfts-sidebar-block">
            <h3>{t('nfts.trending')}</h3>
            <NftsTrendingList articles={trending} />
          </section>

          <aside className="mcm-nfts-partners">
            <p className="mcm-nfts-partners-label">{t('nfts.partnersLabel')}</p>
            <p className="mcm-nfts-partners-names">{MCM_COLLABORATORS.join(' · ')}</p>
          </aside>
        </aside>
      </div>
    </NftsShell>
  );
}
