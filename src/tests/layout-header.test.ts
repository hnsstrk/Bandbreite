/**
 * Kopfbereich ohne DOM-Rahmen: offenes Blatt, Pfeiltasten, zweite Zeile und
 * die Abschnitte der Seite (`src/lib/components/layout/`).
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { HeaderSheets, focusLeaves, sheetKeydown } from '$lib/components/layout/headerLogic.svelte';
import { areaCurrent, entriesOf, sectionRow } from '$lib/components/layout/navRows';
import { readSections } from '$lib/components/layout/pageSections.svelte';
import { NAV_AREAS, findNodeById, flattenNav } from '$lib/data/navigation';
import { LEARNING_PATHS, LEARNING_PATHS_HREF, learningPathHref } from '$lib/data/learningPaths';

const press = (key: string) => new KeyboardEvent('keydown', { key, cancelable: true });

describe('sheetKeydown', () => {
  let links: HTMLElement[];

  beforeEach(() => {
    document.body.innerHTML = ['a', 'b', 'c']
      .map((id) => `<a id="${id}" href="/${id}/">${id}</a>`)
      .join('');
    links = Array.from(document.querySelectorAll('a'));
  });

  it('wandert mit Pfeil ab und auf zyklisch durch alle Einträge', () => {
    links[0].focus();
    expect(sheetKeydown(press('ArrowDown'), links)).toBe(true);
    expect(document.activeElement?.id).toBe('b');
    links[2].focus();
    sheetKeydown(press('ArrowDown'), links);
    expect(document.activeElement?.id).toBe('a');
    sheetKeydown(press('ArrowUp'), links);
    expect(document.activeElement?.id).toBe('c');
  });

  it('springt mit Pos1 und Ende an die Ränder', () => {
    links[1].focus();
    sheetKeydown(press('Home'), links);
    expect(document.activeElement?.id).toBe('a');
    sheetKeydown(press('End'), links);
    expect(document.activeElement?.id).toBe('c');
  });

  it('lässt unbekannte Tasten und leere Blätter unangetastet', () => {
    const event = press('a');
    expect(sheetKeydown(event, links)).toBe(false);
    expect(event.defaultPrevented).toBe(false);
    expect(sheetKeydown(press('ArrowDown'), [])).toBe(false);
  });
});

describe('HeaderSheets', () => {
  let trigger: HTMLButtonElement;

  beforeEach(() => {
    document.body.innerHTML = '<button id="schalter"></button><button id="anderer"></button>';
    trigger = document.querySelector('#schalter')!;
  });

  it('hält höchstens ein Blatt offen', () => {
    const sheets = new HeaderSheets();
    sheets.toggle('seiten', trigger);
    sheets.toggle('abschnitte', trigger);
    expect(sheets.open).toBe('abschnitte');
    sheets.toggle('abschnitte', trigger);
    expect(sheets.open).toBeNull();
  });

  it('gibt den Fokus nur auf Wunsch an den Schalter zurück', () => {
    const other = document.querySelector<HTMLElement>('#anderer')!;
    const sheets = new HeaderSheets();
    sheets.toggle('seiten', trigger);
    other.focus();
    sheets.close();
    expect(document.activeElement).toBe(other);
    sheets.toggle('seiten', trigger);
    sheets.close(true);
    expect(document.activeElement).toBe(trigger);
  });

  it('erkennt, wann der Fokus den Bereich verlässt', () => {
    document.body.innerHTML = '<div id="b"><i></i></div><p></p>';
    const area = document.querySelector<HTMLElement>('#b');
    expect(focusLeaves(area, document.querySelector('i'))).toBe(false);
    expect(focusLeaves(area, document.querySelector('p'))).toBe(true);
    expect(focusLeaves(area, null)).toBe(false);
  });
});

describe('Zweite Kopfzeile', () => {
  it('zeigt auf Ebene 2 die Seiten des Bereichs', () => {
    const row = sectionRow('/rechner/fspl/');
    expect(row?.owner.id).toBe('rechner');
    expect(row?.chapter).toBeUndefined();
    expect(row?.current?.id).toBe('rechner.fspl');
  });

  it('ordnet Seiten nach dem Baum ein, nicht nach der Adresse', () => {
    expect(sectionRow('/konverter/frequenz/')?.area.id).toBe('rechner');
    expect(sectionRow('/wissen/mathematik/')?.area.id).toBe('datenbanken');
    expect(areaCurrent(findNodeById('datenbanken')!, '/wissen/glossar/')).toBe('true');
    expect(areaCurrent(findNodeById('wissen')!, '/wissen/glossar/')).toBeUndefined();
  });

  it('zeigt auf Ebene 3 die Seiten des Kapitels samt Kapitelwechsel', () => {
    const row = sectionRow('/wissen/radar/verfahren/');
    expect(row?.chapter?.id).toBe('wissen.radar');
    expect(row?.entries.map((entry) => entry.id)).toContain('wissen.radar.verfahren');
    expect(row?.chapters.map((entry) => entry.id)).toContain('wissen.antennen');
  });

  it('kennt die Lernpfade, die nicht im Baum stehen', () => {
    const row = sectionRow(learningPathHref(LEARNING_PATHS[0].id));
    expect(row?.owner.href).toBe(LEARNING_PATHS_HREF);
    expect(row?.current?.label).toBe(LEARNING_PATHS[0].title);
  });

  it('entfällt auf Start, Suche, Spektrum und Fußseiten', () => {
    for (const path of ['/', '/suche/', '/spektrum/', '/service/quellen/', '/service/sitemap/']) {
      expect(sectionRow(path), path).toBeNull();
    }
  });

  it('erreicht jede Seite eines Bereichs über Zeile 2 oder die Tafel', () => {
    const reached = new Set<string>();
    const visit = (nodes: typeof NAV_AREAS) =>
      nodes.forEach((node) => {
        reached.add(node.href);
        visit(entriesOf(node));
      });
    visit(NAV_AREAS);
    for (const node of flattenNav(NAV_AREAS)) expect(reached.has(node.href), node.href).toBe(true);
  });
});

describe('readSections', () => {
  it('liest h2 mit eigener Kennung, ohne Sprunglink und erzeugte Kennungen', () => {
    document.body.innerHTML = `
      <h2 id="eins">Eins <a href="#eins">#</a></h2>
      <h2>Ohne</h2><h2 id="s12">Erzeugt</h2><h3 id="drei">Drei</h3>
      <h2 id="verwandte-themen">Verwandte Themen</h2>`;
    expect(readSections(document.body)).toEqual([{ id: 'eins', label: 'Eins' }]);
  });
});
