/**
 * Logik des RCS-Vergleichs (W12): Referenzobjekte, Maß dBsm und die Reichweitenänderung nach der Radargleichung (R ∝ σ^¼).
 */
import { RCS_REFERENCE, type RcsReference } from '$lib/data/constants';
import { formatLocaleNumber } from '$lib/utils/formatting';
import { safeDivide, safeLog, safePow } from '$lib/utils/handlers';

/** Exponent der Radargleichung: R_max ∝ σ^(1/4) */
export const RCS_RANGE_EXPONENT = 0.25;

/** Referenzobjekt für die Reichweitenrelation (σ = 1 m²) */
export const DEFAULT_RCS_REFERENCE_ID = 'human';

/** Nach RCS aufsteigend sortierte Referenzobjekte */
export const RCS_OBJECTS: readonly RcsReference[] = [...RCS_REFERENCE].sort(
  (a, b) => a.rcsM2 - b.rcsM2
);

/** Untere/obere Grenze der logarithmischen Skala */
export const RCS_SCALE_MIN_M2 = RCS_OBJECTS[0].rcsM2;
export const RCS_SCALE_MAX_M2 = RCS_OBJECTS[RCS_OBJECTS.length - 1].rcsM2;

/** Verhältnis der Reichweiten zweier Ziele bei sonst gleichem Radar: (σ/σ_ref)^¼ */
export function relativeRadarRange(rcsM2: number, referenceRcsM2: number): number {
  if (rcsM2 <= 0 || referenceRcsM2 <= 0) return 0;
  return safePow(safeDivide(rcsM2, referenceRcsM2, 0), RCS_RANGE_EXPONENT, 0);
}

/** RCS in dBsm (dB bezogen auf 1 m²) */
export function rcsToDbsm(rcsM2: number): number {
  return 10 * safeLog(rcsM2, 10, -Infinity);
}

const SUPERSCRIPT_DIGITS: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '-': '⁻'
};

/**
 * Zehnerpotenz als Unicode-Hochzahl, z. B. 1e-5 → „10⁻⁵", 100 → „10²", 5e3 → „5·10³".
 */
export function formatPowerOfTen(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '—';
  const exponent = Math.floor(Math.log10(value));
  const mantissa = value / Math.pow(10, exponent);
  const superscript = String(exponent)
    .split('')
    .map((ch) => SUPERSCRIPT_DIGITS[ch] ?? ch)
    .join('');
  const roundedMantissa = Math.round(mantissa * 10) / 10;
  return roundedMantissa === 1
    ? `10${superscript}`
    : `${formatLocaleNumber(roundedMantissa, { maxFrac: 1 })}·10${superscript}`;
}

export function findRcsObject(id: string): RcsReference | undefined {
  return RCS_OBJECTS.find((entry) => entry.id === id);
}

/** Kleinere Querschnitte stehen als Zehnerpotenz. */
const POWER_OF_TEN_BELOW_M2 = 0.001;

/** Radarquerschnitt durchgehend in m², damit Werte vergleichbar bleiben. */
export function formatSquareMeters(rcsM2: number): string {
  if (!(rcsM2 > 0)) return '—';
  if (rcsM2 < POWER_OF_TEN_BELOW_M2) return `${formatPowerOfTen(rcsM2)} m²`;
  return `${formatLocaleNumber(Number(rcsM2.toPrecision(2)), { maxFrac: 4 })} m²`;
}

/** Hinweis zum Ziel; entfällt, wenn er nur den Querschnitt selbst wiederholt. */
export function rcsNote({ rcsM2, descriptionDE }: RcsReference): string | undefined {
  return descriptionDE === `ca. ${formatSquareMeters(rcsM2)}` ? undefined : descriptionDE;
}
