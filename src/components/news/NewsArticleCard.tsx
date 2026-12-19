import { useTranslation } from 'react-i18next';
import type { CryptoNewsArticle } from '../../types/news';
import { mediaUrl, MEDIA_NEWS_PATH } from '../../config/siteUrls';
import { bulletinTagKey } from '../../services/gameBulletinService';
import { articleCoverStyle, hasArticleImage } from '../../utils/articleCover';
import { formatNewsDate } from './NewsShell';

interface NewsArticleCardProps {
  article: CryptoNewsArticle;
  variant?: 'hero' | 'feed' | 'compact' | 'sidebar' | 'bulletin';
  basePath?: string;
  bulletinIndex?: number;
}

export function NewsArticleCard({
  article,
  variant = 'feed',
  basePath = mediaUrl(MEDIA_NEWS_PATH),
  bulletinIndex,
}: NewsArticleCardProps) {
  const { t, i18n } = useTranslation();
  const href = `${basePath}/${article.slug}`;
  const time = formatNewsDate(article.publishedAt, i18n.language);
  const tagKey = bulletinTagKey(article.slug);

  if (variant === 'hero') {
    return (
      <article className="mcm-news-hero mcm-bulletin-hero">
        <a href={href} className="mcm-news-hero-link">
          <span className="mcm-bulletin-tag">{t(tagKey)}</span>
          {article.imageUrl ? (
            <img
              src={article.imageUrl}
              alt=""
              className="mcm-news-hero-image"
              loading="eager"
            />
          ) : (
            <div
              className="mcm-news-hero-image mcm-news-hero-image--placeholder"
              style={articleCoverStyle(article)}
            />
          )}
          <h2 className="mcm-news-hero-title">{article.title}</h2>
          <p className="mcm-news-hero-excerpt">{article.excerpt}</p>
          <div className="mcm-news-hero-meta">
            <time dateTime={article.publishedAt}>{time}</time>
          </div>
        </a>
      </article>
    );
  }

  if (variant === 'bulletin') {
    return (
      <article className="mcm-bulletin-entry">
        <a href={href} className="mcm-bulletin-entry-link">
          <div className="mcm-bulletin-entry-marker" aria-hidden>
            {bulletinIndex != null && (
              <span className="mcm-bulletin-entry-num">{String(bulletinIndex).padStart(2, '0')}</span>
            )}
          </div>
          {hasArticleImage(article) && (
            <div className="mcm-bulletin-entry-thumb" aria-hidden>
              <img src={article.imageUrl} alt="" loading="lazy" />
            </div>
          )}
          <div className="mcm-bulletin-entry-body">
            <div className="mcm-bulletin-entry-meta">
              <span className="mcm-bulletin-tag">{t(tagKey)}</span>
              <time dateTime={article.publishedAt}>{time}</time>
            </div>
            <h3>{article.title}</h3>
            <p>{article.excerpt}</p>
            <span className="mcm-bulletin-entry-read">{t('news.readUpdate')} →</span>
          </div>
        </a>
      </article>
    );
  }

  if (variant === 'compact') {
    return (
      <article className="mcm-news-card mcm-news-card--compact mcm-bulletin-card--compact">
        <a href={href} className="mcm-bulletin-compact-link">
          {hasArticleImage(article) && (
            <div className="mcm-bulletin-compact-thumb" aria-hidden>
              <img src={article.imageUrl} alt="" loading="lazy" />
            </div>
          )}
          <div>
            <span className="mcm-bulletin-tag mcm-bulletin-tag--sm">{t(tagKey)}</span>
            <h3>{article.title}</h3>
            <time dateTime={article.publishedAt}>{time}</time>
          </div>
        </a>
      </article>
    );
  }

  if (variant === 'sidebar') {
    return (
      <article className="mcm-news-card mcm-news-card--sidebar">
        <a href={href}>
          <h3>{article.title}</h3>
          <p>{article.excerpt}</p>
          <time dateTime={article.publishedAt}>{time}</time>
        </a>
      </article>
    );
  }

  return (
    <article className="mcm-news-card mcm-news-card--feed">
      <a href={href}>
        <div className="mcm-news-card-feed-row">
          <div className="mcm-news-card-thumb" style={articleCoverStyle(article)} aria-hidden />
          <div className="mcm-news-card-feed-body">
            <div className="mcm-news-card-meta">
              <span className="mcm-bulletin-tag mcm-bulletin-tag--sm">{t(tagKey)}</span>
              <time dateTime={article.publishedAt}>{time}</time>
            </div>
            <h2>{article.title}</h2>
            <p>{article.excerpt}</p>
          </div>
        </div>
      </a>
    </article>
  );
}
