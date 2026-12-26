/**
 * Reglergrenzen und Kennzahlen der Raumwelle.
 *
 * Die Richtwerte stehen in `data/constants.ts` (`IONOSPHERE_PARAMETERS`), die Ausbreitungsformeln in `data/propagation.ts`.
 */

import { IONOSPHERE_PARAMETERS } from '$lib/data/constants';
import { estimateMUF } from '$lib/data/propagation';
import { f2CriticalFrequencyMHz } from '$lib/utils/criticalFrequencyF2';
import {
  lowestUsableFrequencyMHz,
  NOON_COS_ZENITH,
  sunspotNumberFromFlux
} from '$lib/utils/lowestUsableFrequency';

/** Reglergrenzen. */
export const FREQUENCY_MIN_MHZ = 1;
export const FREQUENCY_MAX_MHZ = 30;
export const SOLAR_FLUX_MIN = 65;
export const SOLAR_FLUX_MAX = 300;

/** Reflexionshöhen der Schichten in Kilometern. */
export const E_LAYER_HEIGHT_KM = 110;
export const F1_LAYER_HEIGHT_KM = 200;

/**
 * Kritische Frequenzen der unteren Schichten am Mittag in MHz. Bis zu dieser
 * Frequenz wirft die Schicht auch steile Strahlen zurück; nachts fehlen beide.
 * Annahme: Richtwerte mittlerer Breiten, dieselben Dichten wie im Tagesgang
 * (`LAYER_DENSITY` in `IonosphereDayNightModel.ts`): 9·√(1,1·10¹¹) und
 * 9·√(2,5·10¹¹).
 */
export const NOON_FOE_MHZ = 3;
export const NOON_FOF1_MHZ = 4.5;

/** Ortszeiten, für die „Tag" und „Nacht" stehen. */
const NOON_HOUR = 12;
const MIDNIGHT_HOUR = 0;

/** Kritische Frequenz foF2 am Mittag oder um Mitternacht, nach ITU-R P.1239. */
export function criticalFrequency(solarFluxIndex: number, isNight: boolean): number {
  return f2CriticalFrequencyMHz(solarFluxIndex, isNight ? MIDNIGHT_HOUR : NOON_HOUR);
}

/** MUF für die Referenzdistanz nach dem Sekantengesetz. */
export function maximumUsableFrequency(foF2MHz: number): number {
  return estimateMUF(foF2MHz, IONOSPHERE_PARAMETERS.mufReferenceDistanceKm);
}

/**
 * LUF für dieselbe Referenzdistanz wie die MUF, nach ITU-R P.533 aus
 * Sonnenaktivität und Sonnenstand (Mittag oder Nacht).
 */
export function lowestUsableFrequency(solarFluxIndex: number, isNight: boolean): number {
  return lowestUsableFrequencyMHz({
    distanceKm: IONOSPHERE_PARAMETERS.mufReferenceDistanceKm,
    cosZenith: isNight ? 0 : NOON_COS_ZENITH,
    sunspotNumber: sunspotNumberFromFlux(solarFluxIndex)
  });
}
