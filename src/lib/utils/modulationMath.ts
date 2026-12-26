/**
 * Rechenkern der Modulations-Widgets.
 *
 * Die Datei enthält ausschließlich reine Funktionen ohne Zustand und ohne
 * DOM-Bezug, damit sie in Vitest geprüft werden können. Die Widgets rufen
 * sie in `$derived`-Ausdrücken auf.
 *
 * Quellen der Formeln:
 * - Carson-Regel und Modulationsindex: ITU-R SM.328
 * - Besselfunktionen des frequenzmodulierten Signals: NIST Digital Library of
 *   Mathematical Functions, 10.6.1 (Rekursion), 10.12.4 (Normierung) und
 *   10.74(iv) (warum rückwärts gerechnet wird)
 * - Symbolabbildung von QPSK, 16-QAM und 64-QAM: 3GPP TS 36.211 V10.0.0,
 *   Tab. 7.1.2-1, 7.1.3-1 und 7.1.4-1
 */

import { safeDivide, safeLog } from './handlers';
import { carsonBandwidthHz, fmModulationIndex } from '$lib/data/modulation';

// ============================================================================
// Konstanten
// ============================================================================

/** Vollkreis im Bogenmaß. */
export const TWO_PI = 2 * Math.PI;

/** Grenzwert, unterhalb dessen eine Amplitude als Null gilt. */
export const AMPLITUDE_EPSILON = 1e-6;

/** Startwert der Bessel-Rekursion; er kürzt sich in der Normierung heraus. */
const BESSEL_START_VALUE = 1e-30;
/** Ab diesem Betrag wird die Bessel-Rekursion zurückskaliert (Überlaufschutz). */
const BESSEL_RESCALE_LIMIT = 1e100;
/** Auslauf der Besselfunktionen oberhalb von n = x: Faktor vor x^(1/3) und Sockel. */
const BESSEL_TAIL_FACTOR = 8;
const BESSEL_TAIL_MIN = 16;

/** Amplitudenschwelle, ab der eine Spektrallinie gezeichnet wird. */
export const SPECTRUM_LINE_THRESHOLD = 0.01;

/** Zahl der berücksichtigten ungeraden Harmonischen bei Rechteck-Nachrichten. */
export const SQUARE_HARMONICS = 5;

/** Kleinster darstellbarer Pegel eines Spektrums in dB. */
export const SPECTRUM_FLOOR_DB = -40;

// ============================================================================
// Zeitbereich
// ============================================================================

/** Von den Widgets unterstützte Modulationsarten. */
export type ModulationKind = 'am' | 'fm' | 'pm' | 'ask' | 'fsk' | 'bpsk';

export interface WaveformParams {
  /** Trägerfrequenz in Hertz */
  carrierHz: number;
  /** Nachrichtenfrequenz (analog) bzw. Symbolrate (digital) in Hertz */
  messageHz: number;
  /** Modulationsgrad m der Amplitudenmodulation (0 … 1,5) */
  amDepth: number;
  /** Frequenzhub Δf in Hertz für FM und FSK */
  deviationHz: number;
  /** Phasenhub Δφ im Bogenmaß für PM */
  phaseDeviationRad: number;
}

export interface Waveform {
  /** Zeitpunkte in Sekunden */
  time: number[];
  /** Nachrichtensignal, auf −1 … 1 normiert */
  message: number[];
  /** Unmodulierter Träger, auf −1 … 1 normiert */
  carrier: number[];
  /** Moduliertes Signal, auf −1 … 1 normiert */
  modulated: number[];
}

/** Gibt an, ob eine Modulationsart ein digitales Nachrichtensignal verwendet. */
export function isDigitalKind(kind: ModulationKind): boolean {
  return kind === 'ask' || kind === 'fsk' || kind === 'bpsk';
}

/**
 * Nachrichtensignal zum Zeitpunkt t.
 *
 * Analoge Verfahren nutzen einen Sinus, digitale eine Rechteckfolge mit den
 * Pegeln −1 und +1 (NRZ). Ein Symbol dauert 1 / messageHz.
 */
