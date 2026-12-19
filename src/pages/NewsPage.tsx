import { useTranslation } from 'react-i18next';
import { useGameBulletin } from '../hooks/useGameBulletin';
import { NewsShell } from '../components/news/NewsShell';
import { NewsArticleCard } from '../components/news/NewsArticleCard';
import { gameUrl } from '../config/siteUrls';

export function NewsPage() {
  const { t } = useTranslation();
  const { feed, loading } = useGameBulletin();

  if (loading && !feed) {
    return (
      <NewsShell>
        <div className="mcm-news-state">{t('news.loading')}</div>
      </NewsShell>
    );
  }

  const articles = feed?.articles ?? [];
  const milestones = feed?.milestones ?? [];
  const patches = feed?.patches ?? [];

  if (articles.length === 0) {
    return (
      <NewsShell>
        <div className="mcm-news-state">{t('news.empty')}</div>
      </NewsShell>
    );
  }

  const [featured] = milestones;

  return (
    <NewsShell>
      <div className="mcm-bulletin-page">
        <header className="mcm-bulletin-intro">
          <p className="mcm-bulletin-intro-label">{t('news.bulletinLabel')}</p>
          <h1 className="mcm-bulletin-intro-title">{t('news.bulletinHeadline')}</h1>
          <p className="mcm-bulletin-intro-text">{t('news.bulletinIntro')}</p>
        </header>

        {featured && (
          <section className="mcm-bulletin-featured" aria-label={t('news.latestUpdate')}>
            <NewsArticleCard article={featured} variant="hero" />
          </section>
        )}

        {patches.length > 0 && (
          <section className="mcm-bulletin-patches" aria-labelledby="bulletin-patches-title">
            <h2 id="bulletin-patches-title" className="mcm-bulletin-patches-title">
              {t('news.patchesTitle')}
            </h2>
            <p className="mcm-bulletin-patches-intro">{t('news.patchesIntro')}</p>
            <ol className="mcm-bulletin-patches-list">
              {patches.map((article, index) => (
                <li key={article.id}>
                  <NewsArticleCard
                    article={article}
                    variant="compact"
                    bulletinIndex={patches.length - index}
                  />
                </li>
              ))}
            </ol>
          </section>
        )}

        <section className="mcm-bulletin-timeline" aria-labelledby="bulletin-timeline-title">
          <h2 id="bulletin-timeline-title" className="mcm-bulletin-timeline-title">
            {t('news.updatesTitle')}
          </h2>
          <ol className="mcm-bulletin-timeline-list">
            {milestones.map((article, index) => (
              <li key={article.id}>
                <NewsArticleCard
                  article={article}
                  variant="bulletin"
                  bulletinIndex={milestones.length - index}
                />
              </li>
            ))}
          </ol>
        </section>

        <aside className="mcm-bulletin-cta">
          <p>{t('news.playCta')}</p>
          <a href={gameUrl()} className="mcm-bulletin-play-btn mcm-bulletin-play-btn--large">
            {t('news.playGame')} →
          </a>
        </aside>
      </div>
    </NewsShell>
  );
}
