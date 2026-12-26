/** Tests für den Belegungsplan der Bandöffnungen und die Beschriftung des Tagesgangs. */
import { describe, expect, it } from 'vitest';
import {
  bandCenterMHz,
  frequencyStatus,
  OPENING_BANDS
} from '$lib/components/widgets/AmateurBandOpeningsModel';
import { openHours, statusRuns } from '$lib/components/widgets/bandOpeningRuns';
import { clockLabel, powerOfTen } from '$lib/components/widgets/dayNightFormat';

describe('Belegungsplan der Bandöffnungen', () => {
  it('deckt je Band 24 Stunden lückenlos ab und stimmt mit dem Modell überein', () => {
    for (const band of OPENING_BANDS) {
      const runs = statusRuns(band, 2000);
      expect(runs[0].from).toBe(0);
      expect(runs.at(-1)!.to).toBeCloseTo(24, 9);
      runs.forEach((run, i) => {
        if (i > 0) expect(run.from).toBeCloseTo(runs[i - 1].to, 9);
        const middle = (run.from + run.to) / 2;
        expect(frequencyStatus(bandCenterMHz(band), middle, 2000)).toBe(run.status);
      });
    }
  });

  it('30 m ist über 2000 km nur in den Stunden vor Sonnenaufgang geschlossen', () => {
    const band = OPENING_BANDS.find(({ nameDE }) => nameDE.startsWith('30'))!;
    const runs = statusRuns(band, 2000);
    expect(openHours(runs)).toBeCloseTo(20.25, 1);
    const closed = runs.filter((run) => run.status === 'geschlossen');
    expect(closed).toHaveLength(1);
    expect(closed[0].to).toBeLessThan(6);
  });
});

describe('Beschriftungen des Tagesgangs', () => {
  it('Uhrzeit auf Minuten', () => {
    expect(clockLabel(0)).toBe('00:00 Uhr');
    expect(clockLabel(14.5)).toBe('14:30 Uhr');
    expect(clockLabel(24)).toBe('24:00 Uhr');
  });

  it('Zehnerpotenz mit Hochziffern', () => {
    expect(powerOfTen(1e11)).toBe('10¹¹');
    expect(powerOfTen(2.5e11, 1)).toBe('2,5 · 10¹¹');
  });
});