export function messageSample(kind: ModulationKind, timeS: number, params: WaveformParams): number {
  if (isDigitalKind(kind)) {
    const phase = timeS * params.messageHz;
    return Math.floor(phase) % 2 === 0 ? 1 : -1;
  }
  return Math.sin(TWO_PI * params.messageHz * timeS);
}

/**
 * Integral der Nachricht ∫₀ᵗ m(τ) dτ in Sekunden.
 *
 * Es bestimmt die Phase der frequenzmodulierten Verfahren:
 * φ(t) = 2π·(f_c·t + Δf·∫m). Weil das Integral geschlossen vorliegt, ist die
 * Phase auch dann stetig, wenn die Laufanimation das Fenster verschiebt —
 * eine Integration ab dem Fensteranfang würde bei jedem Bild anders beginnen.
 *
 * Analog (Sinus): ∫₀ᵗ sin(ωτ)dτ = (1 − cos(ωt)) / ω.
 * Digital (NRZ ±1, Symboldauer T): vollständige Symbolpaare heben sich auf,
 * es bleiben das angebrochene Symbol und ein halbes Paar.
 */
export function messageIntegral(
  kind: ModulationKind,
  timeS: number,
  params: WaveformParams
): number {
  if (!Number.isFinite(timeS) || params.messageHz <= 0) return 0;

  if (isDigitalKind(kind)) {
    const symbolS = safeDivide(1, params.messageHz, 0);
    if (symbolS <= 0) return 0;
    const completed = Math.floor(safeDivide(timeS, symbolS, 0));
    const rest = timeS - completed * symbolS;
    // Symbol k trägt +1 für gerades k, sonst −1.
    const sign = completed % 2 === 0 ? 1 : -1;
    return (Math.abs(completed % 2) === 1 ? symbolS : 0) + sign * rest;
  }

  const omega = TWO_PI * params.messageHz;
  return safeDivide(1 - Math.cos(omega * timeS), omega, 0);
}

/**
 * Erzeugt die drei Spuren des Zeitbereichs.
 *
 * Für FM und FSK folgt die Phase der geschlossenen Form
 * φ(t) = 2π·(f_c·t + Δf·∫₀ᵗ m), damit sie über Framegrenzen hinweg stetig
 * bleibt; alle übrigen Verfahren nutzen ohnehin die geschlossene Form.
 *
 * @param kind Modulationsart
 * @param params Signalparameter
 * @param sampleCount Zahl der Stützstellen (mindestens 2)
 * @param durationS Dargestellte Zeitspanne in Sekunden
 * @param startS Beginn des dargestellten Zeitfensters in Sekunden; wird für
 *   die Laufanimation verwendet
 */
export function generateWaveform(
  kind: ModulationKind,
  params: WaveformParams,
  sampleCount: number,
  durationS: number,
  startS: number = 0
): Waveform {
  const count = Math.max(2, Math.floor(sampleCount));
  const time: number[] = new Array(count);
  const message: number[] = new Array(count);
  const carrier: number[] = new Array(count);
  const modulated: number[] = new Array(count);

  const dt = safeDivide(durationS, count - 1, 0);

  for (let index = 0; index < count; index += 1) {
    const t = startS + index * dt;
    const msg = messageSample(kind, t, params);
    time[index] = t;
    message[index] = msg;
    carrier[index] = Math.sin(TWO_PI * params.carrierHz * t);

    switch (kind) {
      case 'am':
        modulated[index] = amEnvelope(params.amDepth, msg) * carrier[index];
        break;
      case 'pm':
        modulated[index] = Math.sin(TWO_PI * params.carrierHz * t + params.phaseDeviationRad * msg);
        break;
      case 'ask':
        modulated[index] = msg > 0 ? carrier[index] : 0;
        break;
      case 'bpsk':
        modulated[index] = msg * carrier[index];
        break;
      case 'fm':
      case 'fsk':
      default: {
        // Absolute Phase statt Aufsummierung: kein Versatz zum Träger und
        // stetig, egal wo das Fenster beginnt.
        const phase =
          TWO_PI * (params.carrierHz * t + params.deviationHz * messageIntegral(kind, t, params));
        modulated[index] = Math.sin(phase);
        break;
      }
    }
  }

  return { time, message, carrier, modulated };
}

