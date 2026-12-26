/**
 * Anordnung der Kapitelblöcke im Zwölf-Spalten-Raster: Fließtext links
 * (sieben Spalten), Nebenangaben rechts (fünf), Widgets und breite Tabellen
 * über alle zwölf.
 *
 * Die Zuordnung folgt allein aus Typ und Größe der Blöcke — die Kapiteltexte
 * kennen das Raster nicht:
 *
 * - Absätze, Listen, Formeln, Begriffslisten und Fragen stehen im Text.
 * - Formelzeichen und kleine Tabellen stehen im Rand.
 * - Merksätze gehen in die Spalte, die an dieser Stelle kürzer ist.
 * - Widgets, große Tabellen und Kartenreihen unterbrechen das Raster.
 */
import type { ArticleBlock, FormulaVariable, TableBlock } from '$lib/content/types';

/** Eintrag der Randspalte: Formelgrößen eines Bandes oder ein ganzer Block. */
export type SideItem = { type: 'sizes'; variables: FormulaVariable[] } | ArticleBlock;

/** Waagerechter Streifen eines Abschnitts. */
export type ArticleBand =
  | { kind: 'full'; key: number; block: ArticleBlock }
  | { kind: 'grid'; key: number; text: ArticleBlock[]; side: SideItem[] };

/** Höchstmaße einer Tabelle für die Randspalte (Zeilen, Zeichen je Zeile). */
const SIDE_TABLE_ROWS = 13;
const SIDE_TABLE_CHARS_3 = 130;
const SIDE_TABLE_CHARS_4 = 80;

/** Ab so vielen Karten lohnt sich die volle Breite. */
const FULL_CARDS = 3;

/** Grobe Zeichenzahl je Zeile und Höhen in Pixeln zum Abwägen der Spalten. */
const TEXT_CHARS = 105;
const SIDE_CHARS = 72;
const LINE_PX = 24;
const ROW_PX = 33;
const GAP_PX = 14;

const textLength = (html: string) => html.replace(/<[^>]*>/g, '').length;

const linesPx = (html: string, chars: number) =>
  Math.ceil(textLength(html) / chars) * LINE_PX + GAP_PX;

/** Summe der längsten Zelle jeder Spalte. */
function tableChars(table: TableBlock): number {
  return table.columns.reduce(
    (sum, head, column) =>
      sum + Math.max(textLength(head), ...table.rows.map((row) => textLength(row[column] ?? ''))),
    0
  );
}

/** Passt die Tabelle in die Randspalte? */
export function isSideTable(table: TableBlock): boolean {
  if (table.rows.length > SIDE_TABLE_ROWS) return false;
  const chars = tableChars(table);
  if (table.columns.length <= 3) return chars <= SIDE_TABLE_CHARS_3;
  return table.columns.length === 4 && chars <= SIDE_TABLE_CHARS_4;
}

/** Unterbricht der Block das Raster und nimmt alle zwölf Spalten? */
export function isFullBlock(block: ArticleBlock): boolean {
  if (block.type === 'widget') return true;
  if (block.type === 'table') return !isSideTable(block);
  return block.type === 'cards' && block.items.length >= FULL_CARDS;
}

/** Geschätzte Höhe eines Blocks in der Textspalte. */
function textHeight(block: ArticleBlock): number {
  switch (block.type) {
    case 'paragraph':
      return linesPx(block.html, TEXT_CHARS);
    case 'list':
      return block.items.reduce((sum, item) => sum + linesPx(item, TEXT_CHARS) - GAP_PX / 2, 0);
    case 'definitions':
      return block.items.reduce((sum, item) => sum + linesPx(item.description, SIDE_CHARS), 0);
    case 'callout':
      return LINE_PX + linesPx(block.html, TEXT_CHARS);
    case 'cards':
      return block.items.reduce((sum, item) => sum + linesPx(item.html ?? '', SIDE_CHARS), 0);
    default:
      return LINE_PX + GAP_PX;
  }
}

/** Formelzeichen, die im selben Band schon erklärt sind, nicht wiederholen. */
function mergeVariables(known: FormulaVariable[], added: FormulaVariable[]): FormulaVariable[] {
  const isKnown = (entry: FormulaVariable) =>
    known.some((other) => other.symbol === entry.symbol && other.meaning === entry.meaning);
  return [...known, ...added.filter((entry) => !isKnown(entry))];
}

/** Ordnet zusammenhängende Blöcke ohne Vollbreite auf Text und Rand an. */
function gridBand(key: number, blocks: readonly ArticleBlock[]): ArticleBand {
  const text: ArticleBlock[] = [];
  const side: SideItem[] = [];
  let sizes: { type: 'sizes'; variables: FormulaVariable[] } | undefined;
  let textPx = 0;
  let sidePx = 0;

  for (const block of blocks) {
    if (block.type === 'table') {
      side.push(block);
      sidePx += (block.rows.length + 2) * ROW_PX;
      continue;
    }
    if (block.type === 'callout' && sidePx < textPx) {
      side.push(block);
      sidePx += LINE_PX + linesPx(block.html, SIDE_CHARS);
      continue;
    }
    text.push(block);
    textPx += textHeight(block);

    if (block.type === 'formula' && block.variables?.length) {
      const before = sizes?.variables.length ?? 0;
      if (!sizes) side.push((sizes = { type: 'sizes', variables: [] }));
      sizes.variables = mergeVariables(sizes.variables, block.variables);
      sidePx += (sizes.variables.length - before) * ROW_PX;
    }
  }

  // Ohne Text bliebe die linke Spalte leer; dann stehen die Tabellen dort.
  if (text.length === 0) return { kind: 'grid', key, text: [...blocks], side: [] };
  return { kind: 'grid', key, text, side };
}

/** Zerlegt die Blöcke eines Abschnitts in Streifen des Rasters. */
export function layoutBlocks(blocks: readonly ArticleBlock[]): ArticleBand[] {
  const bands: ArticleBand[] = [];
  let start = 0;

  const flush = (end: number) => {
    if (end > start) bands.push(gridBand(start, blocks.slice(start, end)));
  };

  blocks.forEach((block, index) => {
    if (!isFullBlock(block)) return;
    flush(index);
    bands.push({ kind: 'full', key: index, block });
    start = index + 1;
  });
  flush(blocks.length);

  return bands;
}
