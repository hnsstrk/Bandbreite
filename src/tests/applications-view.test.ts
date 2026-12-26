/** Funkanwendungen: gemeinsame Leistungsachse, Suche, Sortierung, Ausschnitt und Lage der Balken. */
import { scaleLog } from 'd3-scale';
import { flushSync } from 'svelte';
import { describe, expect, it } from 'vitest';
import {
  barSpan,
  coveredBars,
  placeBars,
  targetsAt
} from '$lib/components/applications/applicationLayout';
import {
  CATEGORIES,
  ENTRIES,
  POWER_DOMAIN,
  bandNames,
  isInWindow,
  matchesQuery,
  readPower,
  shortNames,
  sortEntries,
  toEntries
} from '$lib/components/applications/applicationModel';
import { factsOf, powerSentence } from '$lib/components/applications/applicationText';
import { ApplicationView, FULL_WINDOW } from '$lib/components/applications/applicationView.svelte';
import { placeLabels } from '$lib/components/plot/labels';
import { ALL_APPLICATIONS, type RFApplication } from '$lib/data/applications';

const entry = (id: string) => {
  const found = ENTRIES.find((candidate) => candidate.id === id);
  if (!found) throw new Error(`Eintrag ${id} fehlt im Datensatz`);
  return found;
};

const sample = (power: RFApplication['power'], extra: Partial<RFApplication> = {}) =>
  toEntries([
    {
      id: 'probe',
      name: 'Sample',
      nameDE: 'Probe',
      minHz: 1e8,
      maxHz: 1.1e8,
      category: 'ism',
      description: '',
      descriptionDE: '',
      power,
      ...extra
    }
  ])[0];

describe('Leistung auf der gemeinsamen Achse', () => {
  const erp = { value: 100, unit: 'W', stage: 'radiated', reference: 'ERP', context: '' } as const;

  it('rechnet ERP mit 2,15 dB in EIRP um und behält den hinterlegten Wert', () => {
    const reading = readPower(erp);
    expect(10 * Math.log10(reading.watt / 100)).toBeCloseTo(2.15, 6);
    expect(reading).toMatchObject({ label: 'EIRP', original: '100 W ERP', kind: 'radiated' });
  });

  it('lässt EMRP ohne Zuschlag', () => {
    expect(readPower({ ...erp, reference: 'EMRP' })).toMatchObject({ watt: 100, label: 'EMRP' });
  });

  it('nennt PEP und Spitze', () => {
    const base = { value: 1, unit: 'kW', stage: 'transmitter', context: '' } as const;
    expect(readPower({ ...base, measure: 'PEP' }).label).toBe('am Sender, PEP');
    expect(readPower({ ...base, measure: 'peak' }).label).toBe('am Sender, Spitze');
  });

  it('gibt Nahfeld, Eingangsleistung und fehlender Leistung keinen Punkt', () => {
    expect(sample({ typical: erp }).plotted).toBe(true);
    expect(sample({ typical: erp }, { nearField: true }).plotted).toBe(false);
    expect(sample({ typical: { ...erp, reference: undefined, stage: 'input' } }).plotted).toBe(
      false
    );
    expect(sample({ max: erp }).plotted).toBe(false);
    expect(sample(undefined).plotted).toBe(false);
  });

  it('fasst jeden Punkt des Datensatzes', () => {
    for (const { plotted, typical } of ENTRIES) {
      if (!plotted) continue;
      expect(typical!.watt).toBeGreaterThanOrEqual(POWER_DOMAIN[0]);
      expect(typical!.watt).toBeLessThanOrEqual(POWER_DOMAIN[1]);
    }
  });
});

describe('Namen und Angaben', () => {
  it('behält den Zusatz nur, wenn er zwei Einträge unterscheidet', () => {
    expect(shortNames(['Radar (L-Band)', 'Radar (S-Band)', 'NDB (Funkfeuer)'])).toEqual([
      'Radar L-Band',
      'Radar S-Band',
      'NDB'
    ]);
  });

  it('gibt jedem Eintrag einen eigenen kurzen Namen', () => {
    expect(new Set(ENTRIES.map(({ shortName }) => shortName)).size).toBe(ENTRIES.length);
  });

  it('zeigt jede hinterlegte Angabe in den Einzelheiten', () => {
    for (const item of ENTRIES) {
      const text = factsOf(item)
        .map(([, value]) => value)
        .join('\n');
      const { app } = item;
      for (const value of [
        app.descriptionDE,
        app.notes,
        app.standard,
        app.quelle,
        app.power?.notes,
        app.power?.typical?.context,
        app.power?.max?.context
      ]) {
        if (value) expect(text).toContain(value);
      }
    }
  });

  it('nennt bei ERP beide Werte', () => {
    const { typical } = sample({
      typical: { value: 50, unit: 'W', stage: 'radiated', reference: 'ERP', context: 'Regel' }
    });
    expect(powerSentence(typical!)).toBe(
      '82 W EIRP (49,1 dBm). Hinterlegt: 50 W ERP, umgerechnet mit +2,15 dB. Regel'
    );
  });

  it('ordnet WLAN 2,4 GHz dem ITU-Band UHF und dem IEEE-Band S zu', () => {
    expect(bandNames(entry('wifi-2g'))).toEqual({ itu: ['UHF'], ieee: ['S'] });
  });
});