/**
 * Hüllkurve der Amplitudenmodulation, 1 + m · s(t).
 * Werte kleiner als null bedeuten Übermodulation.
 */
export function amEnvelope(depth: number, messageValue: number): number {
  return 1 + depth * messageValue;
}

/** Übermodulation liegt ab einem Modulationsgrad über 1 vor. */
export function isOvermodulated(depth: number): boolean {
  return depth > 1;
}

/**
 * Wirkungsgrad der Amplitudenmodulation: Anteil der Sendeleistung, der in den
 * Seitenbändern und damit in der Information steckt.
 *
 * η = m² / (2 + m²)
 */
export function amSidebandPowerRatio(depth: number): number {
  const m2 = depth * depth;
  return safeDivide(m2, 2 + m2, 0);
}

// ============================================================================
// Besselfunktionen und Spektren
// ============================================================================

/**
 * Besselfunktionen erster Gattung J₀(x) … J_N(x) für x ≥ 0.
 *
 * Rückwärtsrekursion J_{n−1} = (2n/x)·J_n − J_{n+1} ab einer Ordnung weit
 * oberhalb von x, normiert mit 1 = J₀ + 2·(J₂ + J₄ + …). Anders als die
 * Potenzreihe verliert sie bei großen Argumenten keine Stellen durch
 * Auslöschung (NIST DLMF 10.6.1, 10.12.4 und 10.74(iv)).
 *
 * @param maxOrder höchste Ordnung N
 * @param argument Argument x ≥ 0
 */
export function besselSeries(maxOrder: number, argument: number): number[] {
  const values: number[] = new Array(maxOrder + 1).fill(0);
  if (argument === 0) {
    values[0] = 1;
    return values;
  }
  // Gerade Startordnung oberhalb von N und x, damit der Startfehler abklingt.
  const start = 2 * Math.ceil((besselCutoffOrder(Math.max(maxOrder, argument)) + 1) / 2);
  let above = 0;
  let current = BESSEL_START_VALUE;
  let evenSum = 0;
  for (let n = start; n >= 0; n -= 1) {
    if (n <= maxOrder) values[n] = current;
    evenSum += n === 0 ? current : n % 2 === 0 ? 2 * current : 0;
    const below = ((2 * n) / argument) * current - above;
    above = current;
    current = below;
    if (Math.abs(current) > BESSEL_RESCALE_LIMIT) {
      above /= BESSEL_RESCALE_LIMIT;
      current /= BESSEL_RESCALE_LIMIT;
      evenSum /= BESSEL_RESCALE_LIMIT;
      for (let k = n; k <= maxOrder; k += 1) values[k] /= BESSEL_RESCALE_LIMIT;
    }
  }
  return values.map((value) => value / evenSum);
}

/**
 * Ordnung, oberhalb derer J_n(x) vernachlässigbar klein ist. J_n fällt jenseits
 * von n = x auf einer Breite ab, die mit x^(1/3) wächst.
 */
function besselCutoffOrder(argument: number): number {
  return Math.ceil(argument + BESSEL_TAIL_FACTOR * Math.cbrt(argument) + BESSEL_TAIL_MIN);
}

/**
 * Besselfunktion erster Gattung, Ordnung n.
 *
 * @param order Ordnung n; ausgewertet wird |n|, die Widgets nutzen nur Beträge
 * @param argument Argument x
 */
