const READ_SLUGS_KEY = 'mcm_bulletin_read_slugs';

function readSlugSet(): Set<string> {
  if (typeof localStorage === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(READ_SLUGS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === 'string'));
  } catch {
    return new Set();
  }
}

function writeSlugSet(slugs: Set<string>): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(READ_SLUGS_KEY, JSON.stringify([...slugs]));
}

export function isBulletinSlugRead(slug: string): boolean {
  return readSlugSet().has(slug);
}

export function markBulletinSlugRead(slug: string): void {
  const slugs = readSlugSet();
  if (slugs.has(slug)) return;
  slugs.add(slug);
  writeSlugSet(slugs);
}

export function markAllBulletinSlugsRead(allSlugs: string[]): void {
  const slugs = readSlugSet();
  let changed = false;
  for (const slug of allSlugs) {
    if (!slugs.has(slug)) {
      slugs.add(slug);
      changed = true;
    }
  }
  if (changed) writeSlugSet(slugs);
}

export function countUnreadBulletinSlugs(allSlugs: string[]): number {
  const read = readSlugSet();
  return allSlugs.filter((slug) => !read.has(slug)).length;
}
