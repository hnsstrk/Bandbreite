<script lang="ts">
  /**
   * Frequenzbänder aller fünf Systeme mit Frequenzsuche.
   * Tabelle, Einzelheiten und Kategoriedaten liegen in eigenen Dateien daneben.
   */
  import { browser } from '$app/environment';
  import { page } from '$app/state';
  import { getAllBandsForFrequency, type FrequencyBandDetail } from '$lib/data/frequencyBands';
  import { shortFrequency } from '$lib/components/plot';
  import { clamp } from '$lib/utils/handlers';
  import { pickBestUnit } from '$lib/components/ui/numberInputLogic.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import NumberInput from '$lib/components/ui/NumberInput.svelte';
  import PageHero from '$lib/components/ui/PageHero.svelte';
  import RelatedTopics from '$lib/components/ui/RelatedTopics.svelte';
  import Tabs from '$lib/components/ui/Tabs.svelte';
  import BandTable from './BandTable.svelte';
  import { BAND_TABS, SEARCH_MAX_HZ, SEARCH_MIN_HZ, SEARCH_UNITS } from './bandCategories.svelte';

  /** Standardfrequenz der Suche, wenn die URL nichts vorgibt. */
  const DEFAULT_SEARCH_HZ = 100e6;

  /**
   * `?f=<Hertz>` aus Befehlspalette und Suchindex. Beim Prerendern sind
   * Suchparameter gesperrt, deshalb der `browser`-Zweig; unlesbare Werte
   * werden verworfen, zu große auf den Suchbereich begrenzt.
   */
  function frequencyFromSearch(search: string): number | null {
    const raw = new URLSearchParams(search).get('f');
    if (!raw) return null;
    const value = Number(raw);
    if (!Number.isFinite(value) || value <= 0) return null;
    return clamp(value, SEARCH_MIN_HZ, SEARCH_MAX_HZ);
  }

  /** Passende Anzeigeeinheit zu einer Frequenz. */
  function unitFor(hz: number): string {
    return pickBestUnit(hz, SEARCH_UNITS)?.id ?? 'MHz';
  }

  const initialSearchHz = (browser ? frequencyFromSearch(page.url.search) : null) ?? DEFAULT_SEARCH_HZ;

  let activeTab = $state<string>('ieee');
  let searchFrequencyHz = $state(initialSearchHz);
  let searchUnit = $state(unitFor(initialSearchHz));
  let selectedId = $state<string | null>(null);

  /**
   * Auch bei einer Navigation auf dieselbe Route (Palette, interne Links,
   * Vor/Zurück) die Suchfrequenz nachziehen — sonst zeigt die Adresszeile
   * etwas anderes als das Feld.
   */
  let appliedSearch = browser ? page.url.search : '';
  $effect(() => {
    const search = page.url.search;
    if (search === appliedSearch) return;
    appliedSearch = search;
    const next = frequencyFromSearch(search);
    if (next === null) return;
    searchFrequencyHz = next;
    searchUnit = unitFor(next);
  });

  let tabItems = $derived(BAND_TABS.map((tab) => ({ id: tab.id, label: tab.label, badge: String(tab.bands.length) })));

  let activeBands = $derived(BAND_TABS.find((tab) => tab.id === activeTab)?.bands ?? []);

  let searchResults = $derived(searchFrequencyHz > 0 ? getAllBandsForFrequency(searchFrequencyHz) : []);

  let matchIds = $derived(new Set(searchResults.map((band) => band.id)));

  let totalBands = $derived(BAND_TABS.reduce((sum, tab) => sum + tab.bands.length, 0));

  const systemLabel = (band: FrequencyBandDetail) => BAND_TABS.find((tab) => tab.id === band.category)?.label;

  /** Zum Reiter des Bandes wechseln und seine Zeile öffnen */
  function handleResultClick(band: FrequencyBandDetail) {
    activeTab = band.category;
    selectedId = band.id;
  }
</script>

<div class="page-content">
  <PageHero
    title="Frequenzbänder"
    icon="spectrum"
    lead="Von ELF bis THF: ITU-, IEEE-, NATO-, Amateurfunk- und Rundfunkbänder mit Ausbreitungsverhalten."
    meta={[
      { label: 'Systeme', value: '5' },
      { label: 'Bänder', value: String(totalBands) }
    ]}
  />

  <section class="search-section" aria-labelledby="frequenzsuche">
    <h2 id="frequenzsuche" class="search-section__title">Frequenzsuche</h2>
    <div class="search">
      <NumberInput
        label="Frequenz"
        bind:value={searchFrequencyHz}
        bind:unit={searchUnit}
        units={SEARCH_UNITS}
        min={SEARCH_MIN_HZ}
        max={SEARCH_MAX_HZ}
        slider
        sliderScale="log"
        hint="3 Hz bis 300 GHz"
      />

      <div class="search__results" role="status" aria-live="polite">
        {#if searchResults.length > 0}
          <p class="search__label">
            {searchResults.length === 1 ? 'Ein Band enthält' : `${searchResults.length} Bänder enthalten`}
            {shortFrequency(searchFrequencyHz, 6)}, in der Tabelle orange markiert:
          </p>
          <ul class="search__list">
            {#each searchResults as band (band.id)}
              <li>
                <Button
                  size="sm"
                  pressed={selectedId === band.id && activeTab === band.category}
                  onclick={() => handleResultClick(band)}
                >
                  {systemLabel(band)}: {band.nameDE}
                </Button>
              </li>
            {/each}
          </ul>
        {:else}
          <p class="search__label">
            Kein Band enthält {shortFrequency(searchFrequencyHz, 6)}.
          </p>
        {/if}
      </div>
    </div>
  </section>

  <Tabs tabs={tabItems} bind:active={activeTab} label="Bandsysteme">
    {#snippet panel()}
      <BandTable bands={activeBands} matches={matchIds} {selectedId} onselect={(id) => (selectedId = id)} />
    {/snippet}
  </Tabs>

  <RelatedTopics href="/datenbanken/frequenzbaender/" />
</div>

<style>
  .page-content {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .search-section {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .search-section__title {
    margin: 0;
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
  }

  .search {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
    gap: 0.75rem;
    align-items: start;
  }

  .search__results {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .search__label {
    margin: 0;
    font-size: var(--font-size-sm);
    color: var(--color-ink-muted);
  }

  .search__list {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }
</style>
