<script lang="ts">
  /**
   * Ausbreitung in drei Ansichten: alle Wege im Vergleich, die Raumwelle mit
   * Strahlenfächer, die Sichtverbindung im Geländeschnitt. Steht in drei
   * Kapiteln; die Hüllen (`WavePropagationDiagram`, `IonosphericPropagation`,
   * `PropagationSandbox`) wählen nur Titel, Startansicht und Startfrequenz.
   */
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import Slider from '$lib/components/ui/Slider.svelte';
  import HorizonSection from '$lib/components/charts/HorizonSection.svelte';
  import PropagationPaths from '$lib/components/charts/PropagationPaths.svelte';
  import SkyWaveScene from '$lib/components/charts/SkyWaveScene.svelte';
  import {
    criticalFrequency,
    FREQUENCY_MAX_MHZ,
    FREQUENCY_MIN_MHZ,
    lowestUsableFrequency,
    maximumUsableFrequency,
    SOLAR_FLUX_MAX,
    SOLAR_FLUX_MIN
  } from '$lib/components/charts/ionosphericData';
  import { landingRangeKm, traceRay } from '$lib/components/charts/skyWaveRays';
  import { REFRACTION_FACTOR_K } from '$lib/data/propagation';
  import { REFERENCE_SOLAR_FLUX } from '$lib/utils/criticalFrequencyF2';
  import { formatDistance, formatFrequency, formatNumber } from '$lib/utils/formatting';
  import { clamp } from '$lib/utils/handlers';
  import { computePropagationScene, MODE_LABELS, PROPAGATION_LIMITS } from './PropagationModel';

  type View = 'wege' | 'raumwelle' | 'sicht';

  interface Props {
    title: string;
    start: View;
    startFrequencyHz: number;
  }

  let { title, start, startFrequencyHz }: Props = $props();

  const VIEWS: { id: View; label: string; description: string }[] = [
    {
      id: 'wege',
      label: 'Alle Wege',
      description:
        'Drei Schnitte zeigen Bodenwelle, Sichtverbindung und Raumwelle, jeder mit eigenem Maßstab. Darunter steht, bei welchen Frequenzen welcher Weg trägt.'
    },
    {
      id: 'raumwelle',
      label: 'Raumwelle',
      description:
        'Strahlen verlassen den Sender unter verschiedenen Winkeln. Flache Strahlen kehren an der Ionosphäre um, steile laufen ins All. Zwischen dem Ende der Bodenwelle und dem ersten Aufsetzpunkt liegt die tote Zone.'
    },
    {
      id: 'sicht',
      label: 'Sichtverbindung',
      description:
        'Geländeschnitt zwischen zwei Antennen: Die Sichtlinie berührt die gekrümmte Erde im Funkhorizont. Höhere Antennen schieben ihn hinaus.'
    }
  ];
  const HF_HZ = { min: FREQUENCY_MIN_MHZ * 1e6, max: FREQUENCY_MAX_MHZ * 1e6 };
  const ELEVATION_DEG = { min: 1, max: 90, start: 10 };

  // svelte-ignore state_referenced_locally
  let view = $state<View>(start);
  // svelte-ignore state_referenced_locally
  let frequencyHz = $state(startFrequencyHz);
  let elevationDeg = $state(ELEVATION_DEG.start);
  let solarFlux = $state(REFERENCE_SOLAR_FLUX);
  let isNight = $state(false);
  let sporadicE = $state(false);
  let txHeightM = $state<number>(PROPAGATION_LIMITS.heightM.defaultTx);
  let rxHeightM = $state<number>(PROPAGATION_LIMITS.heightM.defaultRx);

  const sky = $derived(view === 'raumwelle');
  const limits = $derived(sky ? HF_HZ : PROPAGATION_LIMITS.frequencyHz);
  const frequencyMHz = $derived(frequencyHz / 1e6);
  const ionosphere = $derived({ solarFlux, isNight, sporadicE });
  const scene = $derived(computePropagationScene(txHeightM, rxHeightM, frequencyHz, !isNight));
  const foF2 = $derived(criticalFrequency(solarFlux, isNight));
  const muf = $derived(maximumUsableFrequency(foF2));
  const luf = $derived(lowestUsableFrequency(solarFlux, isNight));
  const ray = $derived(traceRay(elevationDeg, frequencyMHz, ionosphere));
  const range = $derived(landingRangeKm(frequencyMHz, ionosphere));

  const mhz = (value: number) => `${formatNumber(value, 1)} MHz`;
  const km = (value: number) => `${formatNumber(value, 0)} km`;
  const fate = $derived(
    ray.landingKm !== null
      ? {
          value: km(ray.landingKm),
          hint: `kehrt um an der ${ray.layer?.id === 'es' ? 'sporadischen E' : ray.layer?.name}-Schicht`
        }
      : ray.outcome === 'absorbiert'
        ? { value: 'absorbiert', hint: 'die D-Schicht schluckt ihn' }
        : { value: 'keine Rückkehr', hint: 'läuft durch die Ionosphäre' }
  );
  const deadZone = $derived(
    range && range.minKm > scene.groundWaveRangeKm
      ? `${formatNumber(scene.groundWaveRangeKm, 0)} bis ${km(range.minKm)}`
      : range
        ? 'keine'
        : 'kein Empfang'
  );

  function handleViewClick(next: View) {
    view = next;
    if (next === 'raumwelle') frequencyHz = clamp(frequencyHz, HF_HZ.min, HF_HZ.max);
  }
