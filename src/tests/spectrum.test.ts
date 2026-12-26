/** Spektrum: Reihen und Nachschlagen, Ausschnitt, Anordnung und Treffer im Diagramm. */
import { describe, expect, it } from 'vitest';
import { scaleLog } from 'd3-scale';
import { laneLayout } from '$lib/components/plot';
import { figureRows, hintFor, hitAt } from '$lib/components/spectrum/figureLayout';
import {
  FULL_DOMAIN,
  IEEE_ROW,
  ITU_ROW,
  MICROWAVES,
  NATO_ROW,
  PROPAGATION_SPANS,
  RADIATION,
  REGIONS,
  SERVICES,
  START_PRESET,
  WINDOW_PRESETS,
  bandHeading,
  bandList,
  bandsAt,
  mainBand,
  photonEnergyText,
  rangeText
} from '$lib/components/spectrum/spectrumData';
import {
  MIN_DECADES,
  SpectrumView,
  zoomAround
} from '$lib/components/spectrum/spectrumView.svelte';
import { placeRegionNames, stripLayout } from '$lib/components/spectrum/stripLayout';

const decades = ([from, to]: readonly [number, number]) => Math.log10(to / from);

describe('Reihen des Spektrums', () => {
  it.each([
    ['Übersicht', REGIONS],
    ['Strahlung', RADIATION]
  ])('%s deckt das ganze Spektrum ohne Lücke und Überlappung ab', (_name, row) => {
    expect(row[0].from).toBe(FULL_DOMAIN[0]);
    expect(row[row.length - 1].to).toBe(FULL_DOMAIN[1]);
    for (let i = 1; i < row.length; i++) expect(row[i].from, row[i].id).toBe(row[i - 1].to);
  });

  it('führt die Millimeterwellen in der IEEE-Reihe bis 300 GHz', () => {
    expect(IEEE_ROW[IEEE_ROW.length - 1]).toMatchObject({ name: 'mm', from: 110e9, to: 300e9 });
  });

  it('nennt ITU-Bänder mit deutschem Namen und NATO A ohne 0 Hz', () => {
    expect(ITU_ROW.find(({ name }) => name === 'VHF')?.title).toBe('VHF · Ultrakurzwelle');
    expect(ITU_ROW.every(({ title }) => !title.endsWith('· '))).toBe(true);
    expect(NATO_ROW[0].detail).toBe('bis 250 MHz');
    expect(rangeText(8e9, 12e9)).toBe('8–12 GHz');
  });

  it('fasst gleiche Ausbreitung benachbarter Bänder zusammen', () => {
    for (let i = 1; i < PROPAGATION_SPANS.length; i++) {
      expect(PROPAGATION_SPANS[i].mode).not.toBe(PROPAGATION_SPANS[i - 1].mode);
      expect(PROPAGATION_SPANS[i].from).toBe(PROPAGATION_SPANS[i - 1].to);
    }
  });

  it('hält Dienste mit gleichem Kurznamen über die Region auseinander', () => {
    expect(SERVICES.filter(({ name }) => name.includes('Region')).length).toBeGreaterThan(1);
  });
});

