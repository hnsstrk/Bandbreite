import { describe, it, expect } from 'vitest';
import { MODULATION_SCHEMES } from '$lib/data/constants';
import {
  activePresetId,
  type PresetChip
} from '$lib/components/calculators/presetChipsLogic.svelte';
import {
  FSPL_PARAMS,
  pickDistanceUnit,
  pickFrequencyUnit
} from '$lib/components/calculators/fspl.svelte';
import {
  RCS_PRESETS,
  RADAR_FREQUENCY_PRESETS,
  RADAR_PARAMS
} from '$lib/components/calculators/radarRange.svelte';
import {
  CAPACITY_PARAMS,
  SHANNON_CURVE,
  achievableModulation,
  practicalDataRate,
  shannonLimitDb
} from '$lib/components/calculators/channelCapacity.svelte';
import {
  CHART_MEDIA,
  MEDIA,
  PRACTICAL_DEPTH_FACTOR,
  SEAWATER_EXAMPLES,
  SKIN_PARAMS,
  generateDepthCurve,
  mediumForConductivity
} from '$lib/components/calculators/skinDepth.svelte';
import {
  FRESNEL_PARAMS,
  clampObstaclePosition,
  generateFresnelEllipse
} from '$lib/components/calculators/fresnelZone.svelte';
import {
  LINK_BUDGET_PARAMS,
  LINK_PRESETS,
  isFreeSpaceModelValid,
  presetDistanceM,
  presetFrequencyHz,
  presetParams
} from '$lib/components/calculators/linkBudget.svelte';
import {
  chainLevelSteps,
  levelDomain,
  levelGroups,
  linkLevelSteps,
  signedDb
} from '$lib/components/charts/levelPlan';
import {
  ATTENUATION_SERIES,
  attenuationLines,
  visibleSeries
} from '$lib/components/charts/attenuationChartData';
import { formatAttenuation } from '$lib/utils/formatting';
import { FSPL_SERIES, generateFsplCurve } from '$lib/components/charts/fsplChartData';
import {
  calculateFSPL,
  calculateSkinDepth,
  calculateSpectralEfficiency,
  frequencyToWavelength
} from '$lib/utils/calculations';

// ---------------------------------------------------------------------------
// Preset-Chips: der Doppelaktiv-Bug
// ---------------------------------------------------------------------------

