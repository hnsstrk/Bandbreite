/**
 * Rechenmodell des Modulationslabors: eine Modulationsart in drei Sichten
 * (Zeitverlauf, Spektrum, I/Q-Ebene) mit demselben Rauschen.
 *
 * Alles beruht auf der komplexen Hüllkurve I + jQ; das Sendesignal ist
 * s(t) = I·cos(2π·f_c·t) − Q·sin(2π·f_c·t). Der unmodulierte Träger und die
 * mittlere Symbolleistung sind 1. Nur so bedeutet derselbe Störabstand in allen
 * drei Sichten dasselbe.
 *
 * Quellen: Proakis/Salehi, Digital Communications, 5. Aufl., Kap. 3.4 (Spektrum
 * linear modulierter Signale) und 4.2 (Fehlerraten); Sklar, 2. Aufl., Tab. 4.1.
 */
import { powerRatioToDb } from '$lib/utils/decibel';
import { safeDivide } from '$lib/utils/handlers';
import {
  SPECTRUM_FLOOR_DB,
  TWO_PI,
  amEnvelope,
  bitErrorRate,
  constellationPoints,
  esN0FromEbN0Db,
  fmModulationIndex,
  gaussianFrom,
  mulberry32,
  noiseSigmaFromSnrDb,
  occupiedBandwidthHz,
  qFunction,
  requiredSnrDb,
  schemeBitsPerSymbol,
  type ConstellationPoint,
  type ConstellationScheme,
  type ModulationKind,
  type NoisySample,
  type WaveformParams
} from '$lib/utils/modulationMath';
import { sinc } from './OfdmModel';

export type LabKind = ModulationKind | ConstellationScheme;

export interface IqPoint {
  i: number;
  q: number;
}

/** Feste Bitfolge aller digitalen Verfahren; mehrwertige lesen sie fortlaufend weiter. */
export const BIT_SEQUENCE = '1011001';
/** Kohärente ASK und FSK brauchen für dieselbe Fehlerrate doppelt so viel Energie wie BPSK. */
const ORTHOGONAL_PENALTY_DB = powerRatioToDb(2);
/** Pegel der eingeschalteten ASK: √2, damit die mittlere Symbolleistung 1 bleibt. */
const ASK_ON = Math.SQRT2;
/** Benachbarte Stützstellen, die ein Rauschwert berücksichtigt */
const NOISE_REACH = 8;

const SCHEMES: readonly string[] = ['bpsk', 'qpsk', 'psk8', 'qam16', 'qam64'];
const GRIDS: readonly string[] = ['qpsk', 'qam16', 'qam64'];

export const isScheme = (kind: LabKind): kind is ConstellationScheme => SCHEMES.includes(kind);
export const isDigital = (kind: LabKind): boolean =>
  isScheme(kind) || kind === 'ask' || kind === 'fsk';
export const bitsPerSymbol = (kind: LabKind): number =>
  isScheme(kind) ? schemeBitsPerSymbol(kind) : 1;

/** Symbole eines Verfahrens; FSK und die analogen Arten haben keine festen Punkte. */
export function symbolPoints(kind: LabKind): ConstellationPoint[] {
  if (isScheme(kind)) return constellationPoints(kind);
  if (kind !== 'ask') return [];
  return [
    { index: 0, i: 0, q: 0, bits: '0' },
    { index: 1, i: ASK_ON, q: 0, bits: '1' }
  ];
}

/** Bits des Symbols `position` aus der umlaufenden Folge. */
export function symbolBits(kind: LabKind, position: number): string {
  const count = bitsPerSymbol(kind);
  return Array.from(
    { length: count },
    (_, k) => BIT_SEQUENCE[(position * count + k) % BIT_SEQUENCE.length]
  ).join('');
}

const fskSign = (position: number): number => (symbolBits('fsk', position) === '1' ? 1 : -1);

/** Phase der FSK in Radiant; am Bitwechsel stetig. */
function fskPhase(timeS: number, params: WaveformParams): number {
  const units = Math.max(0, timeS * params.messageHz);
  const full = Math.floor(units);
  let sum = (units - full) * fskSign(full);
  for (let k = 0; k < full; k += 1) sum += fskSign(k);
  return TWO_PI * safeDivide(params.deviationHz, params.messageHz, 0) * sum;
}

