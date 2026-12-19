import { prefetchNftsNewsFeed } from '../services/nftsFeedService';

/** Precarga NFTS en segundo plano al abrir la app. */
export function startNftsFeedPrefetch(): void {
  void prefetchNftsNewsFeed();
}

void startNftsFeedPrefetch();
