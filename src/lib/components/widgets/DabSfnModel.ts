/**
 * Rechenmodell des Widgets „DAB-Gleichwellennetz".
 *
 * Im Gleichwellennetz (SFN) senden alle Sender denselben Block mit demselben
 * Inhalt zeitsynchron. Ob ein zweites Signal hilft oder stört, entscheidet
 * allein sein Laufzeitunterschied gegenüber dem Schutzintervall.
 *
 * Quellen:
 * - ETSI EN 300 401, §14.5 (Tab. 38): Übertragungsmodi I bis IV mit
 *   Symboldauer, Schutzintervall, Trägerzahl und Trägerabstand.
 * - ETSI TR 101 496-3: Planung von Gleichwellennetzen, Echos innerhalb des
 *   Schutzintervalls tragen zum Nutzsignal bei.
 */
import { SPEED_OF_LIGHT } from '$lib/data/constants';
import { DAB_BLOCK_BANDWIDTH_HZ } from '$lib/data/broadcast';
import { safeDivide, safeLog } from '$lib/utils/handlers';

export interface DabMode {
  id: string;
  label: string;
  /** Nutzbare Symboldauer T_u in s */
  usefulSymbolS: number;
  /** Schutzintervall Δ in s */
  guardS: number;
  /** Zahl der Unterträger */
  carriers: number;
  /** Trägerabstand in Hz */
  carrierSpacingHz: number;
  noteDE: string;
}

/** Übertragungsmodi nach ETSI EN 300 401, Tab. 38. */
export const DAB_MODES: DabMode[] = [
  {
    id: 'I',
    label: 'Modus I (Band III, Gleichwellennetz)',
    usefulSymbolS: 1000e-6,
    guardS: 246e-6,
    carriers: 1536,
    carrierSpacingHz: 1000,
    noteDE:
      'Der Modus des terrestrischen DAB+ in Band III — das längste Schutzintervall und damit große Senderabstände.'
  },
  {
    id: 'II',
    label: 'Modus II (L-Band, kleine Netze)',
    usefulSymbolS: 250e-6,
    guardS: 62e-6,
    carriers: 384,
    carrierSpacingHz: 4000,
    noteDE: 'Für kleine Netze und höhere Frequenzen; verträgt mehr Doppler, aber nur kurze Echos.'
  },
  {
    id: 'III',
    label: 'Modus III (Satellit, unter 3 GHz)',
    usefulSymbolS: 125e-6,
    guardS: 31e-6,
    carriers: 192,
    carrierSpacingHz: 8000,
    noteDE:
      'Kürzestes Schutzintervall, größter Trägerabstand — gedacht für Wege ohne starke Mehrwegeausbreitung.'
  },
  {
    id: 'IV',
    label: 'Modus IV (L-Band, mittlere Netze)',
    usefulSymbolS: 500e-6,
    guardS: 123e-6,
    carriers: 768,
    carrierSpacingHz: 2000,
    noteDE: 'Mittelweg zwischen Modus I und II.'
  }
];

/** Reglerbereiche: Senderabstand und Lage des Empfängers in Prozent des Senderabstands. */
export const DAB_SFN_LIMITS = {
  spacingM: { min: 10_000, max: 150_000, default: 60_000 },
  positionPercent: { min: -20, max: 120, default: 20 },
  /** Versatz quer zur Verbindungslinie in Prozent des Senderabstands */
  offsetPercent: { min: -20, max: 20, default: 0 }
} as const;

/** Pfadverlustexponent der Pegelabschätzung (Freiraum). */
export const DAB_SFN_PATH_EXPONENT = 2;

/** Kleinster gerechneter Abstand zum Sender in m (Sender stehen nicht im Punkt). */
const MIN_DISTANCE_M = 500;

/** Wegstrecke, die im Schutzintervall zurückgelegt wird: d = c · Δ. */
export function guardDistanceM(guardS: number, c: number = SPEED_OF_LIGHT): number {
  if (!(guardS > 0)) return 0;
  return guardS * c;
}

/** Laufzeitunterschied aus einem Wegunterschied. */
export function delayForPathDifference(
  pathDifferenceM: number,
  c: number = SPEED_OF_LIGHT
): number {
  if (!(pathDifferenceM > 0)) return 0;
  return safeDivide(pathDifferenceM, c, 0);
}

