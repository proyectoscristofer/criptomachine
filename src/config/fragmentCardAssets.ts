import type { MachineLine } from './machineLines';

import type { FragmentId } from './fragments';

import { parseFragmentId } from './fragments';

import {

  INDUSTRIAL_FRAGMENT_BASIC_LINE,

  isIndustrialMachineLine,

} from './industrialAssets';



/** Arte de fragmento por serie basic — origen: `META CRYPTO MACHINE/fragmentos/` */

const BASIC_FRAGMENT_IMAGES: Record<

  'spark' | 'andromeda' | 'nebula' | 'titangrid' | 'voidrunner' | 'genesisprime',

  string

> = {

  spark: '/fragments/spark.png',

  andromeda: '/fragments/andromeda.png',

  nebula: '/fragments/nebula.png',

  titangrid: '/fragments/titangrid.png',

  voidrunner: '/fragments/voidrunner.png',

  genesisprime: '/fragments/genesisprime.png',

};



export const FRAGMENT_CARD_IMAGES: Record<MachineLine, string> = {

  spark: BASIC_FRAGMENT_IMAGES.spark,

  andromeda: BASIC_FRAGMENT_IMAGES.andromeda,

  nebula: BASIC_FRAGMENT_IMAGES.nebula,

  titangrid: BASIC_FRAGMENT_IMAGES.titangrid,

  voidrunner: BASIC_FRAGMENT_IMAGES.voidrunner,

  genesisprime: BASIC_FRAGMENT_IMAGES.genesisprime,

  ironfoundry: BASIC_FRAGMENT_IMAGES.spark,

  coredrill: BASIC_FRAGMENT_IMAGES.andromeda,

  fluxreactor: BASIC_FRAGMENT_IMAGES.nebula,

  steelforge: BASIC_FRAGMENT_IMAGES.titangrid,

  gridmaster: BASIC_FRAGMENT_IMAGES.voidrunner,

  megahash: BASIC_FRAGMENT_IMAGES.genesisprime,

};



export function getFragmentCardImage(line: MachineLine): string {

  if (isIndustrialMachineLine(line)) {

    const basicLine = INDUSTRIAL_FRAGMENT_BASIC_LINE[line];

    return BASIC_FRAGMENT_IMAGES[basicLine as keyof typeof BASIC_FRAGMENT_IMAGES];

  }

  return BASIC_FRAGMENT_IMAGES[line as keyof typeof BASIC_FRAGMENT_IMAGES];

}



export function getFragmentCardImageById(fragmentId: FragmentId | string): string {

  const parsed = parseFragmentId(fragmentId);

  return parsed ? getFragmentCardImage(parsed.line) : BASIC_FRAGMENT_IMAGES.andromeda;

}


