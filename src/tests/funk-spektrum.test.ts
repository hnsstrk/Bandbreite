/**
 * Tests für die Aufbereitung der ITU-Funkdienste für die Spektrumsleiste.
 */

import { describe, it, expect } from 'vitest';
import {
  ALLOCATION_STATUS_LABELS,
  SERVICE_SCALE_MAX_HZ,
  SERVICE_SCALE_MIN_HZ,
  allocationsAtFrequency,
  buildServiceRows,
  filterServices,
  serviceCoversFrequency,
  serviceGroups
} from '$lib/components/funk/serviceSpectrum.svelte';
import { RADIO_SERVICES } from '$lib/data/radioServices';

describe('Funkdienste für die Leiste', () => {
  it('kennt jede Gruppe des Datensatzes', () => {
    const groups = serviceGroups();
    expect(groups.length).toBeGreaterThan(0);
    const total = groups.reduce((sum, group) => sum + group.count, 0);
    expect(total).toBe(RADIO_SERVICES.length);
  });

  it('filtert nach Gruppe', () => {
    const rundfunk = filterServices('rundfunk');
    expect(rundfunk.length).toBeGreaterThan(0);
    expect(rundfunk.every((service) => service.group === 'rundfunk')).toBe(true);
    expect(filterServices('alle')).toHaveLength(RADIO_SERVICES.length);
  });

  it('sortiert die Zeilen nach der tiefsten Zuweisung', () => {
    const rows = buildServiceRows(filterServices('alle'));
    const mins = rows.map((row) => row.minHz);
    expect([...mins].sort((a, b) => a - b)).toEqual(mins);
  });

  it('hält jede Zuweisung innerhalb der Achse', () => {
    for (const row of buildServiceRows(filterServices('alle'))) {
      expect(row.minHz, row.service.id).toBeGreaterThanOrEqual(SERVICE_SCALE_MIN_HZ);
      expect(row.maxHz, row.service.id).toBeLessThanOrEqual(SERVICE_SCALE_MAX_HZ);
    }
  });

  it('findet den Amateurfunkdienst bei 145 MHz', () => {
    const amateur = RADIO_SERVICES.find((service) => service.id === 'amateurfunkdienst');
    expect(amateur).toBeDefined();
    expect(serviceCoversFrequency(amateur!, 145e6)).toBe(true);
    expect(allocationsAtFrequency(amateur!, 145e6).length).toBeGreaterThan(0);
    expect(serviceCoversFrequency(amateur!, 150e6)).toBe(false);
  });

  it('beschriftet alle Zuweisungsstatus', () => {
    expect(ALLOCATION_STATUS_LABELS.primaer).toBe('primär');
    expect(ALLOCATION_STATUS_LABELS.sekundaer).toBe('sekundär');
  });
});
