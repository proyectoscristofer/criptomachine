import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useNftsNews } from '../hooks/useNftsNews';
import { findNftsArticleBySlug } from '../services/nftsFeedService';
import { resolveNftsSiteLocale } from '../config/nftsSiteLocale';
import { NFTS_SITE, nftsHomeUrl } from '../config/nftsSite';
import { canonicalNftsArticleSlug } from '../config/newsRoutes';
import { mediaUrl, MEDIA_NFTS_PATH } from '../config/siteUrls';
import { classifyNftsArticle, nftsSectionLabelKey } from '../utils/nftsArticleSections';
import { NftsShell } from '../components/nfts/NftsShell';
import { NewsSentimentBadge, formatNewsDate } from '../components/news/NewsShell';
import { NftsArticleCard } from '../components/nfts/NftsArticleCard';
import { articleCoverStyle } from '../utils/articleCover';

interface NftsArticlePageProps {
  slug: string;
}

export function NftsArticlePage({ slug }: NftsArticlePageProps) {
  const { t, i18n } = useTranslation();
  const { feed, loading, error, refresh } = useNftsNews();
  const locale = resolveNftsSiteLocale(i18n.language);
  const canonicalSlug = canonicalNftsArticleSlug(slug);

  useEffect(() => {
    if (canonicalSlug !== slug) {
      window.history.replaceState(null, '', `${mediaUrl(MEDIA_NFTS_PATH)}/${canonicalSlug}`);
    }
  }, [canonicalSlug, slug]);

  const article = feed ? findNftsArticleBySlug(feed, slug, locale) : undefined;

  if (loading && !feed) {
    return (
      <NftsShell>
        <div className="mcm-nfts-state">{t('nfts.loading')}</div>
      </NftsShell>
    );
  }

  if (!article) {
    return (
      <NftsShell updatedAt={feed?.updatedAt} onRefresh={refresh}>
        <div className="mcm-nfts-article mcm-nfts-article--missing">
          <h1>{error ? t('nfts.error') : t('nfts.notFound')}</h1>
          <a href={nftsHomeUrl()}>{t('nfts.backToNfts')}</a>
        </div>
      </NftsShell>
    );
  }

  const related = (feed?.articles ?? [])
    .filter((a) => a.slug !== article.slug)
    .slice(0, 3);
  const time = formatNewsDate(article.publishedAt, i18n.language);
  const section = article.editorial
    ? t('nfts.sections.spotlight')
    : t(nftsSectionLabelKey(classifyNftsArticle(article)));

  return (
    <NftsShell updatedAt={feed?.updatedAt} onRefresh={refresh} refreshing={loading}>
      <article className="mcm-nfts-article">
        <nav className="mcm-nfts-breadcrumb" aria-label="Breadcrumb">
          <a href={nftsHomeUrl()}>{t('nfts.brand')}</a>
          <span>/</span>
          <span>{section}</span>
        </nav>

        <header className="mcm-nfts-article-header">
          {article.imageUrl ? (
            <img
              src={article.imageUrl}
              alt=""
              className="mcm-nfts-article-image"
              loading="lazy"
            />
          ) : (
            <div
              className="mcm-nfts-article-image mcm-news-hero-image--placeholder"
              style={articleCoverStyle(article)}
              aria-hidden
            />
          )}
          <span className="mcm-nfts-pill">{section}</span>
          <h1>{article.title}</h1>
          <p className="mcm-nfts-article-dek">{article.excerpt}</p>
          <div className="mcm-nfts-article-meta">
            <NewsSentimentBadge sentiment={article.sentiment} />
            <time dateTime={article.publishedAt}>{time}</time>
            {article.author && <span>{article.author}</span>}
          </div>
        </header>

        <div className="mcm-nfts-article-body mcm-nfts-prose">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{article.body}</ReactMarkdown>
        </div>

        {!article.editorial && article.sourceUrl.startsWith('http') && (
          <p className="mcm-nfts-read-source">
            {t('nfts.readFull')}{' '}
            <a href={article.sourceUrl} target="_blank" rel="noopener noreferrer">
              {NFTS_SITE.sourceName}
            </a>
          </p>
        )}

        {related.length > 0 && (
          <section className="mcm-nfts-related">
            <h2>{t('nfts.related')}</h2>
            <div className="mcm-nfts-related-grid">
              {related.map((item) => (
                <NftsArticleCard key={item.id} article={item} variant="card" />
              ))}
            </div>
          </section>
        )}

        <a href={nftsHomeUrl()} className="mcm-nfts-back-link">
          ← {t('nfts.backToNfts')}
        </a>
      </article>
    </NftsShell>
  );
}
