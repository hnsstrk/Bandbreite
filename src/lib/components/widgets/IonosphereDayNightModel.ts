/**
 * Rechenmodell der Tag-Nacht-Ionosphäre (Widget `IonosphereDayNightWidget`).
 *
 * Die vier Schichten entstehen durch Ionisation der Hochatmosphäre und
 * verschwinden nach Sonnenuntergang unterschiedlich schnell wieder: Die
 * D-Schicht ist nachts weg, E schwächt sich stark ab, F1 verschmilzt mit F2,
 * und nur F2 bleibt — mit einem Viertel bis einem Drittel der Elektronendichte.
 *
 * Modell: Die F2-Schicht folgt den Karten der ITU
 * (`$lib/utils/criticalFrequencyF2.ts`) für F10,7 = 100. Für D, E und F1 folgt
 * die Beleuchtung einem einfachen Sonnenstand (Sonnenaufgang 6 Uhr, Höchststand
 * 12 Uhr, Untergang 18 Uhr), die Elektronendichte wird zwischen Nacht- und
 * Tageswert interpoliert. Das Höhenprofil läuft durch die Dichtemaxima der Schichten und
 * verbindet sie auf der logarithmischen Skala — **schematisch**.
 *
 * Kritische Frequenz und MUF kommen aus `$lib/data/propagation.ts`
 * (`calculateCriticalFrequency`, `estimateMUF`), die Schichthöhen aus
 * `$lib/data/constants.ts` (`IONOSPHERIC_LAYERS`).
 *
 * Quellen der Dichtewerte (Richtwerte mittlerer Breiten, mittlere
 * Sonnenaktivität):
 * - Davies, K.: *Ionospheric Radio*, Kap. 3 — Tages- und Nachtwerte von
 *   N_max je Schicht
 * - ITU-R P.1239 — foF2 im Tagesgang
 * - Air Force Geophysics Laboratory: *Handbook of Geophysics and the Space
 *   Environment* (1985), Kap. 9, Bild 9-1 und Tabelle 9-1 — D-Schicht am Tag
 *   10⁹ bis 10¹⁰ e⁻/m³ bei 70 bis 80 km, nachts keine F1-Schicht
 * Annahme: Der Tagesgang von D, E und F1 wird sinusförmig genähert; reale
 * Profile hängen von Jahreszeit, Breite und Sonnenaktivität ab.
 */

import { IONOSPHERIC_LAYERS } from '$lib/data/constants';
import {
  calculateCriticalFrequency,
  calculatePlasmaFrequency,
  estimateMUF
} from '$lib/data/propagation';
import { f2CriticalFrequencyMHz, REFERENCE_SOLAR_FLUX } from '$lib/utils/criticalFrequencyF2';
import { clamp, safeDivide, safeLog } from '$lib/utils/handlers';

/** Grenzen und Vorgabewerte des Widgets. */
export const DAY_NIGHT_LIMITS = {
  hourOfDay: { min: 0, max: 24, default: 12 },
  distanceKm: { min: 0, max: 3000, default: 2000 }
} as const;

/** Sonnenaufgang und -untergang des vereinfachten Tagesgangs (Ortszeit). */
export const SUNRISE_HOUR = 6;
export const SUNSET_HOUR = 18;
const NOON_HOUR = 12;

/** Maximale Elektronendichte der Schichten D, E und F1 in e⁻/m³ (Richtwerte, siehe Modulkopf). */
export const LAYER_DENSITY: Record<string, { day: number; night: number }> = {
  'd-layer': { day: 1e9, night: 1e7 },
  'e-layer': { day: 1.1e11, night: 5e9 },
  'f1-layer': { day: 2.5e11, night: 1e9 }
};

/**
 * Beleuchtung 0 … 1 aus der Ortszeit: null vor Sonnenaufgang und nach
 * Sonnenuntergang, sinusförmig dazwischen mit dem Höchstwert um 12 Uhr.
 */
export function illumination(hourOfDay: number): number {
  const hour = ((hourOfDay % 24) + 24) % 24;
  if (hour <= SUNRISE_HOUR || hour >= SUNSET_HOUR) return 0;
  return Math.sin((Math.PI * (hour - SUNRISE_HOUR)) / (SUNSET_HOUR - SUNRISE_HOUR));
}

/** Ist es zu dieser Stunde Tag? */
export function isDaylight(hourOfDay: number): boolean {
  return illumination(hourOfDay) > 0;
}

const F2_ID = 'f2-layer';

/** Dichte der F2-Schicht: foF2 = 9·√N_max nach N_max aufgelöst. */
function f2Density(hourOfDay: number): number {
  const criticalHz = f2CriticalFrequencyMHz(REFERENCE_SOLAR_FLUX, hourOfDay) * 1e6;
  return (criticalHz / calculatePlasmaFrequency(1)) ** 2;
}

/** Elektronendichte einer Schicht zur gegebenen Stunde in e⁻/m³. */
export function layerDensity(layerId: string, hourOfDay: number): number {
  if (layerId === F2_ID) return f2Density(hourOfDay);
  const range = LAYER_DENSITY[layerId];
  if (!range) return 0;
  const t = clamp(illumination(hourOfDay), 0, 1);
  return range.night + (range.day - range.night) * t;
}