export function besselJ(order: number, argument: number): number {
  const n = Math.abs(Math.round(order));
  const value = besselSeries(n, Math.abs(argument))[n];
  // J_n(−x) = (−1)ⁿ · J_n(x)
  return argument < 0 && n % 2 === 1 ? -value : value;
}

export interface SpectrumLine {
  /** Ablage von der Trägerfrequenz in Hertz */
  offsetHz: number;
  /** Amplitude, bezogen auf den unmodulierten Träger */
  amplitude: number;
  /** Beschriftung der Linie */
  label: string;
}

/**
 * Vereinfachtes Linienspektrum des modulierten Signals.
 *
 * AM und ASK behalten den Träger, DSB-artige Verfahren (BPSK) nicht.
 * ASK und BPSK zeigen die Bitfolge 1-0-1-0 aus {@link messageSample}: Ein Symbol
 * dauert T = 1/f_m, die Folge wiederholt sich nach 2T. Ihre Grundfrequenz ist
 * deshalb f_m/2, und die Linien liegen bei ungeraden Vielfachen davon. Bei ±f_m
 * hat das Spektrum zufälliger Rechteckdaten seine erste Nullstelle.
 * Für FM und PM liefert die Besselreihe die Seitenbandpaare; FSK wird als
 * Paar zweier Träger im Abstand des Hubs dargestellt.
 */
export function spectrumLines(kind: ModulationKind, params: WaveformParams): SpectrumLine[] {
  const fm = params.messageHz;
  /** Grundfrequenz der Bitfolge 1-0-1-0: halbe Symbolrate. */
  const patternHz = fm / 2;
  switch (kind) {
    case 'am': {
      const side = params.amDepth / 2;
      return [
        { offsetHz: -fm, amplitude: side, label: 'unteres Seitenband' },
        { offsetHz: 0, amplitude: 1, label: 'Träger' },
        { offsetHz: fm, amplitude: side, label: 'oberes Seitenband' }
      ];
    }
    case 'ask': {
      // Unipolares NRZ (0/1, Tastverhältnis 50 %): ½ + Σ 2/(πn)·sin(nωt) für
      // die Nachricht, nach der Mischung also 1/(πn) je Seitenlinie — halb so
      // viel wie bei BPSK mit seinem bipolaren Signal.
      const lines: SpectrumLine[] = [{ offsetHz: 0, amplitude: 0.5, label: 'Träger' }];
      for (let n = 1; n <= SQUARE_HARMONICS * 2; n += 2) {
        const amplitude = Math.abs(safeDivide(1, Math.PI * n, 0));
        lines.push({ offsetHz: -n * patternHz, amplitude, label: `${n}. Seitenlinie unten` });
        lines.push({ offsetHz: n * patternHz, amplitude, label: `${n}. Seitenlinie oben` });
      }
      return lines.sort((a, b) => a.offsetHz - b.offsetHz);
    }
    case 'bpsk': {
      const lines: SpectrumLine[] = [];
      for (let n = 1; n <= SQUARE_HARMONICS * 2; n += 2) {
        const amplitude = Math.abs(safeDivide(2, Math.PI * n, 0));
        lines.push({ offsetHz: -n * patternHz, amplitude, label: `${n}. Seitenlinie unten` });
        lines.push({ offsetHz: n * patternHz, amplitude, label: `${n}. Seitenlinie oben` });
      }
      return lines.sort((a, b) => a.offsetHz - b.offsetHz);
    }
    case 'fsk':
      return [
        { offsetHz: -params.deviationHz, amplitude: 0.7, label: 'Space-Frequenz' },
        { offsetHz: params.deviationHz, amplitude: 0.7, label: 'Mark-Frequenz' }
      ];
    case 'fm':
    case 'pm':
    default: {
      const beta =
        kind === 'pm' ? params.phaseDeviationRad : fmModulationIndex(params.deviationHz, fm);
      const bessel = besselSeries(besselCutoffOrder(beta), beta);
      const lines: SpectrumLine[] = [
        { offsetHz: 0, amplitude: Math.abs(bessel[0]), label: 'Träger' }
      ];
      for (let n = 1; n < bessel.length; n += 1) {
        const amplitude = Math.abs(bessel[n]);
        if (amplitude < SPECTRUM_LINE_THRESHOLD) continue;
        lines.push({ offsetHz: -n * fm, amplitude, label: `Seitenband −${n}` });
        lines.push({ offsetHz: n * fm, amplitude, label: `Seitenband +${n}` });
      }
      return lines.sort((a, b) => a.offsetHz - b.offsetHz);
    }
  }
}

