/**
 * Rechenmodell des Widgets „Pulskompression".
 *
 * Ein langer Sendeimpuls der Dauer τ bekommt einen linearen Frequenzanstieg
 * (Chirp) über die Bandbreite B. Das angepasste Filter im Empfänger schiebt
 * ihn auf etwa 1/B zusammen; Gewinn und Auflösung folgen dem
 * Zeit-Bandbreite-Produkt.
 *
 * Der Filterausgang ist die Autokorrelation des Chirps. Sie dauert 2τ und lautet
 *
 *     a(t) = (1 − |t|/τ) · si(π·B·t·(1 − |t|/τ)),  |t| ≤ τ.
 *
 * Herleitung: Das Integral über s(t')·s*(t' − t) läuft über die Überlappung der
 * Länge τ − |t|, und die quadratischen Phasen lassen eine Schwingung der Frequenz
 * B·t/τ übrig. Der Test rechnet das Integral numerisch nach. Die Breite 1/B gilt
 * bei −4 dB; von Nullstelle zu Nullstelle sind es 2/B.
 *
 * Quellen der Kennwerte: C. Allen, Radar Pulse Compression, University of Kansas
 * 2006, Folie 19 (Kompressionsgewinn B·τ); A. W. Doerry, SAND2017-4042, S. 33
 * (erster Nebenzipfel der si-Funktion −13,26 dB); Skolnik, 3. Aufl., §6.5.
 */
import {
  calculateBandwidthRangeResolution,
  calculateCompressionGain,
  calculateRangeResolution
} from '$lib/utils/radar';
import { safeDivide, safeLog } from '$lib/utils/handlers';

/** Reglerbereiche (Werte eines Weitbereichsradars). */
export const PULSE_COMPRESSION_LIMITS = {
  bandwidthHz: { min: 0.1e6, max: 20e6, default: 1e6 },
  pulseWidthS: { min: 5e-6, max: 200e-6, default: 100e-6 }
} as const;

/**
 * Erster Nebenzipfel des ungewichteten Chirps in dB: Maximum der si-Funktion
 * (Doerry, SAND2017-4042, S. 33). Gilt für ein großes Zeit-Bandbreite-Produkt.
 */
export const FIRST_SIDELOBE_DB = -13.26;

/** Lage des ersten Nebenzipfels in Vielfachen von 1/B. */
export const FIRST_SIDELOBE_AT = 1.4303;

export interface PulseCompressionResult {
  /** Kompressionsgewinn G_c = B·τ (linear) */
  gain: number;
  /** Kompressionsgewinn in dB */
  gainDb: number;
  /** Dauer des komprimierten Impulses in s: 1/B, gemessen bei −4 dB, höchstens τ */
  compressedS: number;
  /** Entfernungsauflösung des ungenutzten Impulses ΔR = c·τ/2 in m */
  rawResolutionM: number;
  /** Entfernungsauflösung nach der Kompression in m: c/(2·B), höchstens c·τ/2 */
  compressedResolutionM: number;
  /** Anteil der komprimierten Dauer an der Sendedauer (0 … 1) */
  compressedFraction: number;
  /** false bei B·τ ≤ 1: Der Impuls ist dann schon so kurz, wie B es erlaubt */
  compresses: boolean;
}

export function computePulseCompression(
  bandwidthHz: number,
  pulseWidthS: number
): PulseCompressionResult {
  const gain = calculateCompressionGain(bandwidthHz, pulseWidthS);
  const compressedS = bandwidthHz > 0 ? Math.min(safeDivide(1, bandwidthHz, 0), pulseWidthS) : 0;
  const rawResolutionM = calculateRangeResolution(pulseWidthS);
  return {
    gain,
    gainDb: gain > 0 ? 10 * safeLog(gain, 10, 0) : 0,
    compressedS,
    rawResolutionM,
    compressedResolutionM: Math.min(calculateBandwidthRangeResolution(bandwidthHz), rawResolutionM),
    compressedFraction: Math.min(1, safeDivide(compressedS, pulseWidthS, 0)),
    compresses: gain > 1
  };
}

/**
 * Amplitude am Ausgang des angepassten Filters, normiert auf 1.
 * Mit u = t·B (Zeit in Vielfachen von 1/B) und p = |t|/τ = |u|/(B·τ) ist
 *   a(u) = (1 − p) · si(π·u·(1 − p)),  null für p ≥ 1.
 * Ohne Angabe von B·τ gilt der Grenzfall eines sehr langen Impulses: si(π·u).
 *
 * @param u Zeit in Vielfachen von 1/B
 * @param timeBandwidth Zeit-Bandbreite-Produkt B·τ
 */
export function matchedFilterAmplitude(u: number, timeBandwidth: number = Infinity): number {
  if (u === 0) return 1;
  const overlap = 1 - Math.abs(u) / timeBandwidth;
  if (!(overlap > 0)) return 0;
  const x = Math.PI * u * overlap;
  return overlap * safeDivide(Math.sin(x), x, 1);
}

/** Filterausgang in dB (auf das Maximum bezogen); unterhalb `floorDb` gekappt. */
export function matchedFilterDb(
  u: number,
  floorDb: number = -40,
  timeBandwidth: number = Infinity
): number {
  const amplitude = Math.abs(matchedFilterAmplitude(u, timeBandwidth));
  if (amplitude <= 0) return floorDb;
  return Math.max(floorDb, 20 * safeLog(amplitude, 10, floorDb));
}

/**
 * Momentanwert des Chirps für die schematische Zeichnung.
 * `u` läuft von 0 bis 1 über die Sendedauer; die Zahl der gezeichneten
 * Schwingungen wächst linear von `cyclesStart` auf `cyclesEnd`.
 * Die Phase ist das Integral der Momentanfrequenz:
 *   φ(u) = 2π·(c₀·u + (c₁ − c₀)/2 · u²)
 */
export function chirpSample(u: number, cyclesStart: number, cyclesEnd: number): number {
  const phase = 2 * Math.PI * (cyclesStart * u + ((cyclesEnd - cyclesStart) / 2) * u * u);
  return Math.cos(phase);
}

/** Abstand der beiden gezeichneten Ziele in m. */
export const TARGET_SEPARATION_M = 1000;

/** Feine Abtastung je Bildpunkt, damit schmale Zipfel nicht verschwinden */
const SAMPLES_PER_STEP = 12;

/**
 * Filterausgang als Hüllkurve über der Entfernung: je Schritt der größte Betrag.
 * Bei großem B·τ liegen viele Nebenzipfel in einem Bildpunkt.
 *
 * @param centerM Ort des Ziels in m
 * @param cellM Entfernung, die 1/B entspricht: c/(2·B)
 */
export function filterOutline(
  centerM: number,
  cellM: number,
  timeBandwidth: number,
  [fromM, toM]: readonly [number, number],
  steps: number
): { x: number; y: number }[] {
  const step = safeDivide(toM - fromM, steps, 0);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const x = fromM + i * step;
    let y = Math.abs(centerM - x) <= step / 2 ? 1 : 0;
    for (let k = 0; k < SAMPLES_PER_STEP; k++) {
      const at = x + ((k + 0.5) / SAMPLES_PER_STEP - 0.5) * step;
      const u = safeDivide(at - centerM, cellM, 0);
      y = Math.max(y, Math.abs(matchedFilterAmplitude(u, timeBandwidth)));
    }
    return { x, y };
  });
}

/** Momentanfrequenz des Chirps als Anteil der Bandbreite (0 … 1). */
export function chirpFrequencyFraction(u: number): number {
  return Math.min(1, Math.max(0, u));
}
