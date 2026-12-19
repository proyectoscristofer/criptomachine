import type { NewsCategory, NewsSentiment } from '../types/news';

export interface ParsedRssArticle {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  category: NewsCategory;
  sentiment: NewsSentiment;
  publishedAt: string;
  sourceUrl: string;
  imageUrl?: string;
  author?: string;
  live?: boolean;
}

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

function stripCdata(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^<!\[CDATA\[([\s\S]*)\]\]>$/);
  return decodeEntities(match ? match[1]!.trim() : trimmed);
}

function getTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i');
  const m = block.match(re);
  return m ? stripCdata(m[1]!) : '';
}

function getAllCategories(block: string): string[] {
  const re = /<category[^>]*>([\s\S]*?)<\/category>/gi;
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(block)) !== null) {
    out.push(stripCdata(m[1]!));
  }
  return out;
}

function getMediaUrl(block: string): string | undefined {
  const fromTag =
    block.match(/<media:content[^>]+url=["']([^"']+)["']/i)?.[1] ||
    block.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i)?.[1] ||
    block.match(/<enclosure[^>]+url=["']([^"']+)["']/i)?.[1];
  if (fromTag) return fromTag.replace(/&amp;/g, '&');

  const description = getTag(block, 'description');
  const content = getTag(block, 'content:encoded') || description;
  const fromHtml = content.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1];
  return fromHtml?.replace(/&amp;/g, '&');
}

export function slugFromArticleUrl(url: string): string {
  try {
    const path = new URL(url).pathname.replace(/\/$/, '');
    return path.split('/').filter(Boolean).pop() ?? 'article';
  } catch {
    return 'article';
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

export function mapRssCategory(categories: string[], link: string): NewsCategory {
  const blob = `${categories.join(' ')} ${link}`.toLowerCase();

  if (
    blob.includes('мнен') ||
    blob.includes('opinion') ||
    blob.includes('/opinion')
  ) {
    return 'opinion';
  }
  if (
    blob.includes('регулир') ||
    blob.includes('закон') ||
    blob.includes('policy') ||
    blob.includes('regulation')
  ) {
    return 'policy';
  }
  if (
    blob.includes('финанс') ||
    blob.includes('finance') ||
    blob.includes('business') ||
    blob.includes('инвест')
  ) {
    return 'finance';
  }
  if (
    blob.includes('техн') ||
    blob.includes('блокчейн') ||
    blob.includes('blockchain') ||
    blob.includes('/tech') ||
    blob.includes('defi') ||
    blob.includes('майнинг')
  ) {
    return 'tech';
  }
  if (blob.includes('press') || blob.includes('релиз')) {
    return 'press';
  }
  return 'markets';
}

function inferSentiment(title: string): NewsSentiment {
  const t = title.toLowerCase();
  if (
    /\b(рост|выше|рекорд|подорожал|вырос|rally|surge|climb|high)\b/.test(t) &&
    !/\b(упал|обвал|crash|fall|drop|hack)\b/.test(t)
  ) {
    return 'positive';
  }
  if (/\b(упал|обвал|падени|crash|fall|drop|hack|мошенн|danger)\b/.test(t)) {
    return 'negative';
  }
  return 'neutral';
}

function parsePubDate(raw: string): string {
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : new Date().toISOString();
}

export function parseNewsRss(xml: string): ParsedRssArticle[] {
  const items = xml.split(/<item\b/i).slice(1);
  const articles: ParsedRssArticle[] = [];

  for (const chunk of items) {
    const block = `<item${chunk}`;
    const title = getTag(block, 'title');
    const link = getTag(block, 'link').split('#')[0]!;
    if (!title || !link) continue;

    const categories = getAllCategories(block);
    const description = htmlToText(getTag(block, 'description'));
    const contentEncoded = htmlToText(getTag(block, 'content:encoded'));
    const body = contentEncoded || description;
    const excerpt = description || body.slice(0, 320);

    articles.push({
      id: getTag(block, 'guid') || link,
      slug: slugFromArticleUrl(link),
      title,
      excerpt,
      body: body || excerpt,
      category: mapRssCategory(categories, link),
      sentiment: inferSentiment(title),
      publishedAt: parsePubDate(getTag(block, 'pubDate')),
      sourceUrl: link,
      imageUrl: getMediaUrl(block),
      author: getTag(block, 'dc:creator') || undefined,
      live: /live|онлайн|в эфире/i.test(title),
    });
  }

  return articles.sort(
    (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)
  );
}

/** @deprecated */
export const parseCoindeskRss = parseNewsRss;
export const slugFromCoindeskUrl = slugFromArticleUrl;
export const mapCoindeskCategory = mapRssCategory;
