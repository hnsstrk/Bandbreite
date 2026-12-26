<script lang="ts">
  /**
   * Carson-Regel: Aus Frequenzhub und höchster Modulationsfrequenz folgt die
   * belegte Bandbreite B = 2 · (Δf + f_max). Das Bild setzt B aus beiden Anteilen
   * zusammen und legt das Spektrum eines Tons bei f_max darunter.
   */
  import { scaleLinear } from 'd3-scale';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import {
    Axis,
    Dimension,
    INITIAL_WIDTH,
    Plot,
    measureText,
    plotFrame,
    shortFrequency,
    shortNumber
  } from '$lib/components/plot';
  import NumberInput from '$lib/components/ui/NumberInput.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import { formatFixed, formatFrequency, formatNumber } from '$lib/utils/formatting';
  import { FREQUENCY_UNITS } from '$lib/data/units';
  import { carsonBandwidthHz, fmModulationIndex, spectrumLines } from '$lib/utils/modulationMath';

  /** Nur die für Hub und Tonfrequenz sinnvollen Einheiten. */
  const UNITS = FREQUENCY_UNITS.filter((unit) => unit.id === 'Hz' || unit.id === 'kHz');

  const DEVIATION_MIN_HZ = 100;
  const DEVIATION_MAX_HZ = 200_000;
  const AUDIO_MIN_HZ = 100;
  const AUDIO_MAX_HZ = 50_000;
  /** Grenze, ab der von Breitband-FM gesprochen wird. */
  const WIDEBAND_INDEX = 1;
  /** Sichtbarer Bereich in Vielfachen der belegten Bandbreite */
  const VIEW_SHARE = 0.8;
  const KHZ = 1000;
  const ROW_TOP = 40;
  const ROW_HEIGHT = 26;

  interface Preset {
    id: string;
    label: string;
    deviationHz: number;
    audioHz: number;
    note: string;
  }

  const PRESETS: Preset[] = [
    {
      id: 'ukw',
      label: 'UKW-Rundfunk',
      deviationHz: 75_000,
      audioHz: 15_000,
      note: 'Breiter als das UKW-Raster von 100 kHz: Sender am selben Ort halten deshalb mehrere Rasterplätze Abstand.'
    },
    {
      id: 'nbfm',
      label: 'Schmalband-FM (Sprechfunk)',
      deviationHz: 2_500,
      audioHz: 3_000,
      note: 'Passt in einen 12,5-kHz-Kanal.'
    }
  ];

  let deviationHz = $state(75_000);
  let audioHz = $state(15_000);
  let deviationUnit = $state('kHz');
  let audioUnit = $state('kHz');
  let activePreset = $state<string | null>('ukw');

  const bandwidthHz = $derived(carsonBandwidthHz(deviationHz, audioHz));
  const index = $derived(fmModulationIndex(deviationHz, audioHz));
  const activeNote = $derived(PRESETS.find((preset) => preset.id === activePreset)?.note);

  const lines = $derived(
    spectrumLines('fm', { carrierHz: 0, messageHz: audioHz, amDepth: 0, deviationHz, phaseDeviationRad: 0 })
  );
  /** Leistungsanteil der Linien innerhalb von B; die Summe aller Quadrate ist 1. */
  const share = $derived(
    lines
      .filter((line) => Math.abs(line.offsetHz) <= bandwidthHz / 2 + 1e-6)
      .reduce((sum, line) => sum + line.amplitude ** 2, 0)
  );

  let width = $state(INITIAL_WIDTH);
  const reach = $derived((bandwidthHz * VIEW_SHARE) / KHZ);
  const frame = $derived(plotFrame(width, { height: 300, top: 96, left: 40, bottom: 50 }));
  const x = $derived(scaleLinear([-reach, reach], [frame.left, frame.right]));
  const y = $derived(scaleLinear([0, 1], [frame.bottom, frame.top]));
  const linePaths = $derived(
    lines
      .filter((line) => Math.abs(line.offsetHz) / KHZ < reach)
      .map((line) => `M${x(line.offsetHz / KHZ).toFixed(1)} ${frame.bottom}V${y(line.amplitude).toFixed(1)}`)
      .join('')
  );
  const blocks = $derived(
    [
      { from: -bandwidthHz / 2, to: -deviationHz, name: 'Ton', value: audioHz, kind: 'audio' },
      { from: -deviationHz, to: 0, name: 'Hub', value: deviationHz, kind: 'deviation' },
      { from: 0, to: deviationHz, name: 'Hub', value: deviationHz, kind: 'deviation' },
      { from: deviationHz, to: bandwidthHz / 2, name: 'Ton', value: audioHz, kind: 'audio' }
    ].map((block) => {
      const x0 = x(block.from / KHZ);
      const x1 = x(block.to / KHZ);
      const long = `${block.name} ${shortFrequency(block.value)}`;
      const fits = (text: string) => measureText(text, 12, 600) + 8 <= x1 - x0;
      return { ...block, x0, x1, text: fits(long) ? long : fits(block.name) ? block.name : '' };
    })
  );

  function applyPreset(preset: Preset) {
    deviationHz = preset.deviationHz;
    audioHz = preset.audioHz;
    activePreset = preset.id;
  }
