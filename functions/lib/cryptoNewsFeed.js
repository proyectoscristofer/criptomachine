"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCryptoNews = exports.syncCryptoNewsFeed = exports.NEWS_FEED_STALE_MS = void 0;
exports.syncPolkanNewsFeed = syncPolkanNewsFeed;
const v2_1 = require("firebase-functions/v2");
const https_1 = require("firebase-functions/v2/https");
const scheduler_1 = require("firebase-functions/v2/scheduler");
const firebaseAdmin_1 = require("./firebaseAdmin");
const newsImageCache_1 = require("./newsImageCache");
const gamingFeedImages_1 = require("./gamingFeedImages");
const BITS_MEDIA_RSS_URL = 'https://www.bits.media/rss2/';
const FEED_DOC = 'system/newsFeed';
/** Feed RSS + imágenes en Storage — actualización cada 6 horas. */
exports.NEWS_FEED_STALE_MS = 6 * 60 * 60 * 1000;
const STALE_MS = exports.NEWS_FEED_STALE_MS;
const FETCH_TIMEOUT_MS = 20000;
const DEFAULT_TICKERS = [
    { symbol: 'BTC/RUB', price: 5143802, change: 1.8 },
    { symbol: 'BTC', price: 66863, change: 1.8 },
    { symbol: 'ETH', price: 2485, change: 1.2 },
];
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
function getAllCategories(block) {
    const re = /<category[^>]*>([\s\S]*?)<\/category>/gi;
    const out = [];
    let m;
    while ((m = re.exec(block)) !== null) {
        out.push(stripCdata(m[1]));
    }
    return out;
}
function getMediaUrl(block) {
    const url = (0, gamingFeedImages_1.getImageFromRssItemBlock)(block, getTag);
    return url?.replace(/&amp;/g, '&');
}
function slugFromUrl(url) {
    try {
        const path = new URL(url).pathname.replace(/\/$/, '');
        return path.split('/').filter(Boolean).pop() ?? 'article';
    }
    catch {
        return 'article';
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
function mapCategory(categories, link) {
    const blob = `${categories.join(' ')} ${link}`.toLowerCase();
    if (blob.includes('мнен') || blob.includes('opinion'))
        return 'opinion';
    if (blob.includes('регулир') || blob.includes('закон') || blob.includes('policy')) {
        return 'policy';
    }
    if (blob.includes('финанс') || blob.includes('finance') || blob.includes('инвест')) {
        return 'finance';
    }
    if (blob.includes('техн') ||
        blob.includes('блокчейн') ||
        blob.includes('blockchain') ||
        blob.includes('майнинг') ||
        blob.includes('tech')) {
        return 'tech';
    }
    if (blob.includes('press') || blob.includes('релиз'))
        return 'press';
    return 'markets';
}
function inferSentiment(title) {
    const t = title.toLowerCase();
    if (/\b(рост|выше|рекорд|вырос|rally|surge|climb|high)\b/.test(t) &&
        !/\b(упал|обвал|crash|fall|drop|hack)\b/.test(t)) {
        return 'positive';
    }
    if (/\b(упал|обвал|падени|crash|fall|drop|hack|мошенн)\b/.test(t)) {
        return 'negative';
    }
    return 'neutral';
}
function parseRss(xml) {
    const items = xml.split(/<item\b/i).slice(1);
    const articles = [];
    for (const chunk of items) {
        const block = `<item${chunk}`;
        const title = getTag(block, 'title');
        const link = getTag(block, 'link');
        if (!title || !link)
            continue;
        const categories = getAllCategories(block);
        const description = htmlToText(getTag(block, 'description'));
        const contentEncoded = htmlToText(getTag(block, 'content:encoded'));
        const body = contentEncoded || description;
        const excerpt = description || body.slice(0, 320);
        articles.push({
            id: getTag(block, 'guid') || link,
            slug: slugFromUrl(link),
            title,
            excerpt,
            body: body || excerpt,
            category: mapCategory(categories, link),
            sentiment: inferSentiment(title),
            publishedAt: new Date(Date.parse(getTag(block, 'pubDate')) || Date.now()).toISOString(),
            sourceUrl: link,
            imageUrl: getMediaUrl(block)?.replace(/&amp;/g, '&'),
            author: getTag(block, 'dc:creator') || undefined,
            live: /live|онлайн|в эфире/i.test(title),
        });
    }
    return articles.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}
async function fetchRssXml() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
        const res = await fetch(BITS_MEDIA_RSS_URL, {
            signal: controller.signal,
            headers: {
                'User-Agent': 'PolkanNews-Sync/1.0 (+https://studio-504420323-4ac72.web.app)',
                Accept: 'application/rss+xml, application/xml, text/xml',
            },
        });
        if (!res.ok) {
            throw new Error(`Bits.media RSS HTTP ${res.status}`);
        }
        return await res.text();
    }
    finally {
        clearTimeout(timer);
    }
}
async function syncPolkanNewsFeed() {
    const xml = await fetchRssXml();
    const parsed = parseRss(xml).slice(0, 40);
    const articles = await (0, newsImageCache_1.cacheArticleImages)(parsed);
    await (0, newsImageCache_1.cacheEditorialImages)().catch((err) => {
        const msg = err instanceof Error ? err.message : String(err);
        v2_1.logger.warn('cacheEditorialImages failed', { msg });
    });
    const feed = {
        updatedAt: new Date().toISOString(),
        source: 'bitsmedia',
        sourceUrl: BITS_MEDIA_RSS_URL,
        articles,
        tickers: DEFAULT_TICKERS,
    };
    await firebaseAdmin_1.db.doc(FEED_DOC).set(feed, { merge: false });
    v2_1.logger.info('syncPolkanNewsFeed', { count: articles.length });
    return feed;
}
async function readCachedFeed() {
    const snap = await firebaseAdmin_1.db.doc(FEED_DOC).get();
    if (!snap.exists)
        return null;
    return snap.data();
}
async function getFeedFresh(force = false) {
    const cached = await readCachedFeed();
    const stale = !cached ||
        Date.now() - Date.parse(cached.updatedAt) > STALE_MS ||
        cached.articles.length === 0;
    if (!force && cached && !stale) {
        return cached;
    }
    try {
        return await syncPolkanNewsFeed();
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        v2_1.logger.error('syncPolkanNewsFeed failed', { msg });
        if (cached)
            return cached;
        throw err;
    }
}
function setCors(res) {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type');
    res.set('Cache-Control', 'public, max-age=300');
}
/** Синхронизация RSS Bits.media для Polkan News (cada 6 h + WebP en Storage). */
exports.syncCryptoNewsFeed = (0, scheduler_1.onSchedule)({
    schedule: 'every 6 hours',
    region: 'us-central1',
    timeoutSeconds: 300,
    memory: '1GiB',
}, async () => {
    try {
        await syncPolkanNewsFeed();
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        v2_1.logger.error('syncCryptoNewsFeed cron failed', { msg });
    }
});
/** Публичный feed Polkan News. */
exports.getCryptoNews = (0, https_1.onRequest)({
    cors: true,
    invoker: 'public',
    region: 'us-central1',
    timeoutSeconds: 120,
    memory: '512MiB',
}, async (req, res) => {
    setCors(res);
    if (req.method === 'OPTIONS') {
        res.status(204).send('');
        return;
    }
    if (req.method !== 'GET') {
        res.status(405).json({ success: false, message: 'GET only' });
        return;
    }
    const refresh = String(req.query.refresh ?? '') === '1';
    try {
        const feed = await getFeedFresh(refresh);
        res.status(200).json({ success: true, data: feed });
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        res.status(503).json({ success: false, message: msg });
    }
});
//# sourceMappingURL=cryptoNewsFeed.js.map