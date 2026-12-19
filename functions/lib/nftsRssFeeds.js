"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NFTS_FEED_MAX_ARTICLES = exports.NFTS_RSS_SOURCES = void 0;
exports.mergeNftsRssArticles = mergeNftsRssArticles;
exports.fetchAllNftsRssArticles = fetchAllNftsRssArticles;
const v2_1 = require("firebase-functions/v2");
const gamingFeedImages_1 = require("./gamingFeedImages");
exports.NFTS_RSS_SOURCES = [
    {
        key: 'cryptogames',
        url: 'https://cryptogames.gg/category/crypto-games/news/feed/',
        slugPrefix: '',
    },
    {
        key: 'blockchaingamer',
        url: 'https://blockchaingamer.biz/feed/',
        slugPrefix: 'bg-',
    },
    {
        key: 'nftplazas',
        url: 'https://nftplazas.com/feed/',
        slugPrefix: 'nft-',
    },
    {
        key: 'decrypt',
        url: 'https://decrypt.co/feed',
        slugPrefix: 'dc-',
        topicFilter: /\b(game|gaming|gamefi|nft|play[- ]?to[- ]?earn|p2e|metaverse|web3|collectible|esport|virtual world|roblox|fortnite|xbox|playstation|nintendo|steam|epic games)\b/i,
    },
];
exports.NFTS_FEED_MAX_ARTICLES = 48;
const FETCH_TIMEOUT_MS = 20000;
function decodeEntities(text) {
    return text
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&apos;/g, "'");
}
function stripCdata(raw) {
    const trimmed = raw.trim();
    const match = trimmed.match(/^<!\[CDATA\[([\s\S]*)\]\]>$/);
    return decodeEntities(match ? match[1].trim() : trimmed);
}
function getTag(block, tag) {
    const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i');
    const m = block.match(re);
    return m ? stripCdata(m[1]) : '';
}
function slugFromUrl(url, prefix) {
    try {
        const path = new URL(url).pathname.replace(/\/$/, '');
        const base = path.split('/').filter(Boolean).pop() ?? 'article';
        return prefix ? `${prefix}${base}` : base;
    }
    catch {
        return prefix ? `${prefix}article` : 'article';
    }
}
function htmlToText(html) {
    return html
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>/gi, '\n\n')
        .replace(/<[^>]+>/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}
function inferSentiment(title) {
    const t = title.toLowerCase();
    if (/\b(launch|launches|surge|record|partnership|raise|wins)\b/.test(t)) {
        return 'positive';
    }
    if (/\b(shutdown|hack|scam|ban|collapse|loses|ends development)\b/.test(t)) {
        return 'negative';
    }
    return 'neutral';
}
function parseRssXml(xml, source) {
    const items = xml.split(/<item\b/i).slice(1);
    const articles = [];
    for (const chunk of items) {
        const block = `<item${chunk}`;
        const title = getTag(block, 'title');
        const link = getTag(block, 'link').split('#')[0];
        if (!title || !link)
            continue;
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
            body: body || excerpt,
            category: 'gaming',
            sentiment: inferSentiment(title),
            publishedAt: new Date(Date.parse(getTag(block, 'pubDate')) || Date.now()).toISOString(),
            sourceUrl: link,
            imageUrl: (0, gamingFeedImages_1.getImageFromRssItemBlock)(block, getTag),
            author: getTag(block, 'dc:creator') || undefined,
            sourceKey: source.key,
        });
    }
    return articles;
}
async function fetchRssXml(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
        const res = await fetch(url, {
            signal: controller.signal,
            headers: {
                'User-Agent': 'MCM-NftsNewsSync/1.0 (+https://polkan-news.web.app)',
                Accept: 'application/rss+xml, application/xml, text/xml',
            },
        });
        if (!res.ok)
            throw new Error(`RSS HTTP ${res.status}`);
        return await res.text();
    }
    finally {
        clearTimeout(timer);
    }
}
function mergeNftsRssArticles(articles) {
    const seen = new Set();
    const unique = [];
    for (const article of articles.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))) {
        const key = article.sourceUrl.replace(/\/$/, '').toLowerCase();
        if (seen.has(key))
            continue;
        seen.add(key);
        unique.push(article);
    }
    return unique.slice(0, exports.NFTS_FEED_MAX_ARTICLES);
}
async function fetchAllNftsRssArticles() {
    const batches = await Promise.allSettled(exports.NFTS_RSS_SOURCES.map(async (source) => {
        const xml = await fetchRssXml(source.url);
        const parsed = parseRssXml(xml, source);
        v2_1.logger.info('nftsRssSource', { key: source.key, count: parsed.length });
        return parsed;
    }));
    const merged = [];
    for (const batch of batches) {
        if (batch.status === 'fulfilled') {
            merged.push(...batch.value);
        }
        else {
            const msg = batch.reason instanceof Error ? batch.reason.message : String(batch.reason);
            v2_1.logger.warn('nftsRssSource failed', { msg });
        }
    }
    return mergeNftsRssArticles(merged);
}
//# sourceMappingURL=nftsRssFeeds.js.map