describe('Nachschlagen', () => {
  it('ordnet eine Bandgrenze dem oberen Band zu', () => {
    expect(bandsAt(30e6).itu?.name).toBe('VHF');
    expect(bandsAt(1e9).ieee?.name).toBe('L');
    expect(bandsAt(FULL_DOMAIN[1]).radiation?.id).toBe('em-gamma');
  });

  it('listet alle Einteilungen und Dienste einer Frequenz', () => {
    expect(bandList(100e6).map(({ system }) => system)).toEqual([
      'ieee',
      'itu',
      'nato',
      'radiation',
      'service'
    ]);
  });

  it('nennt die Radiowellen mit ihrem ganzen Bereich, auch bei den Mikrowellen', () => {
    const radiation = (hz: number) =>
      bandList(hz)
        .filter(({ system }) => system === 'radiation')
        .map(({ title, from, to }) => [title, from, to]);
    const radio = ['Radiowellen', 3, 300e9];
    expect(radiation(100e6)).toEqual([radio]);
    expect(radiation(2.4e9)).toEqual([['Mikrowellen', 300e6, 300e9], radio]);
    expect(radiation(1e12)).toHaveLength(1);
  });

  it('nimmt IEEE vor ITU vor NATO vor der Strahlungsart', () => {
    expect(mainBand(10e9, null)?.id).toBe(bandsAt(10e9).ieee?.id);
    expect(mainBand(1e6, null)?.system).toBe('itu');
    expect(mainBand(5e14, null)?.id).toBe('em-visible');
  });

  it('bleibt bei der gewählten Einteilung, auch wenn die Frequenz weiterwandert', () => {
    const choice = { system: 'nato', id: bandsAt(100e6).nato!.id } as const;
    expect(mainBand(100e6, choice)?.name).toBe('A');
    expect(mainBand(10e9, choice)?.name).toBe('J');
    expect(mainBand(5e14, choice)?.system).toBe('radiation');
  });

  it('lässt einen gewählten Dienst los, sobald die Frequenz ihn verlässt', () => {
    const service = bandsAt(100e6).services[0];
    const choice = { system: 'service', id: service.id } as const;
    expect(mainBand(100e6, choice)?.id).toBe(service.id);
    expect(mainBand(10e9, choice)?.system).toBe('ieee');
  });

  it('bildet Überschriften je Einteilung', () => {
    expect(bandHeading(bandsAt(10e9).ieee!)).toBe('X-Band');
    expect(bandHeading(bandsAt(10e9).nato!)).toBe('NATO-Band J');
    expect(bandHeading(bandsAt(200e9).ieee!)).toBe('Millimeterwellen');
  });

  // E = h · f / e = 4,135667696e-15 eV·s · f (CODATA 2018, exakt)
  it('nennt die Photonenenergie mit passendem Vorsatz', () => {
    expect(photonEnergyText(6e14)).toBe('2,48 eV');
    expect(photonEnergyText(300e9)).toBe('1,24 meV');
    expect(photonEnergyText(3e18)).toBe('12,4 keV');
  });
});

describe('SpectrumView', () => {
  const wide = () => {
    const view = new SpectrumView();
    view.plotWidth = 1300;
    return view;
  };

  it('startet mit der Vorgabe, in der alle Funkbänder stehen', () => {
    const view = wide();
    expect(view.shown).toEqual(START_PRESET.window);
    expect(view.presetId).toBe(START_PRESET.id);
  });

  it.each(WINDOW_PRESETS)('zeigt „$label" innerhalb des Spektrums', ({ id, window }) => {
    const view = wide();
    view.selectPreset(id, 100e6);
    expect(view.shown).toEqual(window);
    expect(window[0]).toBeGreaterThanOrEqual(FULL_DOMAIN[0]);
    expect(window[1]).toBeLessThanOrEqual(FULL_DOMAIN[1]);
  });

  it('bleibt beim Verschieben der Frequenz im Bild stehen und folgt erst danach', () => {
    const view = wide();
    const before = view.shown;
    view.follow(10e9);
    expect(view.shown).toBe(before);
    view.follow(5e14);
    expect(view.isVisible(5e14)).toBe(true);
    expect(view.presetId).toBeNull();
    expect(decades(view.shown)).toBeCloseTo(decades(before), 9);
  });

  it('kürzt eng um einen festen Punkt: Ziehen im Bild verschiebt den Ausschnitt nicht', () => {
    const view = new SpectrumView();
    view.plotWidth = 290;
    view.follow(100e6);
    const before = [...view.shown];
    expect(decades(view.shown)).toBeLessThan(2.7);
    view.follow(before[1] * 0.9);
    expect(view.shown).toEqual(before);
    view.follow(before[1] * 2);
    expect(view.isVisible(before[1] * 2)).toBe(true);
    // Die Vorgabe umfasst die Frequenz weiterhin.
    expect(view.presetId).toBe(START_PRESET.id);
  });

  it('zoomt bis zu den Grenzen und sperrt dann den Knopf', () => {
    const view = wide();
    for (let i = 0; i < 20 && view.canZoomIn; i++) view.zoomIn(100e6);
    expect(view.canZoomIn).toBe(false);
    expect(decades(view.shown)).toBeCloseTo(MIN_DECADES, 6);
    expect(view.isVisible(100e6)).toBe(true);
    for (let i = 0; i < 20 && view.canZoomOut; i++) view.zoomOut(100e6);
    expect(view.canZoomOut).toBe(false);
    expect(view.shown[0]).toBeGreaterThanOrEqual(FULL_DOMAIN[0] * (1 - 1e-9));
  });

  it('hält beim Zoomen den Arbeitspunkt an seiner Stelle', () => {
    const [from, to] = zoomAround([1e6, 1e10], 2, 1e7);
    expect(Math.log10(1e7 / from) / 2).toBeCloseTo(0.25, 9);
    expect(decades([from, to])).toBeCloseTo(2, 9);
  });

  it('schaltet Reihen einzeln', () => {
    const view = wide();
    view.toggleRow('nato');
    expect(view.rows).toEqual({ itu: true, ieee: true, nato: false, service: true });
  });
});

