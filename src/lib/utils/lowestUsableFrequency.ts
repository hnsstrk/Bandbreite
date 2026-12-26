/**
 * Niedrigste nutzbare Frequenz (LUF) einer Raumwellenstrecke.
 *
 * Quellen:
 * - ITU-R P.533-14, 5.3.2, Gl. (33) bis (36): LUF aus der Dämpfung in der
 *   D-Schicht, Nacht-LUF aus der Streckenlänge
 * - ITU-R P.371-9, Gl. (4): Sonnenfluss F10,7 und Sonnenfleckenzahl R12
 *
 * Annahme: P.533 rechnet so für Strecken über 7000 km und für den Standort
 * jedes Durchstoßpunkts. Hier gilt die Gleichung auch für kürzere Strecken, mit
 * einem gemeinsamen Sonnenstand. Der verzögerte Abfall nach Sonnenuntergang und
 * die Winteranomalie (Faktor A_w) sind nicht enthalten. Sendeleistung,
 * Antennen und Störpegel verschieben die wirkliche LUF.
 */

import { EARTH_RADIUS_MEAN } from '$lib/data/constants';
import { clamp, safeDivide } from './handlers';

const EARTH_RADIUS_KM = EARTH_RADIUS_MEAN / 1000;

/** Größte Sprunglänge für die LUF in km (P.533-14, 5.3.2) */
const MAX_HOP_KM = 3000;
/** Feste Reflexionshöhe in km (P.533-14, 5.3.2) */
const REFLECTION_HEIGHT_KM = 300;
/** Höhe der Durchstoßpunkte durch die D-Schicht in km (P.533-14, 5.3.2) */
const PENETRATION_HEIGHT_KM = 90;
/** Zahlenwerte der Gl. (33) */
const LUF_FACTOR = 5.3;
const SUNSPOT_FACTOR = 0.009;
const PATH_REFERENCE_KM = 9.5e6;
/** Bezugsstrecke der Nacht-LUF in km, Gl. (36) */
const NIGHT_REFERENCE_KM = 3000;

/** Koeffizienten der Gl. (4) aus P.371-9: Φ = 63,7 + 0,728·R + 8,9·10⁻⁴·R² */
const FLUX_COEFFICIENTS = { constant: 63.7, linear: 0.728, quadratic: 8.9e-4 } as const;

/**
 * Elektronen-Gyrofrequenz in MHz.
 * Annahme: 1,3 MHz für Mitteleuropa (rund 47 µT, f = e·B/(2π·m)).
 */
export const GYRO_FREQUENCY_MHZ = 1.3;

/**
 * Kosinus des Sonnenzenitwinkels zur Mittagszeit.
 * Annahme: 50° Breite zur Tagundnachtgleiche; aus P.533-14, Gl. (34) bleibt
 * dann cos χ = cos φ · cos η mit η = 0 am Mittag.
 */
export const NOON_COS_ZENITH = Math.cos((50 * Math.PI) / 180);

/** Sonnenfleckenzahl R12 aus dem Sonnenfluss F10,7 (P.371-9, Gl. 4, umgestellt). */
export function sunspotNumberFromFlux(solarFluxIndex: number): number {
  const { constant, linear, quadratic } = FLUX_COEFFICIENTS;
  const discriminant = linear * linear - 4 * quadratic * (constant - solarFluxIndex);
  return Math.max(0, (-linear + Math.sqrt(Math.max(0, discriminant))) / (2 * quadratic));
}

/** Kosinus des Einfallswinkels in 90 km Höhe und Länge des Schrägwegs. */
function hopGeometry(distanceKm: number, hops: number): { cosI90: number; slantKm: number } {
  const R = EARTH_RADIUS_KM;
  const top = R + REFLECTION_HEIGHT_KM;
  const halfAngle = distanceKm / hops / (2 * R);
  const legKm = Math.sqrt(R * R + top * top - 2 * R * top * Math.cos(halfAngle));
  // Abstand der Strahlgeraden vom Erdmittelpunkt; er bestimmt den Einfallswinkel in jeder Höhe
  const perigeeKm = safeDivide(R * top * Math.sin(halfAngle), legKm, 0);
  const sinI90 = clamp(perigeeKm / (R + PENETRATION_HEIGHT_KM), 0, 1);
  return { cosI90: Math.sqrt(1 - sinI90 * sinI90), slantKm: 2 * hops * legKm };
}

export interface LufInput {
  /** Streckenlänge in km */
  distanceKm: number;
  /** Kosinus des Sonnenzenitwinkels; ≤ 0 bei Nacht */
  cosZenith: number;
  /** Zwölfmonatsmittel der Sonnenfleckenzahl */
  sunspotNumber: number;
}

/**
 * LUF in MHz nach P.533-14, Gl. (33) und (36); es gilt der größere Wert.
 */
export function lowestUsableFrequencyMHz({
  distanceKm,
  cosZenith,
  sunspotNumber
}: LufInput): number {
  if (!(distanceKm > 0)) return 0;
  const nightMHz = Math.sqrt(distanceKm / NIGHT_REFERENCE_KM);
  if (cosZenith <= 0) return nightMHz;

  const hops = Math.ceil(distanceKm / MAX_HOP_KM);
  const { cosI90, slantKm } = hopGeometry(distanceKm, hops);
  const absorption = (1 + SUNSPOT_FACTOR * sunspotNumber) * 2 * hops * Math.sqrt(cosZenith);
  const spreading = cosI90 * Math.log(PATH_REFERENCE_KM / slantKm);
  const dayMHz = LUF_FACTOR * Math.sqrt(safeDivide(absorption, spreading, 0)) - GYRO_FREQUENCY_MHZ;
  return Math.max(dayMHz, nightMHz);
}
