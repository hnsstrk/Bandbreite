/**
 * Geteilte Widget-Links aus der Zeit vor der Neugestaltung (Stand September
 * 2026): Jede damalige Kennung führt auf ihrer damaligen Seite noch zum Widget,
 * entweder weil es dort steht oder über den Umweg `widgetDetour`.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import {
  WIDGET_PARAM,
  parseWidgetParam,
  widgetAnchorId,
  widgetDetour,
  widgetLocations
} from '$lib/data/widgets';
import { findNode } from '$lib/data/navigation';

const { goto, state } = vi.hoisted(() => ({
  goto: vi.fn(() => Promise.resolve()),
  state: { page: { url: new URL('https://example.org/') } }
}));
vi.mock('$app/navigation', () => ({ goto }));
vi.mock('$app/state', () => state);

/** Seite → Kennungen der Widgets, die dort standen. Nicht nachpflegen. */
const FORMER_WIDGETS: Record<string, string[]> = {
  '/wissen/grundlagen/em-wellen/': ['em-wave', 'polarization-loss', 'near-far-field'],
  '/wissen/grundlagen/dezibel/': ['log-linear', 'decibel'],
  '/wissen/grundlagen/leistung-und-pegel/': ['inverse-square', 'field-strength'],
  '/wissen/mathematik/': ['phasor', 'fourier-synthesis', 'decibel', 'propagation-sandbox'],
  '/wissen/wellenausbreitung/': [
    'wave-propagation-diagram',
    'propagation-sandbox',
    'fresnel',
    'two-ray',
    'attenuation-windows'
  ],
  '/wissen/wellenausbreitung/ionosphaere/': [
    'ionospheric-propagation',
    'ionosphere-day-night',
    'propagation-sandbox'
  ],
  '/wissen/radar/grundlagen/': ['radar-pulse', 'radar-range', 'rcs-comparison'],
  '/wissen/radar/verfahren/': ['doppler', 'blind-speed', 'fmcw', 'pulse-compression'],
  '/wissen/radar/sekundaerradar/': ['ssr-interrogation', 'mode-s-frame'],
  '/wissen/modulation/': ['modulation-visualizer', 'carson', 'constellation', 'ofdm'],
  '/wissen/antennen/': ['antenna-pattern', 'dipole-current', 'swr', 'parabolic-gain'],
  '/wissen/funktechnik/amateurfunk/': ['mode-bandwidth', 'amateur-band-openings'],
  '/wissen/funktechnik/notfrequenzen/': ['cospas-sarsat-chain'],
  '/wissen/funktechnik/funkdienste/': ['radio-service-flow'],
  '/wissen/funktechnik/rundfunk/': ['fm-multiplex', 'dab-sfn'],
  '/wissen/funktechnik/bos/': ['bos-alarm-chain'],
  '/wissen/funktechnik/flugfunk/': ['vor-radial'],
  '/wissen/funktechnik/satellitenfunk/': ['leo-pass'],
  '/wissen/funktechnik/mobilfunk/': ['cell-reuse', 'fdd-tdd'],
  '/wissen/funktechnik/seefunk/': ['maritime-duplex']
};

const formerLinks = Object.entries(FORMER_WIDGETS).flatMap(([path, ids]) =>
  ids.map((id) => ({ path, id }))
);

const locations = await widgetLocations();
const pageSources = import.meta.glob('/src/routes/wissen/**/+page.svelte', {
  query: '?raw',
  import: 'default',
  eager: true
}) as Record<string, string>;

/** Steht das Widget auf der Seite, als Inhaltsblock oder im Markup? */
function isOnPage(id: string, path: string): boolean {
  if (locations[id]?.includes(path)) return true;
  const source = pageSources[`/src/routes${path}+page.svelte`] ?? '';
  return source.includes(`widgetAnchorId('${id}')`) || source.includes(`<WidgetAnchor id="${id}"`);
}