/**
 * Belegte Bandbreite des Signals in Hertz.
 *
 * AM belegt die doppelte Nachrichtenfrequenz. Bei ASK und BPSK ist es die
 * doppelte Symbolrate, gemessen von Nullstelle zu Nullstelle des Spektrums
 * zufälliger Rechteckdaten. FM, PM und FSK folgen der Carson-Regel B = 2 · (Δf + f_max).
 */
export function occupiedBandwidthHz(kind: ModulationKind, params: WaveformParams): number {
  switch (kind) {
    case 'am':
    case 'ask':
    case 'bpsk':
      return 2 * params.messageHz;
    case 'pm':
      return carsonBandwidthHz(params.phaseDeviationRad * params.messageHz, params.messageHz);
    case 'fm':
    case 'fsk':
    default:
      return carsonBandwidthHz(params.deviationHz, params.messageHz);
  }
}

/** Wandelt eine auf 1 bezogene Amplitude in einen Pegel in dB um. */
export function amplitudeToDb(amplitude: number, floorDb: number = SPECTRUM_FLOOR_DB): number {
  if (amplitude <= AMPLITUDE_EPSILON) return floorDb;
  return Math.max(floorDb, 20 * safeLog(amplitude, 10, floorDb / 20));
}

// ============================================================================
// Konstellationen
// ============================================================================

/** Von {@link constellationPoints} unterstützte Verfahren. */
export type ConstellationScheme = 'bpsk' | 'qpsk' | 'psk8' | 'qam16' | 'qam64';

export interface ConstellationPoint {
  /** laufende Nummer des Punktes */
  index: number;
  /** Inphase-Komponente, mittlere Symbolleistung auf 1 normiert */
  i: number;
  /** Quadratur-Komponente */
  q: number;
  /** Bitmuster in Gray-Codierung */
  bits: string;
}

/** Zahl der Symbolzustände eines Verfahrens. */
export const SCHEME_STATES: Record<ConstellationScheme, number> = {
  bpsk: 2,
  qpsk: 4,
  psk8: 8,
  qam16: 16,
  qam64: 64
};

/** Gray-Codierung einer Zahl: g = i XOR (i >> 1). */
export function grayEncode(value: number): number {
  return value ^ (value >> 1);
}

/** Binärdarstellung fester Länge, führende Nullen inklusive. */
export function toBitString(value: number, length: number): string {
  return value.toString(2).padStart(length, '0');
}

/** Bit je Symbol des Verfahrens: k = log2(M). */
export function schemeBitsPerSymbol(scheme: ConstellationScheme): number {
  return Math.round(safeLog(SCHEME_STATES[scheme], 2, 0));
}

/**
 * Bits einer Achse zu einer Rasterstufe ±1, ±3, … nach 3GPP TS 36.211, Kap. 7.1.
 *
 * Das erste Bit trägt das Vorzeichen. Jedes weitere sagt, auf welcher Seite der
 * Mitte des verbliebenen Bereichs der Betrag liegt. So unterscheiden sich
 * benachbarte Stufen in genau einem Bit (Gray-Codierung).
 */
function axisBits(level: number, count: number): number[] {
  const bits: number[] = [];
  let rest = level;
  for (let position = count - 1; position >= 0; position -= 1) {
    bits.push(rest < 0 ? 1 : 0);
    rest = 2 ** position - Math.abs(rest);
  }
  return bits;
}