describe('activePresetId', () => {
  const chips: PresetChip[] = [
    { id: 'car', label: 'PKW', value: 100 },
    { id: 'airliner', label: 'Verkehrsflugzeug', value: 100 },
    { id: 'human', label: 'Mensch', value: 1 }
  ];

  it('markiert bei gleichem Wert nur einen einzigen Chip', () => {
    const active = chips.filter((chip) => activePresetId(chips, 100, null) === chip.id);
    expect(active).toHaveLength(1);
  });

  it('bevorzugt den zuletzt bewusst gewählten Chip', () => {
    expect(activePresetId(chips, 100, 'airliner')).toBe('airliner');
    expect(activePresetId(chips, 100, 'car')).toBe('car');
  });

  it('ignoriert eine gemerkte ID, deren Wert nicht mehr passt', () => {
    expect(activePresetId(chips, 1, 'car')).toBe('human');
  });

  it('liefert null, wenn kein Chip passt', () => {
    expect(activePresetId(chips, 42, null)).toBeNull();
  });

  it('Radarquerschnitt: PKW und Verkehrsflugzeug teilen sich 100 m²', () => {
    const sameValue = RCS_PRESETS.filter((preset) => preset.value === 100);
    expect(sameValue.length).toBeGreaterThan(1);
    const active = RCS_PRESETS.filter(
      (preset) => activePresetId(RCS_PRESETS, 100, null) === preset.id
    );
    expect(active).toHaveLength(1);
  });

  it('alle Preset-Listen haben eindeutige IDs', () => {
    for (const list of [RCS_PRESETS, RADAR_FREQUENCY_PRESETS]) {
      const ids = list.map((preset) => preset.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});

// ---------------------------------------------------------------------------
// FSPL
// ---------------------------------------------------------------------------

describe('FSPL-Rechner', () => {
  it('wählt die lesbare Frequenzeinheit', () => {
    expect(pickFrequencyUnit(2.4e9)).toBe('GHz');
    expect(pickFrequencyUnit(868e6)).toBe('MHz');
    expect(pickFrequencyUnit(77500)).toBe('kHz');
    expect(pickFrequencyUnit(50)).toBe('Hz');
    expect(pickFrequencyUnit(3e12)).toBe('THz');
  });

  it('wählt die lesbare Distanzeinheit', () => {
    expect(pickDistanceUnit(100)).toBe('m');
    expect(pickDistanceUnit(5000)).toBe('km');
  });

  it('hält die Standardwerte innerhalb der eigenen Grenzen', () => {
    expect(FSPL_PARAMS.f.default).toBeGreaterThanOrEqual(FSPL_PARAMS.f.min);
    expect(FSPL_PARAMS.f.default).toBeLessThanOrEqual(FSPL_PARAMS.f.max);
    expect(FSPL_PARAMS.d.default).toBeGreaterThanOrEqual(FSPL_PARAMS.d.min);
    expect(FSPL_PARAMS.d.default).toBeLessThanOrEqual(FSPL_PARAMS.d.max);
  });

  it('behält das bekannte Ergebnis: 2,4 GHz über 100 m ≈ 80 dB', () => {
    expect(calculateFSPL(100, 2.4e9)).toBeCloseTo(80.05, 1);
  });
});

describe('fsplChartData', () => {
  it('erzeugt monoton steigende Kurvenpunkte', () => {
    const points = generateFsplCurve(2.4e9);
    expect(points.length).toBeGreaterThan(10);
    for (let i = 1; i < points.length; i++) {
      expect(points[i].distance).toBeGreaterThan(points[i - 1].distance);
      expect(points[i].fspl).toBeGreaterThan(points[i - 1].fspl);
    }
  });

  it('liefert für ungültige Frequenzen eine leere Kurve', () => {
    expect(generateFsplCurve(0)).toEqual([]);
    expect(generateFsplCurve(Number.NaN)).toEqual([]);
  });

  it('färbt die geordneten Frequenzen mit Blaustufen aus Tokens, jede anders', () => {
    for (const series of FSPL_SERIES) {
      expect(series.color).toMatch(/var\(--color-step-\d\)/);
      expect(series.color).not.toContain('#');
    }
    expect(new Set(FSPL_SERIES.map((series) => series.color)).size).toBe(FSPL_SERIES.length);
  });
});

// ---------------------------------------------------------------------------
// Radar
// ---------------------------------------------------------------------------

describe('Radar-Rechner', () => {
  it('hält alle Standardwerte innerhalb ihrer Grenzen', () => {
    for (const [key, spec] of Object.entries(RADAR_PARAMS)) {
      expect(spec.default, key).toBeGreaterThanOrEqual(spec.min);
      expect(spec.default, key).toBeLessThanOrEqual(spec.max);
    }
  });

  it('übernimmt jeden Eintrag der RCS-Referenztabelle', () => {
    expect(RCS_PRESETS.length).toBeGreaterThanOrEqual(12);
    for (const preset of RCS_PRESETS) {
      expect(preset.value).toBeGreaterThan(0);
      expect(preset.label.length).toBeGreaterThan(0);
    }
  });
});

// ---------------------------------------------------------------------------
// Kanalkapazität
// ---------------------------------------------------------------------------

describe('Kanalkapazität', () => {
  it('wählt die höchste tragfähige Modulationsart', () => {
    expect(achievableModulation(5)).toBeNull();
    expect(achievableModulation(7)?.name).toBe('BPSK');
    expect(achievableModulation(20)?.name).toBe('16-QAM');
    expect(achievableModulation(50)?.name).toBe('1024-QAM');
  });

  it('rechnet die praktische Datenrate aus Bandbreite und bit/Symbol', () => {
    const qpsk = MODULATION_SCHEMES.find((entry) => entry.name === 'QPSK');
    expect(qpsk).toBeDefined();
    // 20 MHz / 1,25 · 2 bit · 0,8 = 25,6 Mbit/s
    expect(practicalDataRate(20e6, qpsk!)).toBeCloseTo(25.6e6, -3);
  });

  it('liefert bei Bandbreite null keine Datenrate', () => {
    expect(practicalDataRate(0, MODULATION_SCHEMES[0])).toBe(0);
  });

  it('die Shannon-Kennlinie steigt monoton', () => {
    for (let i = 1; i < SHANNON_CURVE.length; i++) {
      expect(SHANNON_CURVE[i].capacity).toBeGreaterThan(SHANNON_CURVE[i - 1].capacity);
    }
  });

  it('nennt die Shannon-Grenze als Umkehrung der Kennlinie', () => {
    // 1 bit/s/Hz braucht SNR 1, also 0 dB; 10 bit/s/Hz brauchen 30,1 dB.
    expect(shannonLimitDb(1)).toBeCloseTo(0, 9);
    expect(shannonLimitDb(10)).toBeCloseTo(30.1, 1);
    expect(calculateSpectralEfficiency(shannonLimitDb(6))).toBeCloseTo(6, 9);
  });

  it('jede Modulation liegt jenseits der Shannon-Grenze', () => {
    for (const scheme of MODULATION_SCHEMES) {
      expect(scheme.requiredSnrDb, scheme.name).toBeGreaterThan(
        shannonLimitDb(scheme.bitsPerSymbol)
      );
    }
  });

  it('hält die Standardwerte innerhalb ihrer Grenzen', () => {
    expect(CAPACITY_PARAMS.b.default).toBeGreaterThanOrEqual(CAPACITY_PARAMS.b.min);
    expect(CAPACITY_PARAMS.snr.default).toBeLessThanOrEqual(CAPACITY_PARAMS.snr.max);
  });
});

// ---------------------------------------------------------------------------
// Skin-Tiefe
// ---------------------------------------------------------------------------

describe('Skin-Tiefe', () => {
  it('findet das Medium zu einer Leitfähigkeit', () => {
    expect(mediumForConductivity(4)?.id).toBe('seawater');
    expect(mediumForConductivity(0.123)).toBeNull();
  });

  it('schließt Metalle von der Kennliniendarstellung aus', () => {
    expect(CHART_MEDIA.map((medium) => medium.id)).not.toContain('copper');
    expect(MEDIA.map((medium) => medium.id)).toContain('copper');
  });

  it('erzeugt eine fallende Kennlinie über der Frequenz', () => {
    const points = generateDepthCurve(4);
    expect(points.length).toBeGreaterThan(10);
    for (let i = 1; i < points.length; i++) {
      expect(points[i].depth).toBeLessThan(points[i - 1].depth);
    }
  });

  it('nutzt Serien-Tokens für alle Medien', () => {
    for (const medium of MEDIA) {
      expect(medium.color).toMatch(/^var\(--color-series-\d\)$/);
    }
  });

  it('hält den Standardwert im Bereich', () => {
    expect(SKIN_PARAMS.sigma.default).toBeGreaterThanOrEqual(SKIN_PARAMS.sigma.min);
  });

  it('rechnet die Seewasser-Beispiele statt sie abzuschreiben', () => {
    const byFrequency = Object.fromEntries(
      SEAWATER_EXAMPLES.map((example) => [
        example.frequencyHz,
        calculateSkinDepth(example.frequencyHz, example.conductivity)
      ])
    );
    // 76 Hz in Seewasser: rund 29 m — nicht 46 m, das gilt für 30 Hz.
    expect(byFrequency[76]).toBeCloseTo(28.9, 0);
    expect(byFrequency[30]).toBeCloseTo(45.9, 0);
    expect(byFrequency[76] * PRACTICAL_DEPTH_FACTOR).toBeCloseTo(72.2, 0);
  });
});

// ---------------------------------------------------------------------------
// Fresnel
// ---------------------------------------------------------------------------

describe('Fresnel-Zone', () => {
  it('hält das Hindernis im Inneren der Strecke', () => {
    expect(clampObstaclePosition(0, 10000)).toBe(10);
    expect(clampObstaclePosition(10000, 10000)).toBe(9990);
    expect(clampObstaclePosition(5000, 10000)).toBe(5000);
  });

  it('funktioniert auch bei sehr kurzen Strecken', () => {
    const position = clampObstaclePosition(50, 10);
    expect(position).toBeGreaterThanOrEqual(0);
    expect(position).toBeLessThanOrEqual(10);
  });

  it('erzeugt eine geschlossene, symmetrische Kontur', () => {
    const lambda = frequencyToWavelength(5.8e9);
    const points = generateFresnelEllipse(lambda, 10000, 1);
    expect(points).toHaveLength(202);
    expect(points[0].y).toBeCloseTo(0, 6);
    // obere und untere Hälfte spiegeln sich
    const mid = points[50];
    const mirrored = points[201 - 50];
    expect(mirrored.y).toBeCloseTo(-mid.y, 6);
  });

  it('skaliert die 60-Prozent-Kontur proportional', () => {
    const lambda = frequencyToWavelength(5.8e9);
    const full = generateFresnelEllipse(lambda, 10000, 1);
    const scaled = generateFresnelEllipse(lambda, 10000, 1, 0.6);
    expect(scaled[50].y).toBeCloseTo(full[50].y * 0.6, 6);
  });

  it('liefert bei ungültiger Strecke eine leere Kontur', () => {
    expect(generateFresnelEllipse(0.05, 0, 1)).toEqual([]);
  });

  it('hält die Standardwerte innerhalb ihrer Grenzen', () => {
    expect(FRESNEL_PARAMS.o.default).toBeLessThanOrEqual(FRESNEL_PARAMS.d.default);
  });
});

// ---------------------------------------------------------------------------
// Streckenbilanz und Wasserfall
// ---------------------------------------------------------------------------

const SAMPLE_BUDGET = {
  txPowerDbm: 20,
  txAntennaGainDbi: 2,
  txCableLossDb: 1,
  eirpDbm: 21,
  fsplDb: 100,
  atmosphericLossDb: 0,
  miscLossDb: 0,
  totalPathLossDb: 100,
  rxAntennaGainDbi: 2,
  rxCableLossDb: 1,
  receivedPowerDbm: -78,
  rxSensitivityDbm: -90,
  linkMarginDb: 12,
  fadingMarginDb: 10,
  systemMarginDb: 2,
  linkViable: true
};

describe('Pegelplan', () => {
  it('baut die Stufenfolge ohne vernachlässigbare Beiträge: Kabel vor Antenne', () => {
    const steps = linkLevelSteps(SAMPLE_BUDGET);
    expect(steps.map((step) => step.id)).toEqual([
      'tx-power',
      'tx-cable',
      'tx-antenna',
      'fspl',
      'rx-antenna',
      'rx-cable'
    ]);
  });

  it('nimmt Atmosphäre und sonstige Verluste auf, sobald sie zählen', () => {
    const steps = linkLevelSteps({ ...SAMPLE_BUDGET, atmosphericLossDb: 3, miscLossDb: 2 });
    expect(steps.map((step) => step.id)).toContain('atmosphere');
    expect(steps.map((step) => step.id)).toContain('misc');
  });

  it('führt den Pegel Stufe für Stufe bis zur Empfangsleistung', () => {
    const steps = linkLevelSteps(SAMPLE_BUDGET);
    expect(steps.map((step) => step.level)).toEqual([20, 19, 21, -79, -77, -78]);
    expect(steps[2].note).toBe('EIRP');
    expect(steps[2].level).toBe(SAMPLE_BUDGET.eirpDbm);
  });

  it('endet auch dann beim Empfangspegel, wenn ein kleiner Beitrag entfällt', () => {
    const steps = linkLevelSteps({
      ...SAMPLE_BUDGET,
      atmosphericLossDb: 0.05,
      receivedPowerDbm: -78.05
    });
    expect(steps.map((step) => step.id)).not.toContain('atmosphere');
    expect(steps[steps.length - 1].level).toBe(-78.05);
  });

  it('beschriftet Gewinne und Verluste mit Vorzeichen', () => {
    expect(signedDb(-1)).toBe('−1,0');
    expect(signedDb(2)).toBe('+2,0');
    expect(signedDb(0)).toBe('0,0');
    expect(signedDb(0.04)).toBe('0,0');
  });

  it('schließt die Schwellen in den Achsenbereich ein', () => {
    expect(levelDomain(linkLevelSteps(SAMPLE_BUDGET), [-90, -80])).toEqual([-90, 21]);
    const [min, max] = levelDomain([], []);
    expect(max).toBeGreaterThan(min);
    const [low, high] = levelDomain([], [-90]);
    expect(high).toBeGreaterThan(low);
  });

  it('fasst die Stufen zu Sender, Strecke und Empfänger zusammen', () => {
    expect(levelGroups(linkLevelSteps(SAMPLE_BUDGET))).toEqual([
      { name: 'Sender', from: 0, to: 3 },
      { name: 'Strecke', from: 3, to: 4 },
      { name: 'Empfänger', from: 4, to: 6 }
    ]);
  });

  it('zeichnet eine freie Kette mit demselben Modell', () => {
    const steps = chainLevelSteps([
      { id: 'a', label: 'Sender', db: 20 },
      { id: 'b', label: 'Kabel', db: -3 }
    ]);
    expect(steps.map((step) => [step.db, step.level])).toEqual([
      [null, 20],
      [-3, 17]
    ]);
    expect(levelGroups(steps)).toEqual([]);
  });
});

describe('Link-Budget-Presets', () => {
  it('rechnet Distanz und Frequenz jedes Presets in Basiseinheiten um', () => {
    for (const preset of LINK_PRESETS) {
      expect(presetDistanceM(preset)).toBeGreaterThan(0);
      expect(presetFrequencyHz(preset)).toBeGreaterThan(1e6);
    }
  });

  // Durchführungsbeschluss (EU) 2025/105: 100 mW EIRP bei 2400–2483,5 MHz
  it('überschreitet bei 2,4 GHz die EU-Grenze von 20 dBm EIRP nicht', () => {
    const { pt, gt, lt } = LINK_BUDGET_PARAMS;
    expect(pt.default + gt.default - lt.default).toBeLessThanOrEqual(20);
    for (const preset of LINK_PRESETS.filter((p) => presetFrequencyHz(p) === 2.4e9)) {
      expect(preset.txPower + preset.txGain - preset.txLoss, preset.name).toBeLessThanOrEqual(20);
    }
  });

  it('setzt mit jeder Vorgabe sonstige Verluste und Atmosphäre zurück', () => {
    for (const preset of LINK_PRESETS) {
      const params = presetParams(preset);
      expect(Object.keys(params).sort()).toEqual(Object.keys(LINK_BUDGET_PARAMS).sort());
      expect(params.misc).toBe(0);
      expect(params.atm).toBe(false);
      expect(params.path).toBe(preset.name === 'Satellitenlink' ? 'earth-space' : 'terrestrial');
    }
  });

  it('trifft unterhalb einer Wellenlänge keine Aussage', () => {
    // λ bei 1 MHz: 299,792458 m
    expect(isFreeSpaceModelValid(299, 1e6)).toBe(false);
    expect(isFreeSpaceModelValid(300, 1e6)).toBe(true);
    expect(isFreeSpaceModelValid(0, 1e6)).toBe(false);
  });

  it('hält alle numerischen Standardwerte innerhalb ihrer Grenzen', () => {
    for (const [key, spec] of Object.entries(LINK_BUDGET_PARAMS)) {
      if (typeof spec.default !== 'number') continue;
      const numeric = spec as { default: number; min: number; max: number };
      expect(numeric.default, key).toBeGreaterThanOrEqual(numeric.min);
      expect(numeric.default, key).toBeLessThanOrEqual(numeric.max);
    }
  });
});

// ---------------------------------------------------------------------------
// Dämpfungsdiagramm
// ---------------------------------------------------------------------------

describe('attenuationChartData', () => {
  const dry = {
    temperatureK: 288.15,
    pressureHpa: 1013.25,
    waterVaporDensity: 7.5,
    rainRateMmH: 0,
    fogDensityGM3: 0,
    snowRateMmH: 0,
    polarization: 'horizontal' as const,
    elevationAngleDeg: 0
  };

  it('beschreibt alle sieben Kurven mit Farbtokens', () => {
    expect(ATTENUATION_SERIES).toHaveLength(7);
    for (const series of ATTENUATION_SERIES) {
      expect(series.color).toMatch(/^var\(--color-[\w-]+\)$/);
    }
  });

  it('zeigt Niederschlag nur, wenn er eingestellt ist', () => {
    const ids = (rainRateMmH: number) =>
      visibleSeries({ ...dry, rainRateMmH }).map((series) => series.id);
    expect(ids(0)).toEqual(['oxygen', 'waterVapor', 'total']);
    expect(ids(25)).toEqual(['oxygen', 'waterVapor', 'rain', 'totalAll']);
  });

  it('lässt Werte unter der Achse weg, statt sie an den Rand zu klemmen', () => {
    const water = attenuationLines(dry).find((line) => line.id === 'waterVapor')!;
    expect(water.points[0].y).toBeNaN();
    expect(water.points.some((point) => point.y === 0.001)).toBe(false);
  });

  it('liest den richtigen Wert aus einem Datenpunkt', () => {
    const point = {
      frequencyGHz: 60,
      oxygen: 15,
      waterVapor: 0.2,
      total: 15.2,
      rain: 1,
      fog: 0.5,
      snow: 0.1,
      totalAll: 16.8
    };
    const byId = Object.fromEntries(ATTENUATION_SERIES.map((s) => [s.id, s.value(point)]));
    expect(byId.oxygen).toBe(15);
    expect(byId.waterVapor).toBe(0.2);
    expect(byId.totalAll).toBe(16.8);
  });

  it('formatiert Dämpfungswerte mit passender Genauigkeit', () => {
    const unit = ' dB/km';
    expect(formatAttenuation(15)).toBe('15,0' + unit);
    expect(formatAttenuation(1.5)).toBe('1,50' + unit);
    expect(formatAttenuation(0.15)).toBe('0,150' + unit);
    expect(formatAttenuation(0.015)).toBe('0,0150' + unit);
    expect(formatAttenuation(0.0001)).toBe('1,00e-4' + unit);
    expect(formatAttenuation(Number.NaN)).toBe('—');
  });
});
