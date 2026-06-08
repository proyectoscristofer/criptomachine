import type { MachineLine } from './machineLines';
import type { FragmentId } from './fragments';
import { parseFragmentId } from './fragments';

/**
 * Tarjetas de fragmento — origen: `META CRYPTO MACHINE/fragmentos/`
 * → `public/fragments/`
 */
export const FRAGMENT_CARD_IMAGES: Record<MachineLine, string> = {
  spark: '/fragments/spark.png',
  andromeda: '/fragments/andromeda.png',
  nebula: '/fragments/nebula.png',
  titangrid: '/fragments/titangrid.png',
  voidrunner: '/fragments/voidrunner.png',
  genesisprime: '/fragments/genesisprime.png',
};

export function getFragmentCardImage(line: MachineLine): string {
  return FRAGMENT_CARD_IMAGES[line];
}

export function getFragmentCardImageById(fragmentId: FragmentId | string): string {
  const parsed = parseFragmentId(fragmentId);
  return parsed ? FRAGMENT_CARD_IMAGES[parsed.line] : FRAGMENT_CARD_IMAGES.andromeda;
}
