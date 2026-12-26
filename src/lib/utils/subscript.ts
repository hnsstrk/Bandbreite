/**
 * Tiefgestellte Indizes in Formelzeichen.
 *
 * Kapiteltexte, Glossar und Rechner schreiben Formelzeichen mit Unterstrich
 * („P_r", „f_max", „N_e,max"). Diese Funktionen zerlegen sie für die Anzeige;
 * die Daten bleiben unverändert und damit durchsuchbar.
 *
 * Als Formelzeichen gilt **ein** Buchstabe (auch mit vorangestelltem Δ) oder
 * SNR, danach der Unterstrich und ein Index. Kennungen und Dateinamen haben
 * vor dem Unterstrich ein ganzes Wort oder danach noch einen Unterstrich oder
 * eine Endung und bleiben stehen: `max_range`, `BW_HZ`, `a_b_c`, `f_max.ts`.
 */

/** Textstück; `sub` ist der Index, der darauf folgt. */
export interface SubscriptPart {
  text: string;
  sub?: string;
}

const SYMBOL =
  /(?<![\p{L}\p{N}_#.-])(Δ?\p{L}|SNR)_([\p{L}\p{N}]+(?:,(?:max|min))?)(?![\p{L}\p{N}_]|\.\p{L})/gu;

/** HTML-Tags und ganze `<code>`-Elemente: darin wird nichts ersetzt. */
const MARKUP = /(<code\b[^>]*>[\s\S]*?<\/code>|<[^>]*>)/i;

/**
 * Zerlegt Klartext in Stücke mit Index.
 *
 * @example splitSubscripts('P_r = 5') // [{ text: 'P', sub: 'r' }, { text: ' = 5' }]
 */
export function splitSubscripts(text: string): SubscriptPart[] {
  const parts: SubscriptPart[] = [];
  let end = 0;
  for (const match of text.matchAll(SYMBOL)) {
    parts.push({ text: text.slice(end, match.index) + match[1], sub: match[2] });
    end = match.index + match[0].length;
  }
  if (end < text.length) parts.push({ text: text.slice(end) });
  return parts;
}

/**
 * Setzt Indizes in Inline-HTML aus dem Projektinhalt als `<sub>`.
 * Attribute und `<code>` bleiben unberührt.
 */
export function subscriptHtml(html: string): string {
  return html
    .split(MARKUP)
    .map((piece) => (piece.startsWith('<') ? piece : piece.replace(SYMBOL, '$1<sub>$2</sub>')))
    .join('');
}

/**
 * Fassung für `aria-label` und andere reine Texte: „P_r" → „P r".
 * Sonst liest die Sprachausgabe den Unterstrich mit.
 */
export function spokenSubscripts(text: string): string {
  return text.replace(SYMBOL, '$1 $2');
}