/**
 * Punkte des Konstellationsdiagramms mit Gray-codierten Bitmustern.
 *
 * BPSK und 8-PSK liegen auf dem Einheitskreis, QAM auf einem quadratischen
 * Raster. QPSK ist das Raster mit zwei Stufen je Achse: Das erste Bit bestimmt I,
 * das zweite Q, die Punkte liegen bei 45°, 135°, 225° und 315°. Die Bitmuster von
 * QPSK und QAM folgen 3GPP TS 36.211. BPSK liegt hier auf der reellen Achse; die
 * Norm dreht es um 45°. Beide Gruppen werden auf die mittlere Symbolleistung 1 normiert, damit der
 * Rausch-Regler für alle Verfahren dieselbe Bedeutung hat.
 */
export function constellationPoints(scheme: ConstellationScheme): ConstellationPoint[] {
  const states = SCHEME_STATES[scheme];
  const bits = schemeBitsPerSymbol(scheme);
  const isGrid = scheme === 'qpsk' || scheme === 'qam16' || scheme === 'qam64';

  if (!isGrid) {
    const points: ConstellationPoint[] = [];
    for (let index = 0; index < states; index += 1) {
      const angle = safeDivide(TWO_PI * index, states, 0);
      points.push({
        index,
        i: Math.cos(angle),
        q: Math.sin(angle),
        bits: toBitString(grayEncode(index), bits)
      });
    }
    return points;
  }

  const levels = Math.round(Math.sqrt(states));
  const halfBits = bits / 2;
  // Mittlere Leistung eines quadratischen Rasters mit den Pegeln ±1, ±3, …
  const meanPower = (2 * (states - 1)) / 3;
  const scale = safeDivide(1, Math.sqrt(meanPower), 1);
  const points: ConstellationPoint[] = [];

  for (let qIndex = 0; qIndex < levels; qIndex += 1) {
    for (let iIndex = 0; iIndex < levels; iIndex += 1) {
      const index = qIndex * levels + iIndex;
      const iLevel = 2 * iIndex - (levels - 1);
      const qLevel = levels - 1 - 2 * qIndex;
      const iBits = axisBits(iLevel, halfBits);
      const qBits = axisBits(qLevel, halfBits);
      points.push({
        index,
        i: iLevel * scale,
        q: qLevel * scale,
        // Die Norm verschränkt die Bits: gerade Stellen für I, ungerade für Q.
        bits: iBits.map((bit, position) => `${bit}${qBits[position]}`).join('')
      });
    }
  }
  return points;
}

/**
 * Deterministischer Pseudozufallsgenerator (mulberry32).
 * Gleicher Startwert ergibt immer dieselbe Folge — Voraussetzung für Tests
 * und für ein ruhiges Bild beim erneuten Zeichnen.
 */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Normalverteilte Zufallszahl nach Box-Muller aus zwei Gleichverteilten. */
export function gaussianFrom(random: () => number): number {
  const u1 = Math.max(random(), Number.EPSILON);
  const u2 = random();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(TWO_PI * u2);
}

/**
 * Standardabweichung je Quadraturkomponente bei gegebenem Störabstand.
 * Bei mittlerer Symbolleistung 1 gilt σ = sqrt(1 / (2 · SNR_linear)).
 */
export function noiseSigmaFromSnrDb(snrDb: number): number {
  const linear = Math.pow(10, snrDb / 10);
  return Math.sqrt(safeDivide(1, 2 * linear, 0));
}

export interface NoisySample {
  i: number;
  q: number;
  /** Symbolnummer des ungestörten Punktes */
  index: number;
}

/**
 * Streut jeden Konstellationspunkt mit additivem weißem Rauschen.
 *
 * @param points Ideale Konstellation
 * @param snrDb Störabstand in dB
 * @param seed Startwert des Pseudozufalls
 * @param samplesPerPoint Zahl der Empfangspunkte je Symbol
 */
