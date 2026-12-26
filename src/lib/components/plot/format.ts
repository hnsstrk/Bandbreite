/**
 * Kurze Werte für Achsen und Fahnen: höchstens drei gültige Ziffern, keine
 * angehängten Nullen, passende Einheit („2,4 GHz", „30 cm", „100 kW").
 *
 * Fließtext und Ablesungen nehmen die Formatierer aus `$lib/utils/formatting`;
 * deren feste Nachkommastellen („100,00 MHz") sind für Achsen zu lang.
 */
import { formatLocaleNumber } from '$lib/utils/formatting';

type Prefix = readonly [factor: number, unit: string];

const FREQUENCY: Prefix[] = [
  [1e21, 'ZHz'],
  [1e18, 'EHz'],
  [1e15, 'PHz'],
  [1e12, 'THz'],
  [1e9, 'GHz'],
  [1e6, 'MHz'],
  [1e3, 'kHz'],
  [1, 'Hz']
];
const LENGTH: Prefix[] = [
  [1e3, 'km'],
  [1, 'm'],
  [1e-2, 'cm'],
  [1e-3, 'mm'],
  [1e-6, 'µm'],
  [1e-9, 'nm'],
  [1e-12, 'pm'],
  [1e-15, 'fm']
];
const POWER: Prefix[] = [
  [1e9, 'GW'],
  [1e6, 'MW'],
  [1e3, 'kW'],
  [1, 'W'],
  [1e-3, 'mW'],
  [1e-6, 'µW'],
  [1e-9, 'nW'],
  [1e-12, 'pW']
];

/** Zahl mit höchstens `digits` gültigen Ziffern, ohne angehängte Nullen. */
export function shortNumber(value: number, digits = 3): string {
  if (!Number.isFinite(value) || value === 0) return formatLocaleNumber(value);
  const rounded = Number(value.toPrecision(digits));
  const decimals = Math.max(0, digits - 1 - Math.floor(Math.log10(Math.abs(rounded)) + 1e-9));
  return formatLocaleNumber(rounded, { maxFrac: decimals });
}

function withPrefix(value: number, prefixes: Prefix[], digits: number): string {
  // 999,96 kHz wird zu „1 MHz", nicht zu „1.000 kHz"
  const rounded = Number(value.toPrecision(digits));
  const [factor, unit] =
    prefixes.find(([limit]) => rounded >= limit * (1 - 1e-9)) ?? prefixes[prefixes.length - 1];
  return `${shortNumber(value / factor, digits)} ${unit}`;
}

export const shortFrequency = (hz: number, digits = 3) => withPrefix(hz, FREQUENCY, digits);
export const shortLength = (meters: number, digits = 3) => withPrefix(meters, LENGTH, digits);
export const shortPower = (watts: number, digits = 3) => withPrefix(watts, POWER, digits);

/** Frequenzbereich mit gemeinsamer Einheit: „88–108 MHz", „300 MHz – 3 GHz" */
export function shortFrequencyRange(fromHz: number, toHz: number, digits = 4): string {
  const [fromValue, fromUnit] = shortFrequency(fromHz, digits).split(' ');
  const [toValue, toUnit] = shortFrequency(toHz, digits).split(' ');
  if (fromUnit === toUnit) return `${fromValue}–${toValue} ${toUnit}`;
  return `${fromValue} ${fromUnit} – ${toValue} ${toUnit}`;
}
