"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getNftsNews = exports.syncNftsNewsFeedCron = void 0;
exports.syncNftsNewsFeed = syncNftsNewsFeed;
const v2_1 = require("firebase-functions/v2");
const https_1 = require("firebase-functions/v2/https");
const scheduler_1 = require("firebase-functions/v2/scheduler");
const firebaseAdmin_1 = require("./firebaseAdmin");
const gamingFeedImages_1 = require("./gamingFeedImages");
const nftsRssFeeds_1 = require("./nftsRssFeeds");
const FEED_DOC = 'system/nftsNewsFeed';
const STALE_MS = 20 * 60 * 1000;
async function syncNftsNewsFeed() {
    const [articles, imageMap] = await Promise.all([
        (0, nftsRssFeeds_1.fetchAllNftsRssArticles)(),
        (0, gamingFeedImages_1.fetchGamingFeaturedImageMap)().catch(() => new Map()),
    ]);
    const enriched = (0, gamingFeedImages_1.applyFeaturedImages)(articles, imageMap);
    const withImages = enriched.filter((a) => a.imageUrl).length;
    const feed = {
        updatedAt: new Date().toISOString(),
        source: 'mixed',
        sourceUrl: nftsRssFeeds_1.NFTS_RSS_SOURCES.map((s) => s.url).join(','),
        articles: enriched,
    };
    await firebaseAdmin_1.db.doc(FEED_DOC).set(feed, { merge: false });
    v2_1.logger.info('syncNftsNewsFeed', {
        count: enriched.length,
        imageMapSize: imageMap.size,
        withImages,
        sources: nftsRssFeeds_1.NFTS_RSS_SOURCES.length,
    });
    return feed;
}
async function readCachedFeed() {
    const snap = await firebaseAdmin_1.db.doc(FEED_DOC).get();
    if (!snap.exists)
        return null;
    return snap.data();
}
async function ensureArticleImages(feed) {
    if (!feed.articles.some((a) => !a.imageUrl))
        return feed;
    try {
        const imageMap = await (0, gamingFeedImages_1.fetchGamingFeaturedImageMap)();
        return { ...feed, articles: (0, gamingFeedImages_1.applyFeaturedImages)(feed.articles, imageMap) };
    }
    catch {
        return feed;
    }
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
        return await syncNftsNewsFeed();
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        v2_1.logger.error('syncNftsNewsFeed failed', { msg });
        if (cached)
            return cached;
        throw err;
    }
}
exports.syncNftsNewsFeedCron = (0, scheduler_1.onSchedule)({
    schedule: 'every 20 minutes',
    region: 'us-central1',
    timeoutSeconds: 120,
}, async () => {
    try {
        await syncNftsNewsFeed();
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        v2_1.logger.error('syncNftsNewsFeedCron failed', { msg });
    }
});
exports.getNftsNews = (0, https_1.onRequest)({
    cors: true,
    invoker: 'public',
    region: 'us-central1',
    timeoutSeconds: 120,
}, async (req, res) => {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.set('Cache-Control', 'public, max-age=300');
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
        let feed = await getFeedFresh(refresh);
        feed = await ensureArticleImages(feed);
        res.status(200).json({ success: true, data: feed });
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        res.status(503).json({ success: false, message: msg });
    }
});
//# sourceMappingURL=nftsNewsFeed.js.map