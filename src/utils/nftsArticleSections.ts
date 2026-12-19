import type { CryptoNewsArticle } from '../types/news';
import type { NftsNavSection } from '../config/nftsSite';

const P2E_RE =
  /\b(play[- ]?to[- ]?earn|p2e|play[- ]?and[- ]?earn|token rewards?|guild|scholarship|earn(?:ing)?|rewards? pool|prize pool)\b/i;
const COLLECTIBLE_RE =
  /\b(nfts?|collectible|collection|mint|opensea|digital collectible|trading card|avatar)\b/i;

const P2E_BRANDS_RE =
  /\b(axie|ygg|yield guild|illuvium|pixels|ronin|gala games|immutable|stepn|sandbox)\b/i;

function articleText(article: Pick<CryptoNewsArticle, 'title' | 'excerpt' | 'body'>): string {
  return `${article.title} ${article.excerpt} ${article.body ?? ''}`;
}

export function classifyNftsArticle(
  article: Pick<CryptoNewsArticle, 'title' | 'excerpt' | 'body'>
): NftsNavSection {
  const text = articleText(article);
  if (P2E_RE.test(text) || P2E_BRANDS_RE.test(text)) return 'p2e';
  if (COLLECTIBLE_RE.test(text)) return 'collectibles';
  return 'gamefi';
}

export function articlesByNftsSection(
  articles: CryptoNewsArticle[],
  section: NftsNavSection,
  limit?: number
): CryptoNewsArticle[] {
  const filtered = articles.filter((article) => classifyNftsArticle(article) === section);
  const slice = limit ? filtered.slice(0, limit) : filtered;
  if (slice.length > 0 || section === 'gamefi') return slice;

  // Fallback: surface recent feed items so empty sections still have coverage
  return articles.slice(0, limit ?? 6);
}

export function nftsSectionLabelKey(section: NftsNavSection): `nfts.sections.${NftsNavSection}` {
  return `nfts.sections.${section}`;
}
