"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractFirstImgUrl = extractFirstImgUrl;
exports.getImageFromRssItemBlock = getImageFromRssItemBlock;
exports.fetchGamingFeaturedImageMap = fetchGamingFeaturedImageMap;
exports.applyFeaturedImages = applyFeaturedImages;
const WP_POSTS_URL = 'https://cryptogames.gg/wp-json/wp/v2/posts';
const FETCH_TIMEOUT_MS = 20000;
const WP_POSTS_PER_PAGE = 10;
const WP_MAX_PAGES = 4;
function extractFirstImgUrl(html) {
    if (!html)
        return undefined;
    const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
    return match?.[1];
}
function getImageFromRssItemBlock(block, getTag) {
    const fromMedia = block.match(/<media:content[^>]+url=["']([^"']+)["']/i)?.[1] ||
        block.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i)?.[1];
    if (fromMedia)
        return fromMedia;
    const fromEnclosure = block.match(/<enclosure[^>]+url=["']([^"']+\.(?:jpg|jpeg|png|webp|gif))["']/i)?.[1];
    if (fromEnclosure)
        return fromEnclosure;
    const content = getTag(block, 'content:encoded') || getTag(block, 'description');
    return extractFirstImgUrl(content);
}
async function fetchGamingFeaturedImageMap(perPage = WP_POSTS_PER_PAGE) {
    const map = new Map();
    for (let page = 1; page <= WP_MAX_PAGES; page += 1) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
        try {
            const res = await fetch(`${WP_POSTS_URL}?per_page=${perPage}&page=${page}&_embed`, {
                signal: controller.signal,
                headers: {
                    Accept: 'application/json',
                    'User-Agent': 'MCM-NftsNewsSync/1.0 (+https://studio-504420323-4ac72.web.app)',
                },
            });
            if (!res.ok)
                break;
            const posts = (await res.json());
            if (posts.length === 0)
                break;
            for (const post of posts) {
                const url = post._embedded?.['wp:featuredmedia']?.[0]?.source_url;
                if (post.slug && url)
                    map.set(post.slug, url);
            }
        }
        catch {
            break;
        }
        finally {
            clearTimeout(timer);
        }
    }
    return map;
}
function applyFeaturedImages(articles, imageMap) {
    return articles.map((article) => ({
        ...article,
        imageUrl: article.imageUrl || imageMap.get(article.slug),
    }));
}
//# sourceMappingURL=gamingFeedImages.js.map