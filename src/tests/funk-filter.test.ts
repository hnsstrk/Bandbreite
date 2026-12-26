/** Tests für die Filterlogik der Notfrequenz-Tabelle. */

import { describe, it, expect } from 'vitest';
import {
  DOMAIN_LABELS,
  EMPTY_EMERGENCY_FILTER,
  PURPOSE_LABELS,
  domainCounts,
  filterEmergency,
  frequencyLabel,
  matchesQuery as matchesEmergencyQuery,
  sortKeyHz
} from '$lib/components/funk/emergencyFilter.svelte';
import { EMERGENCY_FREQUENCIES } from '$lib/data/emergencyFrequencies';

const emergency = (id: string) => {
  const found = EMERGENCY_FREQUENCIES.find((entry) => entry.id === id);
  if (!found) throw new Error(`Eintrag ${id} fehlt im Datensatz`);
  return found;
};

describe('Notfrequenzen filtern', () => {
  it('zeigt ohne Filter alle Einträge', () => {
    expect(filterEmergency(EMPTY_EMERGENCY_FILTER)).toHaveLength(EMERGENCY_FREQUENCIES.length);
  });

  it('sortiert nach Frequenz aufsteigend', () => {
    const rows = filterEmergency(EMPTY_EMERGENCY_FILTER);
    const keys = rows.map(sortKeyHz);
    expect([...keys].sort((a, b) => a - b)).toEqual(keys);
  });

  it('filtert nach Bereich', () => {
    const see = filterEmergency({ ...EMPTY_EMERGENCY_FILTER, domain: 'see' });
    expect(see.length).toBeGreaterThan(0);
    expect(see.every((entry) => entry.domain === 'see')).toBe(true);
  });

  it('filtert nach Zweck', () => {
    const historisch = filterEmergency({ ...EMPTY_EMERGENCY_FILTER, purpose: 'historisch' });
    expect(historisch.map((entry) => entry.id)).toContain('mf-500khz');
  });

  it('findet Kanal 16 über die Volltextsuche', () => {
    const treffer = filterEmergency({ ...EMPTY_EMERGENCY_FILTER, query: 'Kanal 16' });
    expect(treffer.map((entry) => entry.id)).toContain('vhf-ch16');
  });

  it('ignoriert Groß- und Kleinschreibung', () => {
    expect(matchesEmergencyQuery(emergency('vhf-ch70'), 'dsc')).toBe(true);
    expect(matchesEmergencyQuery(emergency('vhf-ch70'), 'völlig anderes')).toBe(false);
    expect(matchesEmergencyQuery(emergency('vhf-ch70'), '  ')).toBe(true);
  });

  it('kombiniert Bereich und Suchbegriff', () => {
    const treffer = filterEmergency({ domain: 'luft', purpose: 'alle', query: '121' });
    expect(treffer.map((entry) => entry.id)).toContain('air-121_5');
    expect(treffer.every((entry) => entry.domain === 'luft')).toBe(true);
  });

  it('beschriftet Einzelfrequenz, Kanalliste und Bereich unterschiedlich', () => {
    expect(frequencyLabel(emergency('vhf-ch16'))).toContain('156');
    expect(frequencyLabel(emergency('hf-dsc-set'))).toContain('·');
    expect(frequencyLabel(emergency('sarsat-406'))).toContain('MHz');
  });

  it('zählt die Bereiche vollständig', () => {
    const total = domainCounts().reduce((sum, entry) => sum + entry.count, 0);
    expect(total).toBe(EMERGENCY_FREQUENCIES.length);
    expect(DOMAIN_LABELS.see).toBe('Seefunk');
    expect(PURPOSE_LABELS.notruf).toBe('Notruf');
  });
});