</script>

{#snippet table()}
  <table>
    <caption>Ausbreitung bei {formatFrequency(frequencyHz, 2)}, {isNight ? 'Nacht' : 'Tag'}</caption>
    <tbody>
      <tr><th scope="row">Vorherrschender Weg</th><td>{MODE_LABELS[scene.mode]}</td></tr>
      <tr><th scope="row">Reichweite der Bodenwelle (Faustregel)</th><td>{km(scene.groundWaveRangeKm)}</td></tr>
      <tr><th scope="row">Größte Sichtweite</th><td>{formatNumber(scene.losMaxKm, 1)} km</td></tr>
      <tr><th scope="row">Kürzester Sprung der Raumwelle</th><td>{range ? km(range.minKm) : 'keiner'}</td></tr>
      <tr><th scope="row">Weitester Sprung der Raumwelle</th><td>{range ? km(range.maxKm) : 'keiner'}</td></tr>
      <tr><th scope="row">Tote Zone</th><td>{deadZone}</td></tr>
      <tr
        ><th scope="row"
          >Kritische Frequenz foF2 {isNight ? 'um Mitternacht' : 'am Mittag'}, F10,7 = {formatNumber(solarFlux, 0)}</th
        ><td>{mhz(foF2)}</td></tr
      >
      <tr><th scope="row">LUF und MUF über 3.000 km</th><td>{mhz(luf)} und {mhz(muf)}</td></tr>
    </tbody>
  </table>
{/snippet}

<WidgetFrame
  {title}
  description={VIEWS.find(({ id }) => id === view)?.description ?? ''}
  stacked
  interactive
  dataTable={view === 'sicht' ? undefined : table}
  footnote={view === 'sicht'
    ? undefined
    : 'Strahlen nach dem Sekantengesetz im Spiegelmodell (Davies, Ionospheric Radio, §6), kritische Frequenz nach ITU-R P.1239 als Jahresmittel für Süddeutschland, Absorption nach ITU-R P.533, Reichweite der Bodenwelle nur als Faustregel, genauer mit den Feldstärkekurven aus ITU-R P.368. Höhen überhöht. Annahme: Eine sporadische E-Schicht hat 10 MHz kritische Frequenz.'}
>
  <div class="views" role="group" aria-label="Ansicht">
    {#each VIEWS as { id, label } (id)}
      <Button size="sm" pressed={view === id} onclick={() => handleViewClick(id)}>{label}</Button>
    {/each}
  </div>

  {#if view === 'wege'}
    <PropagationPaths
      bind:frequencyHz
      range={PROPAGATION_LIMITS.frequencyHz}
      {txHeightM}
      {rxHeightM}
      {scene}
      {ionosphere}
    />
  {:else if sky}
    <SkyWaveScene {frequencyMHz} {elevationDeg} {ionosphere} />
  {:else}
    <div class="section">
      <HorizonSection height1M={txHeightM} height2M={rxHeightM} kFactor={REFRACTION_FACTOR_K} />
    </div>
  {/if}

  {#snippet results()}
    {#if view === 'wege'}
      <ResultCard
        label="{formatFrequency(frequencyHz, 1)} läuft als"
        value={MODE_LABELS[scene.mode]}
        copyable={false}
      />
    {:else if sky}
      <ResultCard label="Strahl unter {formatNumber(elevationDeg, 0)}°" {...fate} copyable={false} />
      <ResultCard label="Tote Zone" value={deadZone} copyable={false} />
      <ResultCard
        label="Kritische Frequenz foF2"
        value={mhz(foF2)}
        hint="{isNight ? 'Mitternacht' : 'Mittag'} bei F10,7 = {formatNumber(solarFlux, 0)}"
        copyable={false}
      />
      <ResultCard
        label="Nutzbar über 3.000 km"
        value="{formatNumber(luf, 1)} bis {mhz(muf)}"
        hint="LUF bis MUF"
        copyable={false}
      />
    {:else}
      <ResultCard
        label="Größte Sichtweite"
        value={formatNumber(scene.losMaxKm, 1)}
        unit="km"
        hint="{formatNumber(scene.horizonTxKm, 1)} + {formatNumber(scene.horizonRxKm, 1)} km"
        copyable={false}
      />
    {/if}
  {/snippet}

  {#snippet controls()}
    {#if view !== 'sicht'}
      <Slider
        label="Frequenz"
        bind:value={frequencyHz}
        min={limits.min}
        max={limits.max}
        scale="log"
        format={(hz) => formatFrequency(hz, 1)}
      />
    {/if}
    {#if sky}
      <Slider
        label="Abstrahlwinkel über dem Horizont"
        bind:value={elevationDeg}
        min={ELEVATION_DEG.min}
        max={ELEVATION_DEG.max}
        step={1}
        format={(deg) => `${formatNumber(deg, 0)}°`}
      />
      <Slider
        label="Sonnenaktivität (Fluss F10,7)"
        bind:value={solarFlux}
        min={SOLAR_FLUX_MIN}
        max={SOLAR_FLUX_MAX}
        step={1}
        format={(sfu) => formatNumber(sfu, 0)}
      />
    {/if}
    {#if !sky}
      <Slider
        label="Sendeantenne"
        bind:value={txHeightM}
        min={PROPAGATION_LIMITS.heightM.min}
        max={PROPAGATION_LIMITS.heightM.max}
        scale="log"
        format={(m) => formatDistance(m, 0)}
      />
      <Slider
        label="Empfangsantenne"
        bind:value={rxHeightM}
        min={PROPAGATION_LIMITS.heightM.min}
        max={PROPAGATION_LIMITS.heightM.max}
        scale="log"
        format={(m) => formatDistance(m, 0)}
      />
    {/if}
    {#if view !== 'sicht'}
      <div class="views" role="group" aria-label="Ionosphäre">
        <Button size="sm" pressed={!isNight} onclick={() => (isNight = false)}>Tag</Button>
        <Button size="sm" pressed={isNight} onclick={() => (isNight = true)}>Nacht</Button>
        {#if sky}
          <Button size="sm" pressed={sporadicE} onclick={() => (sporadicE = !sporadicE)}>Sporadische E-Schicht</Button>
        {/if}
      </div>
    {/if}
  {/snippet}
</WidgetFrame>

<style>
  /* Der Schnitt bringt einen eigenen Rahmen mit; hier steht er schon in einem. */
  .section :global(.stage__figure) {
    padding: 0;
    border: 0;
  }

  .views {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem;
    margin-bottom: 0.75rem;
  }
</style>