export function noisyConstellation(
  points: ConstellationPoint[],
  snrDb: number,
  seed: number,
  samplesPerPoint: number
): NoisySample[] {
  const random = mulberry32(seed);
  const sigma = noiseSigmaFromSnrDb(snrDb);
  const samples: NoisySample[] = [];
  for (const point of points) {
    for (let n = 0; n < samplesPerPoint; n += 1) {
      samples.push({
        i: point.i + sigma * gaussianFrom(random),
        q: point.q + sigma * gaussianFrom(random),
        index: point.index
      });
    }
  }
  return samples;
}

/** Symbolrate aus Bitrate und Bit je Symbol. */
export function symbolRateFromBitRate(bitRate: number, bitsPerSymbol: number): number {
  return safeDivide(bitRate, bitsPerSymbol, 0);
}

/**
 * Ideale spektrale Effizienz eines Verfahrens in Bit/s/Hz.
 * Entspricht bei Nyquist-Formung genau den Bit je Symbol.
 */
export function idealSpectralEfficiency(scheme: ConstellationScheme): number {
  return schemeBitsPerSymbol(scheme);
}

// ============================================================================
// Fehlerwahrscheinlichkeit und benötigter Störabstand
// ============================================================================

/**
 * Bezugs-Bitfehlerrate der Richtwerte: 10⁻⁶. In dieser Größenordnung tabelliert
 * die Literatur die benötigten Störabstände (Proakis, *Digital Communications*,
 * 5. Aufl., Kap. 4; Sklar, *Digital Communications*, 2. Aufl., Kap. 4).
 */
export const REFERENCE_BER = 1e-6;

/** Ab diesem Argument wird Q(x) über den Kettenbruch statt über die Reihe berechnet. */
const Q_SERIES_LIMIT = 3;
/** Zahl der Reihenglieder der Fehlerfunktion bzw. Stufen des Kettenbruchs. */
const Q_TERMS = 200;

/**
 * Gaußsches Fehlerintegral Q(x) = P(X > x) für X ~ N(0, 1), also
 * Q(x) = ½·erfc(x/√2).
 *
 * Für kleine Argumente wird die Taylorreihe der Fehlerfunktion ausgewertet,
 * für x ≥ 3 der Kettenbruch des Mills-Verhältnisses
 * Q(x) = φ(x) / (x + 1/(x + 2/(x + 3/(x + …)))) — dort verliert die Reihe
 * durch Auslöschung an Genauigkeit, während der Kettenbruch schnell konvergiert.
 *
 * Quelle: Abramowitz/Stegun, *Handbook of Mathematical Functions*, 7.1.5 und 26.2.14.
 */
export function qFunction(x: number): number {
  if (!Number.isFinite(x)) return Number.isNaN(x) ? NaN : x > 0 ? 0 : 1;
  if (x < 0) return 1 - qFunction(-x);

  if (x < Q_SERIES_LIMIT) {
    const z = x / Math.SQRT2;
    let sum = 0;
    let term = z;
    for (let n = 0; n < Q_TERMS; n += 1) {
      sum += term / (2 * n + 1);
      term *= (-z * z) / (n + 1);
    }
    return 0.5 * (1 - (2 / Math.sqrt(Math.PI)) * sum);
  }

  let fraction = 0;
  for (let k = Q_TERMS; k >= 1; k -= 1) {
    fraction = k / (x + fraction);
  }
  const density = Math.exp((-x * x) / 2) / Math.sqrt(TWO_PI);
  return safeDivide(density, x + fraction, 0);
}

/**
 * Bitfehlerrate bei additivem weißem Gaußschen Rauschen über dem Verhältnis
 * E_b/N₀ in dB — Gray-Codierung vorausgesetzt.
 *
 * - BPSK und QPSK: P_b = Q(√(2·E_b/N₀)) — beide brauchen dasselbe E_b/N₀
 * - M-PSK (M ≥ 8): P_b ≈ (2/k)·Q(√(2k·E_b/N₀)·sin(π/M))
 * - quadratische M-QAM: P_b ≈ (4/k)·(1 − 1/√M)·Q(√(3k/(M−1)·E_b/N₀))
 *
 * Quelle: Proakis/Salehi, *Digital Communications*, 5. Aufl., Gl. 4.3-13 (PSK)
 * und 4.3-30 (QAM); Sklar, 2. Aufl., Tab. 4.1.
 */
