<script lang="ts">
  import { browser } from '$app/environment';
  import { afterNavigate } from '$app/navigation';
  import { page } from '$app/state';
  import Callout from '$lib/components/ui/Callout.svelte';
  import FormulaBlock from '$lib/components/ui/FormulaBlock.svelte';
  import PageHero from '$lib/components/ui/PageHero.svelte';
  import RelatedTopics from '$lib/components/ui/RelatedTopics.svelte';
  import BandInfo from '$lib/components/converters/BandInfo.svelte';
  import FrequencyConverter from '$lib/components/converters/FrequencyConverter.svelte';
  import SpectrumPlace from '$lib/components/spectrum/SpectrumPlace.svelte';
  import { SPECTRUM_DEFAULT_FREQUENCY_HZ, SPECTRUM_MAX_GAMMA_HZ, SPECTRUM_MIN_HZ } from '$lib/data/spectrum';

  const inRange = (hz: number): boolean => hz >= SPECTRUM_MIN_HZ && hz <= SPECTRUM_MAX_GAMMA_HZ;

  /**
   * Startfrequenz aus `?f=<Hertz>` — darauf zeigt „Wellenlänge berechnen“ in der
   * Befehlspalette. Beim Prerendern sind Suchparameter gesperrt, daher der `browser`-Zweig.
   */
  function frequencyFromUrl(): number | null {
    if (!browser) return null;
    const value = Number(page.url.searchParams.get('f') || NaN);
    return Number.isFinite(value) && inRange(value) ? value : null;
  }

  /** Gemeinsamer Wert von Konverter, Streifen und Bandzuordnung */
  let frequencyHz = $state<number | null>(frequencyFromUrl() ?? SPECTRUM_DEFAULT_FREQUENCY_HZ);

  // Ein Link auf dieselbe Seite mit anderer Frequenz baut sie nicht neu auf.
  afterNavigate(({ type }) => {
    const hz = frequencyFromUrl();
    if (type !== 'enter' && hz !== null) frequencyHz = hz;
  });
</script>

<div class="page-content">
  <PageHero
    title="Frequenz und Wellenlänge"
    icon="wave"
    lead="Zwei Zahlen für dieselbe Welle: Wer eine kennt, kennt die andere — die Lichtgeschwindigkeit verbindet sie."
    meta={[{ label: 'Konstante', value: 'c = 299.792.458 m/s' }]}
  />

  <div class="converter-grid">
    <div class="converter-grid__cell">
      <FrequencyConverter bind:frequencyHz />
    </div>

    <section class="converter-grid__cell" aria-labelledby="bandzuordnung">
      <h2 id="bandzuordnung" class="converter-grid__title">Bandzuordnung</h2>
      <BandInfo {frequencyHz} />
    </section>
  </div>

  {#if frequencyHz !== null && inRange(frequencyHz)}<SpectrumPlace {frequencyHz} />{/if}

  <FormulaBlock
    formula="λ = c / f"
    alt="Lambda gleich c geteilt durch f"
    label="Wellenlänge aus der Frequenz"
    number="(1)"
    variables={[
      { symbol: 'λ', meaning: 'Wellenlänge', unit: 'm' },
      { symbol: 'c', meaning: 'Lichtgeschwindigkeit im Vakuum', unit: 'm/s' },
      { symbol: 'f', meaning: 'Frequenz', unit: 'Hz' }
    ]}
  />

  <Callout tone="tip" title="Zahlen zum Merken">
    300 MHz entsprechen genau 1 m, 3 GHz sind 10 cm und 30 GHz sind 1 cm. Wer die Frequenz in Megahertz kennt, teilt 300
    durch diesen Wert und erhält die Wellenlänge in Metern — genau genug für jede Antennenabschätzung.
  </Callout>

  <Callout tone="info" title="Im Medium wird es kürzer">
    Die Formel gilt für das Vakuum; in einem Medium verkürzt sich die Wellenlänge auf das 1/√εᵣ-Fache. Hintergrund im
    Kapitel
    <a href="/wissen/grundlagen/em-wellen/">Elektromagnetische Wellen</a>.
  </Callout>

  <RelatedTopics href="/konverter/frequenz/" />
</div>

<style>
  .page-content {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  /* Auf schmalen Viewports untereinander, ab 1024 px nebeneinander. */
  .converter-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 1rem 2rem;
    align-items: start;
  }

  @media (min-width: 64rem) {
    .converter-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  .converter-grid__cell {
    min-width: 0;
  }

  .converter-grid__title {
    margin: 0 0 0.5rem;
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
  }
</style>
