/**
 * Anordnung der Kapitelblöcke im Zwölf-Spalten-Raster: Text links, Rand rechts,
 * Widgets und breite Tabellen über die volle Breite.
 */
import { describe, expect, it } from 'vitest';
import {
  isFullBlock,
  isSideTable,
  layoutBlocks,
  type ArticleBand
} from '$lib/components/knowledge/articleColumns';
import type { ArticleBlock, KnowledgeArticle, TableBlock } from '$lib/content/types';

const absatz: ArticleBlock = { type: 'paragraph', html: 'Wellenlänge und Frequenz. '.repeat(30) };
const liste: ArticleBlock = { type: 'list', items: ['Erstens', 'Zweitens'] };
const merksatz: ArticleBlock = { type: 'callout', tone: 'tip', title: 'Merke', html: 'Kurz.' };
const widget: ArticleBlock = { type: 'widget', id: 'doppler' };
const tabelle: TableBlock = {
  type: 'table',
  columns: ['Band', 'Bereich'],
  rows: [['VHF', '30–300 MHz']]
};
const breiteTabelle: TableBlock = {
  type: 'table',
  columns: ['A', 'B', 'C', 'D', 'E'],
  rows: [['1', '2', '3', '4', '5']]
};
const formel = (...symbols: string[]): ArticleBlock => ({
  type: 'formula',
  formula: 'c = f · λ',
  alt: 'c ist f mal Lambda',
  variables: symbols.map((symbol) => ({ symbol, meaning: `Größe ${symbol}` }))
});

const blocksOf = (band: ArticleBand) =>
  band.kind === 'full' ? [band.block] : [...band.text, ...band.side];

describe('Blocktypen', () => {
  it('nimmt Widgets und große Tabellen über die volle Breite', () => {
    expect(isFullBlock(widget)).toBe(true);
    expect(isFullBlock(breiteTabelle)).toBe(true);
    expect([absatz, liste, merksatz, tabelle, formel('c')].some(isFullBlock)).toBe(false);
  });

  it('misst Tabellen am sichtbaren Text, nicht an der Auszeichnung', () => {
    const link = `<a href="/${'x'.repeat(200)}/">VHF</a>`;
    expect(isSideTable({ ...tabelle, rows: [[link, '30–300 MHz']] })).toBe(true);
    expect(isSideTable({ ...tabelle, rows: [['x'.repeat(200), '30–300 MHz']] })).toBe(false);
  });

  it('stellt lange Tabellen nicht in den Rand', () => {
    const rows = Array.from({ length: 30 }, () => ['VHF', '30–300 MHz']);
    expect(isSideTable({ ...tabelle, rows })).toBe(false);
  });
});

describe('layoutBlocks', () => {
  it('kommt mit einer leeren Blockliste zurecht', () => {
    expect(layoutBlocks([])).toEqual([]);
  });

  it('stellt Fließtext in die Textspalte und kleine Tabellen in den Rand', () => {
    expect(layoutBlocks([absatz, tabelle, liste])).toEqual([
      { kind: 'grid', key: 0, text: [absatz, liste], side: [tabelle] }
    ]);
  });

  it('unterbricht das Raster für Widgets und behält die Reihenfolge', () => {
    const bands = layoutBlocks([absatz, widget, liste]);
    expect(bands.map((band) => band.kind)).toEqual(['grid', 'full', 'grid']);
    expect(bands.map((band) => band.key)).toEqual([0, 1, 2]);
    expect(bands.flatMap(blocksOf)).toEqual([absatz, widget, liste]);
  });

  it('sammelt Formelgrößen eines Bandes und nennt jede einmal', () => {
    const [band] = layoutBlocks([absatz, formel('c', 'f'), formel('f', 'λ')]);
    expect(band.kind).toBe('grid');
    if (band.kind !== 'grid') return;
    expect(band.text).toHaveLength(3);
    expect(band.side).toHaveLength(1);
    const [sizes] = band.side;
    expect(sizes.type === 'sizes' && sizes.variables.map((v) => v.symbol)).toEqual(['c', 'f', 'λ']);
  });

  it('stellt Merksätze in die kürzere Spalte', () => {
    expect(layoutBlocks([absatz, merksatz])[0]).toMatchObject({ side: [merksatz] });
    expect(layoutBlocks([merksatz, absatz])[0]).toMatchObject({ text: [merksatz, absatz] });
  });

  it('lässt die Textspalte nicht leer', () => {
    expect(layoutBlocks([tabelle])[0]).toMatchObject({ text: [tabelle], side: [] });
  });

  it('verliert in keinem Kapitel einen Block', () => {
    const modules = import.meta.glob('/src/lib/content/**/*.ts', { eager: true }) as Record<
      string,
      Record<string, unknown>
    >;
    const articles = Object.values(modules)
      .flatMap((module) => Object.values(module))
      .filter(
        (value): value is KnowledgeArticle =>
          typeof value === 'object' && value !== null && 'sections' in value
      );
    expect(articles.length).toBeGreaterThan(10);
    for (const { blocks, id } of articles.flatMap((article) => article.sections)) {
      const placed = layoutBlocks(blocks).flatMap(blocksOf);
      for (const block of blocks) {
        expect(
          placed.filter((entry) => entry === block),
          id
        ).toHaveLength(1);
      }
    }
  });
});