/** Augenblickswert der Nachricht, auf ±1 bezogen; Bits als ±1. */
export function labMessage(kind: LabKind, timeS: number, params: WaveformParams): number {
  if (kind === 'fsk') return fskSign(Math.max(0, Math.floor(timeS * params.messageHz)));
  return Math.sin(TWO_PI * params.messageHz * timeS);
}

/** Komplexe Hüllkurve ohne Rauschen. */
export function basebandAt(kind: LabKind, timeS: number, params: WaveformParams): IqPoint {
  const turn = (angle: number): IqPoint => ({ i: Math.cos(angle), q: Math.sin(angle) });
  switch (kind) {
    case 'am':
      return { i: amEnvelope(params.amDepth, labMessage(kind, timeS, params)), q: 0 };
    case 'pm':
      return turn(params.phaseDeviationRad * labMessage(kind, timeS, params));
    case 'fm':
      // Integral der Sinusnachricht: Die Phase pendelt um null mit dem Ausschlag β.
      return turn(
        -fmModulationIndex(params.deviationHz, params.messageHz) *
          Math.cos(TWO_PI * params.messageHz * timeS)
      );
    case 'fsk':
      return turn(fskPhase(timeS, params));
    default: {
      const bits = symbolBits(kind, Math.max(0, Math.floor(timeS * params.messageHz)));
      const point = symbolPoints(kind).find((entry) => entry.bits === bits);
      return { i: point?.i ?? 0, q: point?.q ?? 0 };
    }
  }
}

/** Bandbreite, in der Rauschen den Zeitverlauf stört: digital die Symbolrate, analog B. */
export function noiseBandwidthHz(kind: LabKind, params: WaveformParams): number {
  return isDigital(kind) ? params.messageHz : labBandwidthHz(kind, params);
}

/**
 * Bandbegrenztes Rauschen als Funktion der Zeit. In Symbolmitte hat es genau die
 * Streuung σ der Punktwolke, dazwischen verbindet die si-Funktion die Werte.
 */
export function noiseTrack(
  bandwidthHz: number,
  snrDb: number,
  seed: number,
  durationS: number
): (timeS: number) => IqPoint {
  const random = mulberry32(seed);
  const sigma = noiseSigmaFromSnrDb(snrDb);
  const count = Math.ceil(durationS * bandwidthHz) + 2 * NOISE_REACH;
  const nodes = Array.from({ length: count }, () => ({
    i: sigma * gaussianFrom(random),
    q: sigma * gaussianFrom(random)
  }));
  return (timeS) => {
    const place = timeS * bandwidthHz - 0.5 + NOISE_REACH;
    const sum = { i: 0, q: 0 };
    const first = Math.max(0, Math.ceil(place - NOISE_REACH));
    const last = Math.min(count - 1, Math.floor(place + NOISE_REACH));
    for (let k = first; k <= last; k += 1) {
      const weight = sinc(place - k);
      sum.i += weight * nodes[k].i;
      sum.q += weight * nodes[k].q;
    }
    return sum;
  };
}

export interface LabWaveform {
  timeS: number[];
  /** Komplexe Hüllkurve ohne Rauschen */
  clean: IqPoint[];
  /** Empfangenes Signal: Träger, Modulation und Rauschen */
  received: number[];
}

/** Zeitverlauf ab t = 0 mit `count` Stützstellen. */
export function labWaveform(
  kind: LabKind,
  params: WaveformParams,
  durationS: number,
  count: number,
  noise: (timeS: number) => IqPoint
): LabWaveform {
  const result: LabWaveform = { timeS: [], clean: [], received: [] };
  for (let k = 0; k < count; k += 1) {
    const timeS = (k / (count - 1)) * durationS;
    // Der letzte Punkt gehört noch zum letzten Symbol.
    const clean = basebandAt(kind, Math.min(timeS, durationS * (1 - 1e-9)), params);
    const disturbance = noise(timeS);
    const angle = TWO_PI * params.carrierHz * timeS;
    result.timeS.push(timeS);
    result.clean.push(clean);
    result.received.push(
      (clean.i + disturbance.i) * Math.cos(angle) - (clean.q + disturbance.q) * Math.sin(angle)
    );
  }
  return result;
}

/** Belegte Bandbreite; mehrwertige Verfahren verhalten sich wie BPSK: 2·R_s. */
export function labBandwidthHz(kind: LabKind, params: WaveformParams): number {
  return occupiedBandwidthHz(isScheme(kind) ? 'bpsk' : kind, params);
}

