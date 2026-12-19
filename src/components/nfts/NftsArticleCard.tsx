import { useTranslation } from 'react-i18next';
import type { CryptoNewsArticle } from '../../types/news';
import { articleCoverStyle } from '../../utils/articleCover';
import { classifyNftsArticle, nftsSectionLabelKey } from '../../utils/nftsArticleSections';
import { mediaUrl, MEDIA_NFTS_PATH } from '../../config/siteUrls';
import { formatNewsDate } from '../news/NewsShell';

type NftsCardVariant = 'hero' | 'card' | 'rail' | 'mini';

interface NftsArticleCardProps {
  article: CryptoNewsArticle;
  variant?: NftsCardVariant;
  basePath?: string;
}

export function NftsArticleCard({
  article,
  variant = 'card',
  basePath = mediaUrl(MEDIA_NFTS_PATH),
}: NftsArticleCardProps) {
  const { t, i18n } = useTranslation();
  const href = `${basePath}/${article.slug}`;
  const time = formatNewsDate(article.publishedAt, i18n.language);
  const category = article.editorial
    ? t('nfts.sections.spotlight')
    : t(nftsSectionLabelKey(classifyNftsArticle(article)));

  if (variant === 'hero') {
    return (
      <article className="mcm-nfts-hero">
        <a href={href} className="mcm-nfts-hero-link">
          <div className="mcm-nfts-hero-media" style={articleCoverStyle(article)}>
            <div className="mcm-nfts-hero-scrim" />
            <span className="mcm-nfts-pill mcm-nfts-hero-pill">{category}</span>
            <div className="mcm-nfts-hero-copy">
              <h1>{article.title}</h1>
              <p>{article.excerpt}</p>
              <time dateTime={article.publishedAt}>{time}</time>
            </div>
          </div>
        </a>
      </article>
    );
  }

  if (variant === 'rail') {
    return (
      <article className="mcm-nfts-rail-card">
        <a href={href}>
          <div className="mcm-nfts-rail-thumb" style={articleCoverStyle(article)} />
          <span className="mcm-nfts-pill mcm-nfts-pill--sm">{category}</span>
          <h3>{article.title}</h3>
          <time dateTime={article.publishedAt}>{time}</time>
        </a>
      </article>
    );
  }

  if (variant === 'mini') {
    return (
      <article className="mcm-nfts-mini-card">
        <a href={href}>
          <h3>{article.title}</h3>
          <time dateTime={article.publishedAt}>{time}</time>
        </a>
      </article>
    );
  }

  return (
    <article className="mcm-nfts-grid-card">
      <a href={href}>
        <div className="mcm-nfts-grid-thumb" style={articleCoverStyle(article)}>
          {!article.imageUrl && <span className="mcm-nfts-grid-fallback" aria-hidden>◆</span>}
        </div>
        <div className="mcm-nfts-grid-body">
          <span className="mcm-nfts-pill mcm-nfts-pill--sm">{category}</span>
          <h2>{article.title}</h2>
          <p>{article.excerpt}</p>
          <time dateTime={article.publishedAt}>{time}</time>
        </div>
      </a>
    </article>
  );
}

export function NftsTrendingList({
  articles,
  basePath = mediaUrl(MEDIA_NFTS_PATH),
}: {
  articles: CryptoNewsArticle[];
  basePath?: string;
}) {
  return (
    <ol className="mcm-nfts-trending">
      {articles.map((article, i) => (
        <li key={article.id}>
          <span className="mcm-nfts-trending-rank">{String(i + 1).padStart(2, '0')}</span>
          <a href={`${basePath}/${article.slug}`}>
            <span>{article.title}</span>
          </a>
        </li>
      ))}
    </ol>
  );
}