export interface DabSfnResult {
  /** Abstand zum ersten Sender in m */
  distance1M: number;
  /** Abstand zum zweiten Sender in m */
  distance2M: number;
  /** Wegunterschied in m */
  pathDifferenceM: number;
  /** Laufzeitunterschied in s */
  delayS: number;
  /** Länge des Schutzintervalls als Weg in m */
  guardDistanceM: number;
  /** Liegt das zweite Signal im Schutzintervall? */
  withinGuard: boolean;
  /** Pegelunterschied beider Signale in dB (positiv: erstes Signal stärker) */
  levelDifferenceDb: number;
  /** Gewinn durch die Addition beider Signale in dB (0, wenn außerhalb) */
  combinedGainDb: number;
  /** Verbleibender Spielraum bis zum Ende des Schutzintervalls in m */
  marginM: number;
}

/**
 * Empfänger an einem beliebigen Ort. `positionFraction` = 0 steht auf Höhe des
 * ersten Senders, 1 auf Höhe des zweiten; `offsetM` misst quer zur Verbindungslinie.
 */
export function computeDabSfn(
  spacingM: number,
  positionFraction: number,
  guardS: number,
  offsetM = 0,
  pathExponent: number = DAB_SFN_PATH_EXPONENT
): DabSfnResult {
  const alongM = spacingM * positionFraction;
  const distance1M = Math.max(MIN_DISTANCE_M, Math.hypot(alongM, offsetM));
  const distance2M = Math.max(MIN_DISTANCE_M, Math.hypot(spacingM - alongM, offsetM));
  const pathDifferenceM = Math.abs(distance2M - distance1M);
  const guardM = guardDistanceM(guardS);
  const near = Math.min(distance1M, distance2M);
  const far = Math.max(distance1M, distance2M);
  const levelDifferenceDb = 10 * pathExponent * safeLog(safeDivide(far, near, 1), 10, 0);
  const withinGuard = pathDifferenceM <= guardM;
  const powerRatio = Math.pow(safeDivide(near, far, 0), pathExponent);
  return {
    distance1M,
    distance2M,
    pathDifferenceM,
    delayS: delayForPathDifference(pathDifferenceM),
    guardDistanceM: guardM,
    withinGuard,
    levelDifferenceDb,
    combinedGainDb: withinGuard ? 10 * safeLog(1 + powerRatio, 10, 0) : 0,
    marginM: guardM - pathDifferenceM
  };
}

/** Punkt der Karte in Metern: x ab Sender 1 längs der Verbindung, y quer dazu. */
export interface MapPoint {
  x: number;
  y: number;
}

/**
 * Grenze, an der der Wegunterschied genau das Schutzintervall ausfüllt: der
 * Hyperbelast um Sender 1, bis `reachM` hinter ihn. Der Ast um Sender 2 liegt
 * spiegelbildlich bei `spacingM − x`. Leer, wenn die Sender näher beieinander
 * stehen als c·Δ; dann bleibt jeder Ort im Schutzintervall.
 */
export function guardBoundary(
  spacingM: number,
  guardS: number,
  reachM: number,
  samples = 97
): MapPoint[] {
  const a = guardDistanceM(guardS) / 2;
  const focus = spacingM / 2;
  if (!(a > 0) || focus <= a) return [];
  const b = Math.sqrt(focus ** 2 - a ** 2);
  const end = Math.acosh(Math.max(1, safeDivide(focus + reachM, a, 1)));
  return Array.from({ length: samples }, (_, k) => {
    const t = end * ((2 * k) / (samples - 1) - 1);
    return { x: focus - a * Math.cosh(t), y: b * Math.sinh(t) };
  });
}

/** Größter Senderabstand, bei dem jeder Punkt der Linie im Schutzintervall bleibt. */
export function maxSpacingForGuardM(guardS: number): number {
  return guardDistanceM(guardS);
}

/** Trägerabstand aus der Symboldauer zur Probe: Δf = 1 / T_u. */
export function carrierSpacingFromSymbol(usefulSymbolS: number): number {
  return safeDivide(1, usefulSymbolS, 0);
}

/** Belegte Bandbreite eines Blocks aus Trägerzahl und Abstand (Probe). */
export function blockBandwidthHz(mode: DabMode): number {
  return mode.carriers * mode.carrierSpacingHz;
}

/** Nennbandbreite eines DAB-Blocks aus den Stammdaten. */
export const DAB_NOMINAL_BANDWIDTH_HZ = DAB_BLOCK_BANDWIDTH_HZ;