/**
 * Leistungsdichte zufälliger Rechtecksymbole in dB, bezogen auf E_s: ein si²
 * mit Nullstellen bei Vielfachen der Symbolrate. Bei ASK steckt die Hälfte der
 * Leistung in der Trägerlinie. Annahme bei FSK: zwei unabhängig getastete Träger.
 */
export function symbolDensityDb(kind: LabKind, offsetHz: number, params: WaveformParams): number {
  const lobe = (center: number) => sinc(safeDivide(offsetHz - center, params.messageHz, 0)) ** 2;
  let density: number;
  if (kind === 'fsk') density = (lobe(params.deviationHz) + lobe(-params.deviationHz)) / 2;
  else density = kind === 'ask' ? lobe(0) / 2 : lobe(0);
  return density > 0
    ? Math.max(2 * SPECTRUM_FLOOR_DB, powerRatioToDb(density))
    : 2 * SPECTRUM_FLOOR_DB;
}

/**
 * Amplitude des Rauschens in einem Streifen der Breite f_m. So passt es in das
 * Linienspektrum von AM, FM und PM, dessen Linien den Abstand f_m haben.
 */
export function noiseLineAmplitude(kind: LabKind, snrDb: number, params: WaveformParams): number {
  const share = safeDivide(params.messageHz, labBandwidthHz(kind, params), 0);
  return Math.SQRT2 * noiseSigmaFromSnrDb(snrDb) * Math.sqrt(share);
}

/** Nummer des nächstgelegenen Symbols: Entscheidung des Empfängers. */
export function decide(points: readonly ConstellationPoint[], sample: IqPoint): number {
  let best = -1;
  let shortest = Infinity;
  for (const point of points) {
    const distance = (point.i - sample.i) ** 2 + (point.q - sample.q) ** 2;
    if (distance < shortest) [best, shortest] = [point.index, distance];
  }
  return best;
}

export const isWrong = (points: readonly ConstellationPoint[], sample: NoisySample): boolean =>
  decide(points, sample) !== sample.index;

/** Kleinster Abstand zweier Symbole mit einem Paar, das ihn hat. */
export function closestPair(
  points: readonly ConstellationPoint[]
): { distance: number; from: IqPoint; to: IqPoint } | null {
  let result: { distance: number; from: IqPoint; to: IqPoint } | null = null;
  points.forEach((from, a) => {
    for (const to of points.slice(a + 1)) {
      const distance = Math.hypot(from.i - to.i, from.q - to.q);
      if (!result || distance < result.distance - 1e-9) result = { distance, from, to };
    }
  });
  return result;
}

/** Entscheidungsgrenzen als Strecken [I₁, Q₁, I₂, Q₂] bis zum Rand ±`limit`. */
export function decisionBoundaries(
  kind: LabKind,
  limit: number
): [number, number, number, number][] {
  const vertical = (i: number): [number, number, number, number] => [i, -limit, i, limit];
  if (kind === 'bpsk') return [vertical(0)];
  if (kind === 'ask') return [vertical(ASK_ON / 2)];
  const points = symbolPoints(kind);
  if (GRIDS.includes(kind)) {
    const levels = [...new Set(points.map((point) => point.i))].sort((a, b) => a - b);
    const middles = levels.slice(1).map((level, k) => (level + levels[k]) / 2);
    return middles.flatMap((m) => [
      vertical(m),
      [-limit, m, limit, m] as [number, number, number, number]
    ]);
  }
  return points.map((_, k) => {
    const angle = safeDivide(TWO_PI * (k + 0.5), points.length, 0);
    return [0, 0, 2 * limit * Math.cos(angle), 2 * limit * Math.sin(angle)];
  });
}

/** Bitfehlerrate über E_s/N₀; ASK und FSK kohärent empfangen: Q(√(E_b/N₀)). */
export function labBitErrorRate(kind: LabKind, esN0Db: number): number {
  if (isScheme(kind)) return bitErrorRate(kind, esN0Db - esN0FromEbN0Db(0, bitsPerSymbol(kind)));
  return qFunction(Math.sqrt(10 ** (esN0Db / 10)));
}

/** Nötiges E_s/N₀ für die Bezugs-Bitfehlerrate 10⁻⁶. */
export function labRequiredSnrDb(kind: LabKind): number {
  return isScheme(kind) ? requiredSnrDb(kind) : requiredSnrDb('bpsk') + ORTHOGONAL_PENALTY_DB;
}
