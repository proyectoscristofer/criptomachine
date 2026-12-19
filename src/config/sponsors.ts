import bitriver from '../assets/sponsors/bitriver.webp';
import twoMiners from '../assets/sponsors/2miners.png';
import ultraMining from '../assets/sponsors/ultramining.png';

export type SponsorAccent = 'cyan' | 'magenta' | 'amber';

export interface SponsorSlide {
  id: string;
  name: string;
  roleKey: string;
  image: string;
  accent: SponsorAccent;
  /** Smaller reveal — complementary partner */
  minor?: boolean;
}

/** Operational partners shown on every app open (dramatic intro). */
export const SPONSOR_SLIDES: SponsorSlide[] = [
  {
    id: 'bitriver',
    name: 'BitRiver',
    roleKey: 'app.sponsors.bitriver',
    image: bitriver,
    accent: 'cyan',
  },
  {
    id: '2miners',
    name: '2Miners',
    roleKey: 'app.sponsors.twoMiners',
    image: twoMiners,
    accent: 'magenta',
  },
  {
    id: 'ultramining',
    name: 'UltraMining',
    roleKey: 'app.sponsors.ultraMining',
    image: ultraMining,
    accent: 'amber',
    minor: true,
  },
];

export const SPONSOR_IMAGE_URLS = SPONSOR_SLIDES.map((s) => s.image);
