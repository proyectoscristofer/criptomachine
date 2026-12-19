const WP_POSTS_URL = 'https://cryptogames.gg/wp-json/wp/v2/posts';
const FETCH_TIMEOUT_MS = 20_000;
const WP_POSTS_PER_PAGE = 10;
const WP_MAX_PAGES = 4;

interface WpPostEmbed {
  slug: string;
  _embedded?: {
    'wp:featuredmedia'?: Array<{ source_url?: string }>;
  };
}

export function extractFirstImgUrl(html: string): string | undefined {
  if (!html) return undefined;
  const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  return match?.[1];
}

export function getImageFromRssItemBlock(
  block: string,
  getTag: (b: string, tag: string) => string
): string | undefined {
  const fromMedia =
    block.match(/<media:content[^>]+url=["']([^"']+)["']/i)?.[1] ||
    block.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i)?.[1];
  if (fromMedia) return fromMedia;

  const fromEnclosure = block.match(
    /<enclosure[^>]+url=["']([^"']+\.(?:jpg|jpeg|png|webp|gif))["']/i
  )?.[1];
  if (fromEnclosure) return fromEnclosure;

  const content = getTag(block, 'content:encoded') || getTag(block, 'description');
  return extractFirstImgUrl(content);
}

export async function fetchGamingFeaturedImageMap(perPage = WP_POSTS_PER_PAGE): Promise<Map<string, string>> {
  const map = new Map<string, string>();

  for (let page = 1; page <= WP_MAX_PAGES; page += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(
        `${WP_POSTS_URL}?per_page=${perPage}&page=${page}&_embed`,
        {
          signal: controller.signal,
          headers: {
            Accept: 'application/json',
            'User-Agent': 'MCM-NftsNewsSync/1.0 (+https://studio-504420323-4ac72.web.app)',
          },
        }
      );
      if (!res.ok) break;
      const posts = (await res.json()) as WpPostEmbed[];
      if (posts.length === 0) break;
      for (const post of posts) {
        const url = post._embedded?.['wp:featuredmedia']?.[0]?.source_url;
        if (post.slug && url) map.set(post.slug, url);
      }
    } catch {
      break;
    } finally {
      clearTimeout(timer);
    }
  }

  return map;
}

export function applyFeaturedImages<T extends { slug: string; imageUrl?: string }>(
  articles: T[],
  imageMap: Map<string, string>
): T[] {
  return articles.map((article) => ({
    ...article,
    imageUrl: article.imageUrl || imageMap.get(article.slug),
  }));
}