describe('Anordnung im Diagramm', () => {
  const all = { itu: true, ieee: true, nato: true, service: true };
  const systems = (shown: [number, number], rows = all) =>
    figureRows(0, shown, rows, false, 0).rows.map(({ system }) => system);

  it('zeigt nur Reihen mit Bändern im Ausschnitt', () => {
    expect(systems([3e6, 300e9])).toEqual(['ieee', 'itu', 'nato']);
    expect(systems([3e12, 3e15])).toEqual(['radiation']);
    expect(systems([3e6, 300e9], { ...all, ieee: false })).toEqual(['itu', 'nato']);
  });

  it('stapelt ohne Überlappung, die Ausbreitung direkt unter ITU', () => {
    const { rows, propagationY, bottom } = figureRows(100, [3e6, 1e13], all, false, 60);
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i].y).toBeGreaterThan(rows[i - 1].y + rows[i - 1].height);
    }
    expect(propagationY).toBeGreaterThan(rows[2].y + rows[2].height);
    expect(propagationY).toBeLessThan(rows[3].y);
    expect(bottom).toBeGreaterThan(rows[rows.length - 1].y + 60);
  });

  it('trifft Bänder und Dienste, Dienste auch auf ihrem Namen', () => {
    const scale = scaleLog([3e6, 300e9], [92, 1400]);
    const lanes = laneLayout(SERVICES, scale, 7);
    const figure = figureRows(0, [3e6, 300e9], all, false, lanes.height);
    const at = (px: number, py: number) =>
      hitAt({ x: px, y: py }, scale.invert(px), figure, lanes, SERVICES, (name) => name.length * 6);

    const [ieee] = figure.rows;
    expect(at(scale(100e6), ieee.y + 5)).toMatchObject({
      service: false,
      band: { system: 'ieee', name: 'VHF' }
    });

    const bar = lanes.bars.find(({ labelX, x1 }) => labelX !== undefined && labelX > x1)!;
    const y =
      figure.servicesY +
      bar.lane * (lanes.height / (Math.max(...lanes.bars.map((b) => b.lane)) + 1)) +
      6;
    expect(at(bar.labelX! + 8, y)).toMatchObject({ service: true, band: { id: bar.item.id } });
    expect(at(scale(100e6), -5)).toBeNull();
  });

  it('nennt im Hinweis Grenzen, Ausbreitung und Vorbehalt', () => {
    const vhf = hintFor({ band: ITU_ROW.find(({ name }) => name === 'VHF')!, service: false }, 1e8);
    expect(vhf.title).toBe('ITU VHF · Ultrakurzwelle');
    expect(vhf.lines).toContain('30–300 MHz');
    expect(vhf.lines).toContain('Sichtverbindung');
    const natoN = NATO_ROW.find(({ name }) => name === 'N')!;
    expect(hintFor({ band: natoN, service: false }, 1.5e11).lines).toContain(
      'Grenzen nicht amtlich gesichert'
    );
    expect(hintFor(null, 1e8)).toEqual({ title: '100 MHz · 3 m', lines: [] });
  });
});

describe('Übersichtsstreifen', () => {
  it('braucht eng weniger Höhe', () => {
    expect(stripLayout(true).bottom).toBeLessThan(stripLayout(false).bottom);
    expect(MICROWAVES.to).toBe(300e9);
  });

  it('setzt Namen nur ohne Berührung mit Nachbarn und Linien', () => {
    const measure = (text: string) => text.length * 6;
    const names = [
      { name: 'Eins', at: 50 },
      { name: 'Zwei', at: 60 },
      { name: 'Drei', at: 200 }
    ];
    expect(placeRegionNames(names, measure, [0, 300]).map(({ name }) => name)).toEqual([
      'Eins',
      'Drei'
    ]);
    expect(placeRegionNames(names, measure, [0, 300], [200]).map(({ name }) => name)).toEqual([
      'Eins'
    ]);
  });
});
