/** Rechnung, Urteil und Wetterwahl des Link-Budgets. */

import { describe, it, expect, vi } from 'vitest';
import { LINK_BUDGET_PARAMS } from '$lib/components/calculators/linkBudget.svelte';
import {
  linkBalance,
  linkNotice,
  linkVerdict
} from '$lib/components/calculators/linkBudgetBalance';
import {
  CUSTOM_WEATHER,
  WEATHER_OPTIONS,
  weatherOf
} from '$lib/components/calculators/linkWeather';
import { atmosphericParameters } from '$lib/stores/atmosphericParameters.svelte';
import { defaultValues } from '$lib/utils/urlState.svelte';

// Das Setup ersetzt den Speicher durch eine Attrappe; hier zählen seine echten Werte.
vi.unmock('$lib/stores/atmosphericParameters.svelte');

describe('Link-Budget-Rechnung', () => {
  const start = defaultValues(LINK_BUDGET_PARAMS);

  it('trägt mit den Startwerten knapp: −79,1 dBm, 0,9 dB Reserve', () => {
    const balance = linkBalance(start, atmosphericParameters.allConditions);
    expect(balance.eirpDbm).toBeCloseTo(20, 10);
    expect(balance.receivedPowerDbm).toBeCloseTo(-79.05, 1);
    expect(balance.systemMarginDb).toBeCloseTo(0.95, 1);
    expect(linkVerdict(start, balance).status).toBe('ja');
    expect(linkNotice(start)).toBeUndefined();
  });

  it('nennt den fehlenden Betrag', () => {
    const inputs = { ...start, d: 2000 };
    const verdict = linkVerdict(inputs, linkBalance(inputs, atmosphericParameters.allConditions));
    expect(verdict.status).toBe('nein');
    expect(verdict.text).toBe('Es fehlen 5,1 dB. Ohne Schwund reicht es.');
  });

  it('verweigert unterhalb einer Wellenlänge die Aussage', () => {
    const inputs = { ...start, d: 1, f: 1e6 };
    const verdict = linkVerdict(inputs, linkBalance(inputs, atmosphericParameters.allConditions));
    expect(verdict.status).toBe('unklar');
    expect(linkNotice(inputs)).toContain('Fernfeld');
  });

  it('warnt, wenn die Pfadart nicht zur Strecke passt', () => {
    expect(linkNotice({ ...start, atm: true, d: 6e5 })).toContain('Ab 500 km');
    expect(linkNotice({ ...start, atm: true, path: 'earth-space' })).toContain('Unter 500 km');
    expect(linkNotice({ ...start, d: 6e5 })).toBeUndefined();
  });

  it('erkennt jede Wetterwahl wieder', () => {
    const air = atmosphericParameters.allConditions;
    for (const option of WEATHER_OPTIONS)
      expect(weatherOf({ ...air, ...option })).toBe(option.value);
    expect(weatherOf({ ...air, rainRateMmH: 7 })).toBe(CUSTOM_WEATHER);
  });
});
