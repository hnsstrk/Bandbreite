/**
 * Zustand eines Rechners: Eingabewerte in der Adresszeile, teilbarer Link,
 * Vorgaben und Zurücksetzen. Jeder Rechner legt genau eine Instanz an.
 */

import { browser } from '$app/environment';
import { page } from '$app/state';
import {
  UrlStateSync,
  buildShareLink,
  defaultValues,
  hasNonDefaults,
  readParams,
  syncParamsOnNavigate,
  type ParamSpecs,
  type ParamValues
} from '$lib/utils/urlState.svelte';

/** Relative Abweichung, bis zu der zwei Zahlen als gleich gelten. */
const EQUAL_TOLERANCE = 1e-9;

/** Stimmen alle in `expected` genannten Werte mit `values` überein? */
export function matchesValues(
  values: Record<string, unknown>,
  expected: Record<string, unknown>
): boolean {
  return Object.entries(expected).every(([name, target]) => {
    const value = values[name];
    if (typeof value === 'number' && typeof target === 'number') {
      return Math.abs(value - target) <= EQUAL_TOLERANCE * Math.abs(target);
    }
    return value === target;
  });
}

/** Beim Aufbau einer Komponente anlegen: Die Klasse hängt sich an deren Lebenszyklus. */
export class CalculatorState<S extends ParamSpecs> {
  readonly #specs: S;
  /** Eingabewerte in Basiseinheiten; Felder binden direkt daran */
  values = $state() as ParamValues<S>;
  /** Zählt gesetzte Vorgaben. Felder wählen danach ihre Einheit neu. */
  generation = $state(0);

  constructor(specs: S) {
    this.#specs = specs;
    // Beim Vorabrendern gibt es keine Suchparameter.
    this.values = browser ? readParams(page.url.searchParams, specs) : defaultValues(specs);
    const sync = new UrlStateSync(specs);
    syncParamsOnNavigate(specs, sync, (next) => this.apply(next));
    $effect(() => {
      sync.push({ ...this.values });
      return () => sync.cancel();
    });
  }

  get shareLink(): string {
    return buildShareLink(page.url.pathname, this.values, this.#specs);
  }

  get canReset(): boolean {
    return hasNonDefaults(this.values, this.#specs);
  }

  /** Übernimmt eine Vorgabe; nicht genannte Werte bleiben. */
  apply(next: Partial<ParamValues<S>>): void {
    Object.assign(this.values, next);
    this.generation += 1;
  }

  reset(): void {
    this.apply(defaultValues(this.#specs));
  }

  matches(expected: Partial<ParamValues<S>>): boolean {
    return matchesValues(this.values, expected);
  }
}
