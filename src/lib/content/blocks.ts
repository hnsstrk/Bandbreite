/**
 * Kurzschreibweisen für Kapitel, die ihre Texte als Absatzlisten halten und
 * zwischen eigenen Widgets im Markup stehen (Antennen, Modulation).
 */
import type { ArticleBlock, CalloutBlock, FormulaBlockData } from './types';

/** Absätze als Blöcke. */
export const paragraphs = (texts: readonly string[]): ArticleBlock[] =>
  texts.map((html) => ({ type: 'paragraph', html }));

/** Formel aus einer Formelsammlung als Block. */
export const formula = (entry: Omit<FormulaBlockData, 'type'>): ArticleBlock => ({
  type: 'formula',
  ...entry
});

/** Merksatz als Block. */
export const callout = (
  tone: CalloutBlock['tone'],
  title: string,
  html: string,
  source?: string
): ArticleBlock => ({ type: 'callout', tone, title, html, source });
