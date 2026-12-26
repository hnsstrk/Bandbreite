<script lang="ts">
  /**
   * Modulationslabor: eine Modulationsart in drei Sichten zugleich — Zeitverlauf,
   * Spektrum und I/Q-Ebene, bei digitalen Verfahren dazu die Fehlerkurve. Ein
   * Störabstand und ein Zeitpunkt gelten für alle. Gerechnet wird in
   * ModulationLabModel.ts und utils/modulationMath.ts.
   */
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { AnimationLoop } from '$lib/components/knowledge/animationLoop.svelte';
  import { INITIAL_WIDTH } from '$lib/components/plot';
  import Button from '$lib/components/ui/Button.svelte';
  import Slider from '$lib/components/ui/Slider.svelte';
  import { formatFrequency, formatNumber } from '$lib/utils/formatting';
  import { clamp } from '$lib/utils/handlers';
  import type { WaveformParams } from '$lib/utils/modulationMath';
  import ConstellationDiagram from './ConstellationDiagram.svelte';
  import ModulationErrorRate from './ModulationErrorRate.svelte';
  import ModulationReadings from './ModulationReadings.svelte';
  import ModulationSpectrum from './ModulationSpectrum.svelte';
  import ModulationTable from './ModulationTable.svelte';
  import ModulationWaveforms from './ModulationWaveforms.svelte';
  import {
    isDigital,
    labBandwidthHz,
    labWaveform,
    noiseBandwidthHz,
    noiseTrack,
    type LabKind
  } from './ModulationLabModel';
  import * as options from './ModulationOptions';

  interface Props {
    /** Anfangs gewählte Modulationsart */
    initialKind?: LabKind;
  }

  let { initialKind = 'am' }: Props = $props();

  const FIRST_SEED = 20260908;

  /** Folgt einem Verweis auf derselben Seite (`?w=constellation`), sonst der Auswahl. */
  let kind = $derived<LabKind>(initialKind);
  let messageHz = $state(3_000);
  let carrierHz = $state(45_000);
  let amDepth = $state(0.6);
  let wantedDeviationHz = $state(9_000);
  let phaseDeviationRad = $state(1.5);
  let snrDb = $state(20);
  let seed = $state(FIRST_SEED);
  /** Gewählter Zeitpunkt in Nachrichtenperioden bzw. Symbolen */
  let timeUnits = $state(options.START_UNITS);

  const loop = new AnimationLoop();
  $effect(() => loop.attach());

  /** Der Hub folgt dem Träger, wenn dieser unter den eingestellten Hub sinkt. */
  const deviationMaxHz = $derived(options.maxDeviationHz(carrierHz));
  const deviationHz = $derived(Math.min(wantedDeviationHz, deviationMaxHz));
  const params = $derived<WaveformParams>({ carrierHz, messageHz, amDepth, deviationHz, phaseDeviationRad });

  const digital = $derived(isDigital(kind));
  let timeWidth = $state(INITIAL_WIDTH);
  /** Sichtbare Perioden bzw. Symbole: so viele, dass einzelne Schwingungen erkennbar bleiben. */
  const units = $derived.by(() => {
    const fitting = timeWidth / ((carrierHz / messageHz) * options.MIN_CYCLE_PX);
    return digital
      ? clamp(Math.floor(fitting), 2, options.VISIBLE_SYMBOLS)
      : clamp(fitting, 1, options.MESSAGE_PERIODS);
  });
  const durationS = $derived(units / messageHz);
  const timeS = $derived(((timeUnits + (units * loop.elapsedMs) / options.SWEEP_MS) % units) / messageHz);

  const noise = $derived(noiseTrack(noiseBandwidthHz(kind, params), snrDb, seed, durationS));
  const sampleCount = $derived(
    Math.round(
      clamp(options.SAMPLES_PER_CARRIER_CYCLE * carrierHz * durationS, options.MIN_SAMPLES, options.MAX_SAMPLES)
    )
  );
  const wave = $derived(labWaveform(kind, params, durationS, sampleCount, noise));

  const choice = $derived(
    options.MODULATION_CHOICES.find((entry) => entry.id === kind) ?? options.MODULATION_CHOICES[0]
  );
  const bandwidthHz = $derived(labBandwidthHz(kind, params));
  const formatMessage = $derived(digital ? options.formatSymbolRate : formatFrequency);
  const formatDb = (value: number) => `${formatNumber(value, 1)} dB`;

  function handleMessageChange(next: number) {
    carrierHz = clamp(carrierHz, next * options.MIN_CARRIER_RATIO, next * options.MAX_CARRIER_RATIO);
  }

  function handleTimeChange(next: number) {
    loop.playing = false;
    loop.reset();
    timeUnits = next * messageHz;
  }
</script>

