import type { CryptoNewsArticle } from '../types/news';
import type { NftsRssSourceConfig } from '../config/nftsNewsSources';
import { getImageFromRssItemBlock } from './gamingFeedImages';

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

function getTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i');
  const m = block.match(re);
  if (!m) return '';
  const raw = m[1]!.trim();
  const cdata = raw.match(/^<!\[CDATA\[([\s\S]*)\]\]>$/);
  return decodeEntities(cdata ? cdata[1]! : raw);
}

function slugFromUrl(url: string, prefix: string): string {
  try {
    const path = new URL(url).pathname.replace(/\/$/, '');
    const base = path.split('/').filter(Boolean).pop() ?? 'article';
    return prefix ? `${prefix}${base}` : base;
  } catch {
    return prefix ? `${prefix}article` : 'article';
  }
}

function htmlToText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function parseNftsRssXml(xml: string, source: NftsRssSourceConfig): CryptoNewsArticle[] {
  const items = xml.split(/<item\b/i).slice(1);
  const articles: CryptoNewsArticle[] = [];

  for (const chunk of items) {
    const block = `<item${chunk}`;
    const title = getTag(block, 'title');
    const link = getTag(block, 'link').split('#')[0]!;
    if (!title || !link) continue;

    const description = htmlToText(getTag(block, 'description'));
    const contentEncoded = htmlToText(getTag(block, 'content:encoded'));
    const body = contentEncoded || description;
    const excerpt = description.slice(0, 320) || body.slice(0, 320);

    if (source.topicFilter && !source.topicFilter.test(`${title} ${excerpt}`)) {
      continue;
    }

    articles.push({
      id: `${source.key}:${getTag(block, 'guid') || link}`,
      slug: slugFromUrl(link, source.slugPrefix),
      title,
      excerpt,
      body: body || description,
      category: 'tech',
      sentiment: 'neutral',
      publishedAt: new Date(Date.parse(getTag(block, 'pubDate')) || Date.now()).toISOString(),
      sourceUrl: link,
      imageUrl: getImageFromRssItemBlock(block, getTag),
      author: getTag(block, 'dc:creator') || undefined,
    });
  }

  return articles;
}

export function mergeNftsRssArticles(articles: CryptoNewsArticle[], limit: number): CryptoNewsArticle[] {
  const seen = new Set<string>();
  const unique: CryptoNewsArticle[] = [];

  for (const article of articles.sort(
    (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)
  )) {
    const key = article.sourceUrl.replace(/\/$/, '').toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(article);
  }

  return unique.slice(0, limit);
}
