import { useTranslation } from 'react-i18next';
import { useGameBulletin } from '../hooks/useGameBulletin';
import { LandingShell } from '../components/landing/LandingShell';
import { LandingPlayButton } from '../components/landing/LandingPlayButton';
import { NewsArticleCard } from '../components/news/NewsArticleCard';
import { BulletinLocaleGate } from '../components/news/BulletinLocaleGate';
import { LandingHeroVideo } from '../components/landing/LandingHeroVideo';
import { LandingCreatorsSection } from '../components/landing/LandingCreatorsSection';
import { gameUrl, MEDIA_NEWS_PATH } from '../config/siteUrls';

export function LandingPage() {
  const { t } = useTranslation();
  const { feed, loading } = useGameBulletin();

  const milestones = feed?.milestones ?? [];
  const patches = feed?.patches ?? [];
  const featured = milestones[0];
  const upcoming = milestones.slice(1, 5);
  const latestPatches = patches.slice(0, 4);

  return (
    <BulletinLocaleGate>
      <LandingShell>
        <section className="mcm-landing-hero" aria-label={t('landing.heroAria')}>
          <LandingHeroVideo />
          <div className="mcm-landing-hero-overlay" aria-hidden />
          <div className="mcm-landing-hero-content">
            <h1 className="mcm-landing-hero-title">{t('landing.heroTitle')}</h1>
            <p className="mcm-landing-hero-subtitle">{t('landing.heroSubtitle')}</p>
            <div className="mcm-landing-hero-actions">
              <LandingPlayButton className="mcm-landing-play-btn--hero" />
              <a href="#noticias" className="mcm-landing-hero-secondary">
                {t('landing.viewNews')} →
              </a>
            </div>
          </div>
        </section>

        <div className="mcm-landing-body mcm-news mcm-bulletin">
          {loading && !feed ? (
            <div className="mcm-landing-state">{t('landing.loading')}</div>
          ) : (
            <>
              <section id="noticias" className="mcm-landing-section" aria-labelledby="landing-news-title">
                <div className="mcm-landing-section-head">
                  <div>
                    <p className="mcm-landing-section-label">{t('landing.newsLabel')}</p>
                    <h2 id="landing-news-title" className="mcm-landing-section-title">
                      {t('landing.newsTitle')}
                    </h2>
                    <p className="mcm-landing-section-intro">{t('landing.newsIntro')}</p>
                  </div>
                  <a href={MEDIA_NEWS_PATH} className="mcm-landing-section-more">
                    {t('landing.viewAll')} →
                  </a>
                </div>

                {featured ? (
                  <div className="mcm-landing-featured">
                    <NewsArticleCard article={featured} variant="hero" />
                  </div>
                ) : (
                  <div className="mcm-landing-state">{t('news.empty')}</div>
                )}
              </section>

              {latestPatches.length > 0 || upcoming.length > 0 ? (
                <div className="mcm-landing-news-grid">
                  {latestPatches.length > 0 && (
                    <section
                      id="parches"
                      className="mcm-landing-section mcm-landing-section--patches"
                      aria-labelledby="landing-patches-title"
                    >
                      <div className="mcm-landing-section-head">
                        <div>
                          <p className="mcm-landing-section-label">{t('landing.patchesLabel')}</p>
                          <h2 id="landing-patches-title" className="mcm-landing-section-title">
                            {t('landing.patchesTitle')}
                          </h2>
                          <p className="mcm-landing-section-intro">{t('landing.patchesIntro')}</p>
                        </div>
                      </div>
                      <ol className="mcm-landing-patch-list">
                        {latestPatches.map((article, index) => (
                          <li key={article.id}>
                            <NewsArticleCard
                              article={article}
                              variant="compact"
                              bulletinIndex={latestPatches.length - index}
                            />
                          </li>
                        ))}
                      </ol>
                    </section>
                  )}

                  {upcoming.length > 0 && (
                    <section
                      id="actualizaciones"
                      className="mcm-landing-section"
                      aria-labelledby="landing-updates-title"
                    >
                      <div className="mcm-landing-section-head">
                        <div>
                          <p className="mcm-landing-section-label">{t('landing.updatesLabel')}</p>
                          <h2 id="landing-updates-title" className="mcm-landing-section-title">
                            {t('landing.updatesTitle')}
                          </h2>
                        </div>
                        <a href={MEDIA_NEWS_PATH} className="mcm-landing-section-more">
                          {t('landing.viewAll')} →
                        </a>
                      </div>
                      <ol className="mcm-landing-timeline">
                        {upcoming.map((article, index) => (
                          <li key={article.id}>
                            <NewsArticleCard
                              article={article}
                              variant="bulletin"
                              bulletinIndex={upcoming.length - index}
                            />
                          </li>
                        ))}
                      </ol>
                    </section>
                  )}
                </div>
              ) : null}

              <LandingCreatorsSection />

              <aside className="mcm-landing-cta">
                <h2>{t('landing.ctaTitle')}</h2>
                <p>{t('landing.ctaBody')}</p>
                <a href={gameUrl()} className="mcm-landing-play-btn mcm-landing-play-btn--large">
                  {t('landing.playNow')} →
                </a>
              </aside>
            </>
          )}
        </div>
      </LandingShell>
    </BulletinLocaleGate>
  );
}