describe('Suche, Filter und Sortierung', () => {
  it('findet Kennung, Norm, Kategorie und englischen Namen, in jeder Wortfolge', () => {
    const wlan = entry('wifi-2g');
    expect(matchesQuery(wlan, 'wifi-2g')).toBe(true);
    expect(matchesQuery(wlan, 'GHz wlan')).toBe(true);
    expect(matchesQuery(wlan, wlan.app.standard!)).toBe(true);
    expect(matchesQuery(wlan, 'zzzzz')).toBe(false);
    expect(ENTRIES.every((item) => matchesQuery(item, ''))).toBe(true);
  });

  it('trifft überlappende Ausschnitte', () => {
    expect(isInWindow(entry('wifi-2g'), [2.45e9, 5e9])).toBe(true);
    expect(isInWindow(entry('wifi-2g'), [5e9, 6e9])).toBe(false);
  });

  it('zählt jede Kategorie', () => {
    expect(CATEGORIES.reduce((sum, { count }) => sum + count, 0)).toBe(ALL_APPLICATIONS.length);
  });

  it('trennt beim Sortieren nach Leistung die Arten und stellt Fehlendes ans Ende', () => {
    for (const descending of [true, false]) {
      const sorted = sortEntries(ENTRIES, { key: 'typical', descending });
      const kinds = sorted.map(({ plotted, typical }) => (plotted ? typical!.kind : 'none'));
      expect([...new Set(kinds)]).toEqual(['radiated', 'transmitter', 'none']);
      expect(kinds.lastIndexOf('radiated')).toBeLessThan(kinds.indexOf('transmitter'));
      expect(kinds.lastIndexOf('transmitter')).toBeLessThan(kinds.indexOf('none'));
      const watts = sorted.slice(0, kinds.indexOf('transmitter')).map((e) => e.typical!.watt);
      expect(watts).toEqual([...watts].sort((a, b) => (descending ? b - a : a - b)));
    }
  });

  it('lässt die Ausgangsliste unverändert', () => {
    const copy = [...ENTRIES];
    sortEntries(ENTRIES, { key: 'name', descending: true });
    expect(ENTRIES).toEqual(copy);
  });
});