<WidgetFrame
  title="Modulationslabor: Zeitverlauf, Spektrum und I/Q-Ebene"
  description={`${choice.label} mit ${formatMessage(messageHz)} ${digital ? 'Symbolrate' : 'Nachrichtenfrequenz'} auf ${formatFrequency(carrierHz)} Träger bei ${formatDb(snrDb)} Störabstand: oben der Zeitverlauf, darunter das Spektrum mit ${formatFrequency(bandwidthHz)} belegter Bandbreite und die I/Q-Ebene. ${choice.hint}`}
  interactive
  playable
  playing={loop.playing}
  reducedMotion={loop.reducedMotion}
  ontoggle={() => loop.toggle()}
  footnote="Träger und mittlere Symbolleistung sind auf 1 bezogen, das Rauschen ist weiß und gaußverteilt. Kreuze: Der Empfänger entscheidet sich für das falsche Symbol. Annahmen: rechteckige Symbole ohne Filter, kohärenter Empfang, Gray-Codierung (Proakis/Salehi, Digital Communications, 5. Aufl., Kap. 3.4 und 4.2)."
>
  {#snippet children(stageWidth)}
    <div class="kinds" role="group" aria-label="Modulationsart wählen">
      {#each options.MODULATION_CHOICES as entry (entry.id)}
        <Button
          size="sm"
          variant={kind === entry.id ? 'primary' : 'secondary'}
          pressed={kind === entry.id}
          title={entry.hint}
          onclick={() => (kind = entry.id)}
        >
          {entry.label}
        </Button>
      {/each}
    </div>
    <p class="hint">{choice.hint}</p>
    <ModulationWaveforms
      {kind}
      {params}
      {wave}
      {durationS}
      bind:timeS={() => timeS, handleTimeChange}
      bind:width={timeWidth}
    />
    <div class="views" class:views--wide={stageWidth >= 860} class:views--three={digital}>
      <div class="spectrum"><ModulationSpectrum {kind} {params} {snrDb} /></div>
      <div><ConstellationDiagram {kind} {params} {snrDb} {seed} {timeS} {noise} /></div>
      {#if digital}
        <div>
          <ModulationErrorRate {kind} bind:snrDb range={options.SNR_RANGE_DB} step={options.SNR_STEP_DB} />
        </div>
      {/if}
    </div>
  {/snippet}

  {#snippet results()}
    <ModulationReadings {kind} {params} {snrDb} {bandwidthHz} />
  {/snippet}

  {#snippet controls()}
    <Slider
      label="Störabstand"
      bind:value={snrDb}
      min={options.SNR_RANGE_DB[0]}
      max={options.SNR_RANGE_DB[1]}
      step={options.SNR_STEP_DB}
      format={formatDb}
      unitSymbol="Dezibel"
      hint={digital ? 'Energie je Symbol zu Rauschleistungsdichte' : 'Trägerleistung zu Rauschleistung in B'}
    />
    <Slider
      label={digital ? 'Symbolrate' : 'Nachrichtenfrequenz'}
      bind:value={messageHz}
      min={options.MESSAGE_MIN_HZ}
      max={options.MESSAGE_MAX_HZ}
      step={100}
      format={formatMessage}
      unitSymbol={digital ? 'Baud' : 'Hz'}
      onchange={handleMessageChange}
    />
    <Slider
      label="Trägerfrequenz"
      bind:value={carrierHz}
      min={messageHz * options.MIN_CARRIER_RATIO}
      max={messageHz * options.MAX_CARRIER_RATIO}
      step={500}
      format={formatFrequency}
      unitSymbol="Hz"
      hint="Das 3- bis 24-Fache der Nachricht, damit einzelne Schwingungen sichtbar bleiben"
    />
    {#if kind === 'am'}
      <Slider
        label="Modulationsgrad m"
        bind:value={amDepth}
        min={0}
        max={options.DEPTH_MAX}
        step={0.05}
        format={(value) => `${formatNumber(value * 100, 0)} %`}
        unitSymbol="Prozent"
      />
    {:else if kind === 'fm' || kind === 'fsk'}
      <Slider
        label="Frequenzhub Δf"
        bind:value={() => deviationHz, (next) => (wantedDeviationHz = next)}
        min={options.DEVIATION_MIN_HZ}
        max={deviationMaxHz}
        step={500}
        format={formatFrequency}
        unitSymbol="Hz"
      />
    {:else if kind === 'pm'}
      <Slider
        label="Phasenhub Δφ"
        bind:value={phaseDeviationRad}
        min={0.1}
        max={options.PHASE_MAX_RAD}
        step={0.1}
        format={(value) => `${formatNumber(value, 1)} rad`}
        unitSymbol="Radiant"
      />
    {/if}
    <div>
      <Button size="sm" variant="secondary" icon="reset" onclick={() => (seed += 1)}>Neues Rauschmuster</Button>
    </div>
  {/snippet}

  {#snippet dataTable()}
    <ModulationTable label={choice.label} {kind} {params} {snrDb} />
  {/snippet}
</WidgetFrame>

<style>
  .kinds {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
  }

  .hint {
    margin: 0.375rem 0 0.75rem;
    font-size: var(--font-size-sm);
    color: var(--color-ink-muted);
  }

  .views {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(17rem, 100%), 1fr));
    gap: 1rem 1.25rem;
    margin-top: 1rem;
  }

  .views > div {
    min-width: 0;
  }

  .views--three .spectrum {
    grid-column: 1 / -1;
  }

  .views--wide {
    grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
  }

  .views--wide.views--three {
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr) minmax(0, 1fr);
  }

  .views--wide.views--three .spectrum {
    grid-column: auto;
  }
</style>
