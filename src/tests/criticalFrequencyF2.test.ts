/**
 * foF2 aus den Karten zu ITU-R P.1239: Jahresmittel für 49,5° N, 10,5° O.
 * Referenzwerte aus den Dateien ionos01.bin bis ionos12.bin (ITU-R-HF).
 */
import { describe, expect, it } from 'vitest';
import { criticalFrequency } from '$lib/components/charts/ionosphericData';
import { layerCriticalFrequencyMHz } from '$lib/components/widgets/IonosphereDayNightModel';
import { computePropagationScene } from '$lib/components/widgets/PropagationModel';
import { f2CriticalFrequencyMHz, REFERENCE_SOLAR_FLUX } from '$lib/utils/criticalFrequencyF2';

/** F10,7 für R12 = 0 und R12 = 100 nach P.371-9, Gl. (4) */
const FLUX_R0 = 63.7;
const FLUX_R100 = 63.7 + 72.8 + 8.9;

describe('foF2 nach ITU-R P.1239', () => {
  it('trifft die Kartenwerte zur vollen Stunde (11 Uhr UTC = 11:42 Uhr Ortszeit)', () => {
    expect(f2CriticalFrequencyMHz(FLUX_R0, 11.7)).toBeCloseTo(5.21, 2);
    expect(f2CriticalFrequencyMHz(FLUX_R100, 11.7)).toBeCloseTo(8.85, 2);
    expect(f2CriticalFrequencyMHz(FLUX_R100, 1.7)).toBeCloseTo(4.52, 2);
  });

  it('F10,7 = 100: 6,9 MHz am Mittag, 3,8 MHz um Mitternacht', () => {
    expect(f2CriticalFrequencyMHz(100, 12)).toBeCloseTo(6.9, 1);
    expect(f2CriticalFrequencyMHz(100, 0)).toBeCloseTo(3.85, 1);
  });

  it('ist über Mitternacht stetig und kurz vor Sonnenaufgang am kleinsten', () => {
    expect(f2CriticalFrequencyMHz(100, 24)).toBeCloseTo(f2CriticalFrequencyMHz(100, 0), 9);
    const hours = Array.from({ length: 96 }, (_, i) => i / 4);
    const lowest = hours.reduce((best, hour) =>
      f2CriticalFrequencyMHz(100, hour) < f2CriticalFrequencyMHz(100, best) ? hour : best
    );
    expect(lowest).toBeGreaterThan(3);
    expect(lowest).toBeLessThan(6);
  });

  it('steigt mit dem Sonnenfluss und bleibt ab R12 = 160 stehen', () => {
    expect(f2CriticalFrequencyMHz(150, 12)).toBeGreaterThan(f2CriticalFrequencyMHz(100, 12));
    expect(f2CriticalFrequencyMHz(300, 12)).toBeCloseTo(f2CriticalFrequencyMHz(210, 12), 9);
  });

  it('alle Darstellungen nennen für dieselbe Lage denselben Wert', () => {
    const noon = f2CriticalFrequencyMHz(REFERENCE_SOLAR_FLUX, 12);
    const midnight = f2CriticalFrequencyMHz(REFERENCE_SOLAR_FLUX, 0);
    expect(criticalFrequency(REFERENCE_SOLAR_FLUX, false)).toBeCloseTo(noon, 9);
    expect(criticalFrequency(REFERENCE_SOLAR_FLUX, true)).toBeCloseTo(midnight, 9);
    expect(layerCriticalFrequencyMHz('f2-layer', 12)).toBeCloseTo(noon, 9);
    expect(layerCriticalFrequencyMHz('f2-layer', 0)).toBeCloseTo(midnight, 9);
    expect(computePropagationScene(30, 10, 14e6, true).foF2MHz).toBeCloseTo(noon, 9);
    expect(computePropagationScene(30, 10, 14e6, false).foF2MHz).toBeCloseTo(midnight, 9);
  });
});