describe('ApplicationView', () => {
  const open = (search: string) => {
    const view = new ApplicationView();
    view.readUrl(new URLSearchParams(search));
    flushSync();
    return view;
  };

  it('wählt über ?id= und ?q=<Kennung>, sonst sucht ?q=', () => {
    expect(open('id=fm-broadcast').selected?.id).toBe('fm-broadcast');
    expect(open('q=fm-broadcast')).toMatchObject({ selectedId: 'fm-broadcast', query: '' });
    expect(open('q=Radar')).toMatchObject({ selectedId: null, query: 'Radar' });
  });

  it('holt eine Auswahl aus der Adresse ins Bild', () => {
    for (const { id } of ENTRIES) {
      const view = open(`id=${id}`);
      expect(isInWindow(view.selected!, view.shown)).toBe(true);
    }
  });

  it('setzt den Ausschnitt aus ?von=&bis= und filtert die Liste darauf', () => {
    const view = open('von=87.5e6&bis=108e6');
    expect(view.onlyWindow).toBe(true);
    expect(view.shown[0]).toBeLessThanOrEqual(87.5e6);
    expect(view.shown[1]).toBeGreaterThanOrEqual(108e6);
    expect(Math.log10(view.shown[1] / view.shown[0])).toBeCloseTo(0.6, 6);
    expect(view.inList.every((item) => isInWindow(item, view.shown))).toBe(true);
    expect(open('von=108e6&bis=87e6').onlyWindow).toBe(false);
  });

  it('verschiebt den Ausschnitt höchstens bis zum Rand', () => {
    const view = open('');
    for (let i = 0; i < 20; i++) view.shift(1);
    expect(view.shown[1]).toBeCloseTo(FULL_WINDOW[1], -3);
    for (let i = 0; i < 40; i++) view.shift(-1);
    expect(view.shown[0]).toBeCloseTo(FULL_WINDOW[0], 6);
  });

  it('hebt höchstens drei Kategorien hervor, jede behält ihren Platz', () => {
    const view = open('');
    view.toggleCategory('amateur');
    expect(view.highlighted).toEqual(['broadcast', 'mobile', 'amateur']);
    view.toggleCategory('broadcast');
    view.toggleCategory('ism');
    expect(view.highlighted).toEqual(['ism', 'mobile', 'amateur']);
  });

  it('lässt eine Leistungsart immer an und Einträge ohne typischen Wert stehen', () => {
    const view = open('');
    view.toggleClass('radiated');
    expect(view.classes).toEqual({ radiated: false, transmitter: true });
    expect(view.inList).toContain(entry('ism-13m'));
    view.toggleClass('transmitter');
    expect(view.classes).toEqual({ radiated: true, transmitter: false });
  });

  it('erreicht mit den Pfeiltasten jeden Eintrag im Bild', () => {
    const view = open('');
    const seen = new Set<string>();
    for (let i = 0; i < view.inPlot.length; i++) {
      view.step(1);
      seen.add(view.selectedId!);
    }
    expect(seen.size).toBe(view.inPlot.length);
    view.step(1);
    view.step(-1);
    expect(seen.has(view.selectedId!)).toBe(true);
  });

  it('geht mit jedem Klick durch einen Stapel', () => {
    const view = open('');
    const stack = ['wifi-2g', 'gsm-900', 'lte-800'].map(entry);
    const seen = new Set<string>();
    for (let i = 0; i < stack.length; i++) {
      view.selectFrom(stack);
      seen.add(view.selectedId!);
    }
    expect(seen.size).toBe(3);
  });

  it('zeigt die Auswahl in der Liste, auch wenn ein Filter sie ausblendet', () => {
    const view = open('q=Radar');
    view.select('fm-broadcast');
    view.revealInList();
    expect(view.inList).toContain(entry('fm-broadcast'));
  });
});

describe('Lage der Balken', () => {
  const x = scaleLog([1e5, 1e11], [0, 1200]);
  const y = scaleLog(POWER_DOMAIN, [600, 0]);

  it('zeichnet schmale Bereiche mindestens 8 px breit', () => {
    const [x0, x1] = barSpan(entry('ham-15m'), x);
    expect(x1 - x0).toBeCloseTo(8, 6);
  });

  it('legt jeden Balken genau auf seinen Wert, schmale über breite', () => {
    const bars = placeBars(
      ENTRIES.filter(({ plotted }) => plotted),
      x,
      y
    );
    for (const { entry: item, y: middle } of bars) expect(middle).toBe(y(item.typical!.watt));
    const widths = bars.map(({ x0, x1 }) => Math.round(x1 - x0));
    expect(widths).toEqual([...widths].sort((a, b) => b - a));
  });

  it('nennt nur Balken verdeckt, von denen nichts zu sehen ist', () => {
    const bar = (id: string, x0: number, x1: number, middle = 100) => ({
      entry: entry(id),
      x0,
      x1,
      y: middle
    });
    const wide = bar('wifi-2g', 0, 40);
    expect(coveredBars([wide, bar('ism-2400', 0, 40)])).toEqual([wide.entry]);
    expect(coveredBars([wide, bar('ism-2400', 10, 20)])).toEqual([]);
    expect(coveredBars([wide, bar('ism-2400', 0, 40, 104)])).toEqual([]);
    expect(coveredBars([wide, bar('ism-2400', 0, 20), bar('gsm-900', 20, 40)])).toEqual([
      wide.entry
    ]);
  });

  it('nennt am Zeiger den nächsten Balken und was am selben Fleck liegt', () => {
    const box = (id: string, x0: number) => ({ id, x0, x1: x0 + 10, y0: 0, y1: 8 });
    const targets = [box('a', 0), box('b', 20), box('c', 20)];
    expect(targetsAt({ x: 17, y: 4 }, targets)).toEqual(['b', 'c']);
    expect(targetsAt({ x: 15, y: 40 }, targets)).toEqual([]);
  });

  it('setzt den Namen neben das Ende eines breiten Balkens', () => {
    const { placed } = placeLabels([{ id: 'a', x: 200, y: 100, text: 'UKW', halfWidth: 80 }], {
      bounds: { x0: 0, y0: 0, x1: 600, y1: 300 }
    });
    expect(placed[0].x).toBeGreaterThan(280);
    expect(placed[0].leader).toBeUndefined();
  });
});