export function bitErrorRate(scheme: ConstellationScheme, ebN0Db: number): number {
  const states = SCHEME_STATES[scheme];
  const bits = schemeBitsPerSymbol(scheme);
  const gamma = Math.pow(10, ebN0Db / 10);
  if (!(gamma > 0)) return 0.5;

  if (scheme === 'bpsk' || scheme === 'qpsk') {
    return qFunction(Math.sqrt(2 * gamma));
  }
  if (scheme === 'qam16' || scheme === 'qam64') {
    const factor = safeDivide(4, bits, 0) * (1 - safeDivide(1, Math.sqrt(states), 0));
    return factor * qFunction(Math.sqrt(safeDivide(3 * bits * gamma, states - 1, 0)));
  }
  return (
    safeDivide(2, bits, 0) * qFunction(Math.sqrt(2 * bits * gamma) * Math.sin(Math.PI / states))
  );
}

/** Suchbereich der Umkehrung in dB. */
const EBN0_SEARCH_DB = { min: -10, max: 60 } as const;
/** Halbierungsschritte der Umkehrung — 60 Schritte liefern deutlich mehr als 6 Stellen. */
const EBN0_SEARCH_STEPS = 60;

/**
 * Benötigtes E_b/N₀ in dB für eine Ziel-Bitfehlerrate — numerische Umkehrung
 * von {@link bitErrorRate} durch Intervallhalbierung (die Fehlerrate fällt
 * streng monoton mit dem Störabstand).
 *
 * Prüfwerte für BER = 10⁻⁶: BPSK und QPSK 10,5 dB, 8-PSK 14,0 dB,
 * 16-QAM 14,4 dB, 64-QAM 18,8 dB (Proakis, Abb. 4.3-4 und 4.3-8).
 */
export function requiredEbN0Db(
  scheme: ConstellationScheme,
  targetBer: number = REFERENCE_BER
): number {
  if (!(targetBer > 0) || targetBer >= 0.5) return NaN;
  let low: number = EBN0_SEARCH_DB.min;
  let high: number = EBN0_SEARCH_DB.max;
  for (let step = 0; step < EBN0_SEARCH_STEPS; step += 1) {
    const middle = (low + high) / 2;
    if (bitErrorRate(scheme, middle) > targetBer) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/**
 * Umrechnung des Verhältnisses je Bit in das je Symbol:
 * E_s/N₀ = E_b/N₀ + 10·log₁₀(k) mit k Bit je Symbol.
 */
export function esN0FromEbN0Db(ebN0Db: number, bitsPerSymbol: number): number {
  return ebN0Db + 10 * safeLog(bitsPerSymbol, 10, 0);
}

/**
 * Benötigter Störabstand E_s/N₀ in dB für eine Ziel-Bitfehlerrate. Auf das
 * Symbol bezogen, weil das Konstellationsdiagramm Symbole zeigt und die
 * Rauschstreuung σ = √(1/(2·E_s/N₀)) daraus folgt.
 *
 * Werte für BER = 10⁻⁶: BPSK 10,5 dB, QPSK 13,5 dB, 8-PSK 18,7 dB,
 * 16-QAM 20,4 dB, 64-QAM 26,6 dB.
 */
export function requiredSnrDb(
  scheme: ConstellationScheme,
  targetBer: number = REFERENCE_BER
): number {
  return esN0FromEbN0Db(requiredEbN0Db(scheme, targetBer), schemeBitsPerSymbol(scheme));
}

export { carsonBandwidthHz, fmModulationIndex };