</script>

<WidgetFrame
  title="Carson-Regel: Bandbreite einer FM-Aussendung"
  description={`Die belegte Bandbreite von ${formatFrequency(bandwidthHz)} setzt sich auf jeder Seite des Trägers aus dem Hub von ${formatFrequency(deviationHz)} und der höchsten Modulationsfrequenz von ${formatFrequency(audioHz)} zusammen. Darunter liegen die Spektrallinien eines einzelnen Tons.`}
  footnote="Das Linienspektrum gilt für einen einzelnen Ton bei der höchsten Modulationsfrequenz (Besselfunktionen). Außerhalb von B bleiben wenige Prozent der Leistung (ITU-R SM.328)."
>
  <Plot {frame} bind:width>
    <Dimension
      from={x(-bandwidthHz / 2 / KHZ)}
      to={x(bandwidthHz / 2 / KHZ)}
      at={26}
      label="B = {shortFrequency(bandwidthHz)}"
    />
    {#each blocks as block, i (i)}
      <rect
        x={block.x0 + 0.5}
        y={ROW_TOP}
        width={Math.max(0, block.x1 - block.x0 - 1)}
        height={ROW_HEIGHT}
        class={block.kind}
      />
      <text x={(block.x0 + block.x1) / 2} y={ROW_TOP + 17.5} text-anchor="middle" class="{block.kind}-name">
        {block.text}
      </text>
    {/each}
    {#each [-bandwidthHz / 2, bandwidthHz / 2] as edge (edge)}
      <line x1={x(edge / KHZ)} x2={x(edge / KHZ)} y1={ROW_TOP + ROW_HEIGHT} y2={frame.bottom} class="edge" />
    {/each}
    <Axis scale={y} side="left" format={(v) => shortNumber(v)} title="Amplitude" values={[0, 0.5, 1]} />
    <Axis scale={x} side="bottom" format={(v) => shortNumber(v)} title="Ablage vom Träger in kHz" grid={false} />
    <path d={linePaths} class="line" />
  </Plot>

  {#snippet controls()}
    <div class="presets" role="group" aria-label="Beispiele übernehmen">
      {#each PRESETS as preset (preset.id)}
        <Button
          size="sm"
          variant={activePreset === preset.id ? 'primary' : 'secondary'}
          pressed={activePreset === preset.id}
          onclick={() => applyPreset(preset)}
        >
          {preset.label}
        </Button>
      {/each}
      {#if activeNote}<p class="note">{activeNote}</p>{/if}
    </div>
    <NumberInput
      label="Frequenzhub Δf"
      bind:value={deviationHz}
      bind:unit={deviationUnit}
      units={UNITS}
      min={DEVIATION_MIN_HZ}
      max={DEVIATION_MAX_HZ}
      onchange={() => (activePreset = null)}
    />
    <NumberInput
      label="Höchste Modulationsfrequenz"
      bind:value={audioHz}
      bind:unit={audioUnit}
      units={UNITS}
      min={AUDIO_MIN_HZ}
      max={AUDIO_MAX_HZ}
      onchange={() => (activePreset = null)}
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Belegte Bandbreite B = 2·(Δf + f_max)"
      value={formatFrequency(bandwidthHz)}
      emphasis="hero"
      copyable={false}
    />
    <ResultCard
      label="Modulationsindex β = Δf/f_max"
      value={formatNumber(index, 2)}
      hint={index > WIDEBAND_INDEX ? 'Breitband-FM (β > 1)' : 'Schmalband-FM (β ≤ 1)'}
      copyable={false}
    />
    <ResultCard
      label="Leistung des Tons innerhalb von B"
      value={formatFixed(share * 100, 1)}
      unit="%"
      copyable={false}
    />
  {/snippet}

  {#snippet dataTable()}
    <table>
      <caption>Belegte Bandbreite nach Carson</caption>
      <thead>
        <tr>
          <th scope="col">Fall</th><th scope="col">Hub</th><th scope="col">Höchste Modulationsfrequenz</th>
          <th scope="col">Bandbreite</th>
        </tr>
      </thead>
      <tbody>
        {#each [{ label: 'Eingestellt', deviationHz, audioHz }, ...PRESETS] as row (row.label)}
          <tr>
            <th scope="row">{row.label}</th>
            <td>{formatFrequency(row.deviationHz)}</td>
            <td>{formatFrequency(row.audioHz)}</td>
            <td>{formatFrequency(carsonBandwidthHz(row.deviationHz, row.audioHz))}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/snippet}
</WidgetFrame>

<style>
  .presets {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
  }

  .note {
    margin: 0;
    font-size: var(--font-size-sm);
    color: var(--color-ink-muted);
  }

  .deviation {
    fill: var(--color-step-3);
  }

  .audio {
    fill: var(--color-step-1);
  }

  .deviation-name {
    font-weight: 600;
    fill: var(--color-surface);
  }

  .audio-name {
    font-weight: 600;
    fill: var(--color-ink);
  }

  .edge {
    stroke: var(--color-ink);
    stroke-width: 1.5;
    stroke-dasharray: 6 4;
  }

  .line {
    fill: none;
    stroke: var(--color-series-1);
    stroke-width: 2;
  }
</style>
