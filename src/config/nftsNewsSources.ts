export interface NftsRssSourceConfig {
  key: string;
  url: string;
  slugPrefix: string;
  topicFilter?: RegExp;
}

/** Fuentes RSS agregadas para NFTS (GameFi, P2E, coleccionables). */
export const NFTS_RSS_SOURCES: NftsRssSourceConfig[] = [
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
    topicFilter:
      /\b(game|gaming|gamefi|nft|play[- ]?to[- ]?earn|p2e|metaverse|web3|collectible|esport|virtual world|roblox|fortnite|xbox|playstation|nintendo|steam|epic games)\b/i,
  },
];

export const NFTS_FEED_MAX_ARTICLES = 48;

export const NFTS_PRIMARY_RSS_URL = NFTS_RSS_SOURCES[0]!.url;
