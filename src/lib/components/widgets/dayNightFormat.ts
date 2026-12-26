/** Beschriftungen des Tagesgangs: Uhrzeit und Zehnerpotenz. */
import { formatFixed } from '$lib/utils/formatting';

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** 14,5 wird zu „14:30 Uhr"; auf ganze Minuten gerundet. */
export function clockLabel(hour: number): string {
  const minutes = Math.round(hour * 60);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)} Uhr`;
}

/** 1e11 wird zu „10¹¹", mit einer Nachkommastelle zu „1,0 · 10¹¹". Nur für Werte ab 1. */
export function powerOfTen(value: number, decimals?: number): string {
  const [mantissa, exponent] = value.toExponential(decimals ?? 0).split('e+');
  const power = `10${[...exponent].map((digit) => SUPERSCRIPT[Number(digit)]).join('')}`;
  return decimals === undefined ? power : `${formatFixed(Number(mantissa), decimals)} · ${power}`;
}
