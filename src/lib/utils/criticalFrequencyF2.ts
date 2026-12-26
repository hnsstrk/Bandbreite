/**
 * Kritische Frequenz foF2 der F2-Schicht aus Sonnenaktivität und Ortszeit.
 *
 * Gemeinsames Modell aller Darstellungen der Ionosphäre: Jahresmittel für
 * Süddeutschland (49,5° N, 10,5° O).
 *
 * Quellen:
 * - ITU-R P.1239 (Karten der Monatsmediane, CCIR-Koeffizienten) in der Fassung
 *   der Rechenprogramme zu P.533: Repository ITU-R-HF der Studiengruppe 3,
 *   Dateien `P533/Data/ionos01.bin` bis `ionos12.bin`, Gitterpunkt 49,5° N,
 *   10,5° O; Mittel der zwölf Monate, je Stunde für R12 = 0 und R12 = 100
 * - ebenda, `CalculateCPParameters.c`: lineare Interpolation über R12,
 *   begrenzt auf R12 = 160
 * - ITU-R P.371-9, Gl. (4): Sonnenfluss F10,7 und Sonnenfleckenzahl R12
 *
 * Einzelne Monate weichen ab: Bei R12 = 100 liegt der Mittagswert im Juni bei
 * 7,0 MHz, im November bei 10,7 MHz.
 */
import { sunspotNumberFromFlux } from './lowestUsableFrequency';

/**
 * Bezugswert der Sonnenaktivität für Darstellungen ohne eigenen Regler:
 * F10,7 = 100, das entspricht einer Sonnenfleckenzahl von rund 47.
 */
export const REFERENCE_SOLAR_FLUX = 100;

/** Obergrenze der Sonnenfleckenzahl in den Karten (P.533) */
const MAX_SUNSPOT_NUMBER = 160;
/** Ortszeit des ersten Tabellenwerts: 1 Uhr UTC bei 10,5° O (15° je Stunde) */
const FIRST_HOUR = 1 + 10.5 / 15;

/** foF2 in MHz je Stunde ab 1 Uhr UTC, Jahresmittel. */
const FOF2_LOW = [
  2.83, 2.74, 2.64, 2.66, 2.94, 3.54, 4.21, 4.72, 5.01, 5.17, 5.21, 5.12, 4.98, 4.87, 4.71, 4.47,
  4.28, 4.24, 4.22, 4.0, 3.61, 3.25, 3.03, 2.92
];
const FOF2_HIGH = [
  4.52, 4.32, 4.09, 4.01, 4.38, 5.32, 6.53, 7.59, 8.3, 8.68, 8.85, 8.84, 8.72, 8.53, 8.24, 7.82,
  7.32, 6.79, 6.25, 5.71, 5.27, 5.0, 4.84, 4.69
];

/** Tabellenwert zur Ortszeit, linear zwischen den Stunden und über Mitternacht hinweg. */
function atHour(table: number[], hourOfDay: number): number {
  const position = (((hourOfDay - FIRST_HOUR) % 24) + 24) % 24;
  const index = Math.floor(position) % 24;
  const next = table[(index + 1) % 24];
  return table[index] + (next - table[index]) * (position - Math.floor(position));
}

/**
 * Kritische Frequenz foF2 in MHz.
 *
 * @param solarFluxIndex Sonnenfluss F10,7
 * @param hourOfDay Ortszeit in Stunden, 0 bis 24
 */
export function f2CriticalFrequencyMHz(solarFluxIndex: number, hourOfDay: number): number {
  const sunspots = Math.min(sunspotNumberFromFlux(solarFluxIndex), MAX_SUNSPOT_NUMBER);
  const low = atHour(FOF2_LOW, hourOfDay);
  return low + ((atHour(FOF2_HIGH, hourOfDay) - low) * sunspots) / 100;
}
