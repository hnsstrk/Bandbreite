<script lang="ts">
  import { browser } from '$app/environment';
  import { afterNavigate } from '$app/navigation';
  import { page } from '$app/state';
  import BandInfo from '$lib/components/converters/BandInfo.svelte';
  import FrequencyConverter from '$lib/components/converters/FrequencyConverter.svelte';
  import PowerConverter from '$lib/components/converters/PowerConverter.svelte';
  import RangeCalculator from '$lib/components/converters/RangeCalculator.svelte';
  import BandApplications from '$lib/components/spectrum/BandApplications.svelte';
  import { shortFrequency } from '$lib/components/plot';
  import BandFacts from '$lib/components/spectrum/BandFacts.svelte';
  import { bandHeading, mainBand, type BandChoice } from '$lib/components/spectrum/spectrumData';
  import SpectrumOverview from '$lib/components/spectrum/SpectrumOverview.svelte';
  import RelatedTopics from '$lib/components/ui/RelatedTopics.svelte';
  import SectionHeader from '$lib/components/ui/SectionHeader.svelte';
  import { SPECTRUM_DEFAULT_FREQUENCY_HZ, SPECTRUM_MAX_GAMMA_HZ, SPECTRUM_MIN_HZ } from '$lib/data/spectrum';

  const inRange = (hz: number): boolean => hz >= SPECTRUM_MIN_HZ && hz <= SPECTRUM_MAX_GAMMA_HZ;

  /**
   * Startfrequenz aus `?f=<Hertz>` — darauf zeigt „Im Spektrum öffnen“ in der
   * Befehlspalette und in den Datenbanken. Beim Prerendern ist `searchParams`
   * gesperrt, deshalb der `browser`-Zweig; unplausible Werte werden verworfen.
   */
  function frequencyFromUrl(): number | null {
    if (!browser) return null;
    const value = parseFloat(page.url.searchParams.get('f') ?? '');
    return Number.isFinite(value) && inRange(value) ? value : null;
  }

  /** Eingabe des Konverters; leer oder außerhalb des Spektrums ist erlaubt. */
  let currentFrequencyHz = $state<number | null>(frequencyFromUrl() ?? SPECTRUM_DEFAULT_FREQUENCY_HZ);
  /** Frequenz im Spektrum: die letzte Eingabe, die sich dort zeigen lässt */
  let shownFrequencyHz = $state(frequencyFromUrl() ?? SPECTRUM_DEFAULT_FREQUENCY_HZ);
  let currentPowerWatt = $state<number | null>(1);
  let choice = $state.raw<BandChoice | null>(null);

  const isShown = $derived(currentFrequencyHz !== null && inRange(currentFrequencyHz));
  const band = $derived(mainBand(shownFrequencyHz, choice));

  function setFrequency(hz: number | null) {
    currentFrequencyHz = hz;
    if (hz !== null && inRange(hz)) shownFrequencyHz = hz;
  }

  // Ein Link auf `/spektrum/?f=…` von dieser Seite aus baut sie nicht neu auf.
  afterNavigate(({ type }) => {
    const hz = frequencyFromUrl();
    if (type !== 'enter' && hz !== null) setFrequency(hz);
  });
</script>

<div class="page-content">
  <h1 class="text-heading-1">Elektromagnetisches Spektrum</h1>

  <SpectrumOverview bind:frequencyHz={() => shownFrequencyHz, setFrequency} onchoose={(next) => (choice = next)} />

  <section>
    <SectionHeader title="Umrechnen" />
    <div class="tools">
      <section aria-labelledby="umrechnen-frequenz">
        <h3 id="umrechnen-frequenz">Frequenz und Wellenlänge</h3>
        <FrequencyConverter bind:frequencyHz={() => currentFrequencyHz, setFrequency} />
        {#if !isShown}
          <p class="note" role="status">
            {currentFrequencyHz === null ? 'Ohne gültige Frequenz' : 'Außerhalb von 3 Hz bis 30 ZHz'} bleibt das Spektrum
            beim letzten Wert.
          </p>
        {/if}
      </section>
      <section aria-labelledby="umrechnen-leistung">
        <h3 id="umrechnen-leistung">Leistung in W und dBm</h3>
        <PowerConverter bind:powerWatt={currentPowerWatt} />
      </section>
      <section aria-labelledby="umrechnen-reichweite">
        <h3 id="umrechnen-reichweite">Reichweite zwischen TX und RX</h3>
        <RangeCalculator frequencyHz={currentFrequencyHz} />
      </section>
    </div>
  </section>

  <div class="lookup">
    <section id="banddetail">
      <SectionHeader title="Bandtafel: {shortFrequency(shownFrequencyHz, 4)}" id="bandtafel" />
      <BandInfo frequencyHz={shownFrequencyHz} currentId={band?.id} onchoose={(next) => (choice = next)} />
      {#if band}
        <p class="note">
          Blau ist das Band, dessen Anwendungen aufgeführt sind: {bandHeading(band)}{band.system === 'ieee'
            ? ' nach IEEE'
            : ''}. Ein Klick auf einen anderen Bandnamen wechselt.
        </p>
      {/if}
      <BandFacts frequencyHz={shownFrequencyHz} {band} />
    </section>
    <section>
      <SectionHeader title={band ? `Anwendungen: ${bandHeading(band)}` : 'Anwendungen'} id="anwendungen" />
      {#if band}<BandApplications {band} frequencyHz={shownFrequencyHz} />{/if}
    </section>
  </div>

  <RelatedTopics href="/spektrum/" />
</div>

<style>
  .page-content {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  h3 {
    margin: 0 0 0.5rem;
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
  }

  .tools,
  .lookup {
    display: grid;
    gap: 1.5rem;
  }

  .tools > section,
  .lookup > section {
    min-width: 0;
  }

  .note {
    margin: 0.5rem 0 0;
    font-size: var(--font-size-sm);
    color: var(--color-ink-muted);
  }

  @media (max-width: 63.99rem) {
    .tools > section + section {
      padding-top: 1.25rem;
      border-top: 1px solid var(--color-line);
    }

    .lookup {
      gap: 0;
    }
  }

  @media (min-width: 64rem) {
    .tools {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0;
    }

    .tools > section + section {
      padding-left: 1.25rem;
      border-left: 1px solid var(--color-line);
    }

    .tools > section:not(:last-child) {
      padding-right: 1.25rem;
    }

    .lookup {
      grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
    }
  }
</style>