describe('frühere Widget-Links', () => {
  it.each(formerLinks)('$path?w=$id führt zum Widget', ({ path, id }) => {
    expect(findNode(path)?.status, `Seite ${path}`).toBe('live');
    const url = new URL(`${path}?${WIDGET_PARAM}=${id}`, 'https://example.org');
    const current = parseWidgetParam(url.search);
    expect(current, 'Kennung unbekannt').not.toBeNull();
    if (isOnPage(current!, path)) return;

    const detour = widgetDetour(url);
    expect(detour, 'kein Umweg').not.toBeNull();
    const target = new URL(detour!, url);
    expect(target.searchParams.get(WIDGET_PARAM)).toBe(id);
    expect(isOnPage(current!, target.pathname), `${current} fehlt auf ${target.pathname}`).toBe(
      true
    );
  });
});

describe('widgetDetour', () => {
  const at = (path: string) => widgetDetour(new URL(path, 'https://example.org'));

  it('führt ins Stammkapitel und behält die Suchparameter', () => {
    expect(at('/wissen/mathematik/?w=decibel')).toBe('/wissen/grundlagen/dezibel/?w=decibel');
    expect(at('/wissen/mathematik/?a=1&w=decibel')).toBe(
      '/wissen/grundlagen/dezibel/?a=1&w=decibel'
    );
  });

  it('löst frühere Kennungen auf', () => {
    expect(at('/wissen/mathematik/?w=rcs-comparison')).toBe(
      '/wissen/radar/grundlagen/?w=rcs-comparison'
    );
  });

  it('bleibt am Ziel, bei unbekannter und bei fehlender Kennung stehen', () => {
    expect(at('/wissen/grundlagen/dezibel/?w=decibel')).toBeNull();
    expect(at('/wissen/mathematik/?w=gibt-es-nicht')).toBeNull();
    expect(at('/wissen/mathematik/')).toBeNull();
  });
});

describe('ArticleLayout', () => {
  // Der erste Import übersetzt alle Widgets und dauert unter Last länger als ein Test darf.
  beforeAll(async () => {
    await import('$lib/components/knowledge/ArticleLayout.svelte');
  }, 60_000);

  let app: Record<string, unknown> | undefined;

  beforeEach(() => {
    // jsdom kennt weder `CSS.escape` noch `matchMedia`; die Kennungen brauchen kein Escaping.
    vi.stubGlobal('CSS', { escape: (value: string) => value });
    window.matchMedia ??= vi.fn(() => ({ matches: true })) as unknown as typeof window.matchMedia;
    goto.mockClear();
  });

  afterEach(() => {
    if (app) void unmount(app);
    app = undefined;
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  async function open(path: string, present?: string) {
    state.page.url = new URL(path, 'https://example.org');
    const { default: ArticleLayout } =
      await import('$lib/components/knowledge/ArticleLayout.svelte');
    const { createRawSnippet } = await import('svelte');
    const children = createRawSnippet(() => ({
      render: () => `<div ${present ? `id="${widgetAnchorId(present)}"` : ''}></div>`
    }));
    Element.prototype.scrollIntoView ??= () => {};
    app = mount(ArticleLayout, {
      target: document.body,
      props: { title: 'Kapitel', href: state.page.url.pathname, children }
    });
    flushSync();
  }

  it('leitet weiter, wenn das Widget auf der Seite fehlt', async () => {
    await open('/wissen/mathematik/?w=decibel');
    expect(goto).toHaveBeenCalledExactlyOnceWith('/wissen/grundlagen/dezibel/?w=decibel', {
      replaceState: true
    });
  });

  it('bleibt, wenn das Widget auf der Seite steht', async () => {
    await open('/wissen/mathematik/?w=propagation-sandbox', 'propagation-sandbox');
    expect(goto).not.toHaveBeenCalled();
  });

  it('bleibt bei unbekannter Kennung', async () => {
    await open('/wissen/mathematik/?w=gibt-es-nicht');
    expect(goto).not.toHaveBeenCalled();
  });
});