/** Kritische Frequenz einer Schicht in MHz: f_c = 9·√N_max (in Hz). */
export function layerCriticalFrequencyMHz(layerId: string, hourOfDay: number): number {
  return calculateCriticalFrequency(layerDensity(layerId, hourOfDay));
}

/** Zustand einer Schicht zur gegebenen Stunde. */
export interface LayerState {
  id: string;
  nameDE: string;
  altitudeMinKm: number;
  altitudeMaxKm: number;
  peakKm: number;
  densityPerM3: number;
  criticalFrequencyMHz: number;
  /** Dichte bezogen auf den Mittagswert der Schicht, 0 … 1 */
  relative: number;
}

/** Zustand aller vier Schichten zur gegebenen Stunde. */
export function layerStates(hourOfDay: number): LayerState[] {
  return IONOSPHERIC_LAYERS.map((layer) => {
    const densityPerM3 = layerDensity(layer.id, hourOfDay);
    const peak = layerDensity(layer.id, NOON_HOUR);
    return {
      id: layer.id,
      nameDE: layer.nameDE,
      altitudeMinKm: layer.altitudeMinKm,
      altitudeMaxKm: layer.altitudeMaxKm,
      peakKm: layer.typicalPeakKm,
      densityPerM3,
      criticalFrequencyMHz: calculateCriticalFrequency(densityPerM3),
      relative: clamp(safeDivide(densityPerM3, peak, 0), 0, 1)
    };
  });
}

/**
 * Zehnerlogarithmischer Abfall unter dem Maximum der D-Schicht in km je Dekade
 * und Skalenhöhe über dem F2-Maximum in km.
 * Annahme: Form nach Bild 9-1 des Handbuchs, Zahlen gerundet.
 */
const LOWER_DECADE_KM = 6;
const TOPSIDE_SCALE_KM = 60;

/** Weicher Übergang 0 … 1 mit waagerechter Tangente an beiden Enden. */
function smoothStep(t: number): number {
  return t * t * (3 - 2 * t);
}

/** Stützpunkte des Höhenprofils: Schichtmaxima als (Höhe, lg Dichte). */
function profileAnchors(hourOfDay: number): { km: number; log: number }[] {
  const anchors = layerStates(hourOfDay).map((layer) => ({
    km: layer.peakKm,
    log: safeLog(layer.densityPerM3, 10, 0)
  }));
  const [, e, f1, f2] = anchors;
  // Nachts gibt es keine F1-Schicht: Ihr Stützpunkt rückt auf die Verbindung E–F2
  const merged = e.log + (f2.log - e.log) * safeDivide(f1.km - e.km, f2.km - e.km, 0);
  f1.log = merged + (f1.log - merged) * illumination(hourOfDay);
  return anchors;
}

/** Elektronendichte in einer Höhe, interpoliert zwischen den Schichtmaxima. */
function densityAt(altitudeKm: number, anchors: { km: number; log: number }[]): number {
  const first = anchors[0];
  const last = anchors[anchors.length - 1];
  if (altitudeKm <= first.km) {
    return Math.pow(10, first.log - (first.km - altitudeKm) / LOWER_DECADE_KM);
  }
  if (altitudeKm >= last.km) {
    // Chapman-Form über dem Maximum: fällt flacher ab als darunter
    const z = (altitudeKm - last.km) / TOPSIDE_SCALE_KM;
    return Math.pow(10, last.log) * Math.exp(0.5 * (1 - z - Math.exp(-z)));
  }
  const upper = anchors.findIndex((anchor) => anchor.km >= altitudeKm);
  const from = anchors[upper - 1];
  const to = anchors[upper];
  const t = smoothStep(safeDivide(altitudeKm - from.km, to.km - from.km, 0));
  return Math.pow(10, from.log + (to.log - from.log) * t);
}

/**
 * Schematisches Höhenprofil der Elektronendichte. Es trifft in der Höhe jedes
 * Schichtmaximums genau dessen Dichte. Das Tal zwischen E- und F-Schicht in der
 * Nacht ist nicht enthalten.
 *
 * @param maxAltitudeKm oberer Rand des Profils
 * @param samples Zahl der Stützstellen
 */
export function densityProfile(
  hourOfDay: number,
  maxAltitudeKm: number = 450,
  samples: number = 120
): { altitudeKm: number; densityPerM3: number }[] {
  const anchors = profileAnchors(hourOfDay);
  const count = Math.max(2, Math.round(samples));
  return Array.from({ length: count }, (_, index) => {
    const altitudeKm = (index / (count - 1)) * maxAltitudeKm;
    return { altitudeKm, densityPerM3: densityAt(altitudeKm, anchors) };
  });
}

/** MUF der F2-Schicht für eine Sprungdistanz, in MHz. */
export function mufMHz(hourOfDay: number, distanceKm: number): number {
  return estimateMUF(layerCriticalFrequencyMHz('f2-layer', hourOfDay), distanceKm);
}

/**
 * Schematisches Maß der D-Schicht-Absorption, 0 … 1: proportional zur
 * Elektronendichte der D-Schicht. Am Tag schluckt sie die unteren
 * Kurzwellenbänder, nachts ist sie verschwunden.
 */
export function absorptionIndex(hourOfDay: number): number {
  const range = LAYER_DENSITY['d-layer'];
  return clamp(safeDivide(layerDensity('d-layer', hourOfDay), range.day, 0), 0, 1);
}
