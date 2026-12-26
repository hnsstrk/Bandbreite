/**
 * Startseite unter „/": Bereiche aus dem Navigationsbaum, Suchfeld und
 * Spektrumstreifen.
 */

import { describe, it, expect } from 'vitest';
import { scaleLog } from 'd3-scale';
import { flushSync, mount, unmount, type Component } from 'svelte';
import PortalAreas from '$lib/components/portal/PortalAreas.svelte';
import PortalLearningPaths from '$lib/components/portal/PortalLearningPaths.svelte';
import { MAX_HITS, portalHits } from '$lib/components/portal/portalSearch';
import {
  EXAMPLES,
  ITU_ROW,
  MICROWAVES,
  REGIONS,
  STRIP_DOMAIN,
  placeExamples,
  placeRegionNames,
  spectrumHref
} from '$lib/components/portal/portalSpectrum';
import applications from '$lib/data/applications.json';
import { LEARNING_PATHS, learningPathHref } from '$lib/data/learningPaths';
import { NAV_AREAS, findNode, getHubChildren } from '$lib/data/navigation';
import { getRelatedTopics } from '$lib/data/relations';

/** Routen- und Metadatendateien, von Vite eingesammelt. */
const ROUTE_FILES = new Set([
  ...Object.keys(import.meta.glob('/src/routes/**/+page.svelte')),
  ...Object.keys(import.meta.glob('/src/routes/**/+page.ts'))
]);

function linksOf(component: Component): string[] {
  const target = document.createElement('div');
  const app = mount(component, { target });
  flushSync();
  const links = Array.from(target.querySelectorAll('a'), (link) => link.getAttribute('href') ?? '');
  unmount(app);
  return links;
}

describe('Portalseite', () => {
  it('hat Route und Metadaten-Lader', () => {
    expect(ROUTE_FILES.has('/src/routes/+page.svelte')).toBe(true);
    expect(ROUTE_FILES.has('/src/routes/+page.ts')).toBe(true);
  });

  it('ist als lebender Knoten „Start" registriert', () => {
    const node = findNode('/');
    expect(node?.id).toBe('start');
    expect(node?.status).toBe('live');
  });

  it('verweist auf mindestens drei lebende Seiten', () => {
    const topics = getRelatedTopics('/');
    expect(topics.length).toBeGreaterThanOrEqual(3);
    expect(topics.every((topic) => topic.node.status === 'live')).toBe(true);
  });
});

describe('Bereiche', () => {
  const links = linksOf(PortalAreas);

  it('nennt jede Seite der zweiten Ebene genau einmal, die Lernpfade ausgenommen', () => {
    const pages = NAV_AREAS.flatMap((area) => getHubChildren(area.href)).map((node) => node.href);
    const expected = pages.filter((href) => href !== '/wissen/lernpfade/');
    for (const href of expected) {
      expect(
        links.filter((link) => link === href),
        href
      ).toHaveLength(1);
    }
  });

  it('verlinkt nur vorhandene Seiten mit Schrägstrich am Ende', () => {
    for (const href of links) {
      expect(href.endsWith('/'), href).toBe(true);
      expect(findNode(href), href).toBeDefined();
    }
  });

  it('führt zu allen Lernpfaden', () => {
    const paths = linksOf(PortalLearningPaths);
    for (const path of LEARNING_PATHS) expect(paths).toContain(learningPathHref(path.id));
  });
});

describe('Suchfeld', () => {
  it('bleibt bei leerer Eingabe leer', () => {
    expect(portalHits('  ')).toEqual([]);
    expect(portalHits('xyzqxyzq')).toEqual([]);
  });

  it('führt bei einer Frequenz zuerst ins Spektrum', () => {
    const [first] = portalHits('2,4 GHz');
    expect(first.href).toBe('/spektrum/?f=2400000000');
  });

  it('begrenzt die Treffer und endet mit dem Weg zur Suchseite', () => {
    const hits = portalHits('radar');
    expect(hits.length).toBeLessThanOrEqual(MAX_HITS + 1);
    expect(hits.at(-1)?.href).toBe('/suche/?q=radar');
    expect(new Set(hits.map((hit) => hit.id)).size).toBe(hits.length);
  });
});

describe('Spektrumstreifen', () => {
  const position = scaleLog().domain(STRIP_DOMAIN).range([92, 1400]);
  const measure = (text: string) => text.length * 7;

  it('deckt den Bereich lückenlos ab', () => {
    expect(REGIONS[0].from).toBe(STRIP_DOMAIN[0]);
    expect(REGIONS.at(-1)?.to).toBe(STRIP_DOMAIN[1]);
    REGIONS.slice(1).forEach((region, i) => expect(region.from).toBe(REGIONS[i].to));
    expect(MICROWAVES.to).toBeLessThanOrEqual(REGIONS[0].to);
    ITU_ROW.slice(1).forEach((band, i) => expect(band.from).toBe(ITU_ROW[i].to));
  });

  it('setzt jede Beispielmarke in den Bereich ihres Datensatzes', () => {
    const entries = Object.values(applications)
      .flat()
      .filter((entry) => typeof entry === 'object' && entry !== null && 'id' in entry) as {
      id: string;
      minHz: number;
      maxHz: number;
    }[];
    for (const { name, hz, source } of EXAMPLES) {
      if (!source) continue;
      const entry = entries.find(({ id }) => id === source);
      expect(entry, name).toBeDefined();
      expect(hz, name).toBeGreaterThanOrEqual(entry!.minHz);
      expect(hz, name).toBeLessThanOrEqual(entry!.maxHz);
    }
  });

  it('hält Beispielnamen in den Grenzen und ohne Berührung', () => {
    const placed = placeExamples(EXAMPLES, position, measure, [92, 1400], 3);
    expect(placed).toHaveLength(EXAMPLES.length);
    for (const a of placed) {
      expect(a.textX).toBeGreaterThanOrEqual(92);
      expect(a.textX + a.textWidth).toBeLessThanOrEqual(1400);
      for (const b of placed) {
        if (a === b || a.row !== b.row) continue;
        expect(a.textX + a.textWidth <= b.textX || b.textX + b.textWidth <= a.textX).toBe(true);
      }
    }
  });

  it('lässt weg, was nicht passt, die wichtigsten zuerst', () => {
    const narrow = scaleLog().domain(STRIP_DOMAIN).range([34, 362]);
    const placed = placeExamples(EXAMPLES, narrow, measure, [34, 362], 2);
    expect(placed.length).toBeLessThan(EXAMPLES.length);
    expect(placed[0].name).toBe('WLAN');
    const names = [
      { name: 'Mikrowellen', at: 180 },
      { name: 'Verdeckt', at: 190 },
      { name: 'Gamma', at: 360 }
    ];
    const below = placeRegionNames(names, measure, [34, 362]);
    expect(below.map(({ name }) => name)).toEqual(['Mikrowellen', 'Gamma']);
    expect(below[1].x + measure('Gamma')).toBeLessThanOrEqual(362);
  });

  it('verlinkt ins Spektrum mit der Frequenz in Hertz', () => {
    expect(spectrumHref(77.5e3)).toBe('/spektrum/?f=77500');
  });
});
