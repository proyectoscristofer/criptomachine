import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useGameBulletin } from '../hooks/useGameBulletin';
import { bulletinTagKey, findBulletinArticle } from '../services/gameBulletinService';
import { bulletinHomeUrl } from '../config/gameBulletin';
import { mediaUrl, MEDIA_NEWS_PATH } from '../config/siteUrls';
import { canonicalNewsArticleSlug } from '../config/newsRoutes';
import { resolveBulletinLocale } from '../config/gameBulletinLocale';
import { NewsShell, formatNewsDate } from '../components/news/NewsShell';
import { NewsArticleCard } from '../components/news/NewsArticleCard';
import { articleCoverStyle } from '../utils/articleCover';

interface NewsArticlePageProps {
  slug: string;
}

export function NewsArticlePage({ slug }: NewsArticlePageProps) {
  const { t, i18n } = useTranslation();
  const { feed, loading } = useGameBulletin();
  const canonicalSlug = canonicalNewsArticleSlug(slug);
  const locale = resolveBulletinLocale(i18n.language);

  useEffect(() => {
    if (canonicalSlug !== slug) {
      window.history.replaceState(null, '', `${mediaUrl(MEDIA_NEWS_PATH)}/${canonicalSlug}`);
    }
  }, [canonicalSlug, slug]);

  const article = findBulletinArticle(slug, locale);

  if (loading && !feed) {
    return (
      <NewsShell>
        <div className="mcm-news-state">{t('news.loading')}</div>
      </NewsShell>
    );
  }

  if (!article) {
    return (
      <NewsShell>
        <div className="mcm-news-article mcm-news-article--missing">
          <h1>{t('news.notFound')}</h1>
          <a href={bulletinHomeUrl()}>{t('news.backToNews')}</a>
        </div>
      </NewsShell>
    );
  }

  const related = (feed?.articles ?? [])
    .filter((a) => a.slug !== article.slug)
    .slice(0, 3);
  const time = formatNewsDate(article.publishedAt, i18n.language);
  const tagKey = bulletinTagKey(article.slug);

  return (
    <NewsShell>
      <article className="mcm-news-article mcm-bulletin-article">
        <nav className="mcm-news-breadcrumb" aria-label="Breadcrumb">
          <a href={bulletinHomeUrl()}>{t('news.brand')}</a>
          <span>/</span>
          <span>{t(tagKey)}</span>
        </nav>

        <header className="mcm-news-article-header">
          <span className="mcm-bulletin-tag">{t(tagKey)}</span>
          {article.imageUrl ? (
            <img
              src={article.imageUrl}
              alt=""
              className="mcm-news-article-image"
              loading="lazy"
            />
          ) : (
            <div
              className="mcm-news-article-image mcm-news-hero-image--placeholder"
              style={articleCoverStyle(article)}
              aria-hidden
            />
          )}
          <h1>{article.title}</h1>
          <p className="mcm-news-article-dek">{article.excerpt}</p>
          <div className="mcm-news-article-meta mcm-bulletin-article-meta">
            <time dateTime={article.publishedAt}>{time}</time>
            {article.author && <span>{article.author}</span>}
          </div>
        </header>

        <div className="mcm-news-article-body mcm-news-prose">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{article.body}</ReactMarkdown>
        </div>

        {related.length > 0 && (
          <section className="mcm-news-related">
            <h2>{t('news.related')}</h2>
            <div className="mcm-news-related-grid">
              {related.map((item) => (
                <NewsArticleCard key={item.id} article={item} variant="compact" />
              ))}
            </div>
          </section>
        )}

        <a href={bulletinHomeUrl()} className="mcm-news-back-link">
          ← {t('news.backToNews')}
        </a>
      </article>
    </NewsShell>
  );
}
