<script lang="ts">
  /**
   * Polardiagramm-Generator: Bauform wählen, Muster ansehen, Kennwerte
   * ablesen. Dipole zeigen ihre beiden Hauptebenen nebeneinander, Richtantennen
   * und Gruppen neben dem Polardiagramm den Pegel über dem Winkel. Die Muster sind analytisch (Dipol, Kurzdipol, Gruppenfaktor)
   * oder parametrisiert (Yagi und Parabol als Gaußkeule aus dem Gewinn).
   */
  import { untrack } from 'svelte';
  import ChartFrame from '$lib/components/charts/ChartFrame.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import Slider from '$lib/components/ui/Slider.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import AntennaCutPlot from './AntennaCutPlot.svelte';
  import AntennaPolarPlot from './AntennaPolarPlot.svelte';
  import { formatNumber } from '$lib/utils/formatting';
  import {
    PATTERN_FLOOR_DB,
    arrayGainDbi,
    beamwidthFromGainDeg,
    dbiToDbd,
    frontToBackRatioDb,
    gratingLobeSpacingWavelengths,
    halfPowerBeamwidthDeg,
    mainLobeAngleDeg,
    samplePattern,
    type PatternConfig,
    type PatternType
  } from '$lib/utils/antennaMath';
  import { GAIN_DIPOLE_DBI } from '$lib/data/antennas';
  import {
    ARRAY_MAX_ELEMENTS,
    ARRAY_MAX_SPACING,
    ARRAY_MAX_STEER_DEG,
    ARRAY_MIN_ELEMENTS,
    ARRAY_MIN_SPACING,
    ARRAY_MIN_STEER_DEG,
    PATTERN_CHOICES,
    PATTERN_STEP_DEG,
    PATTERN_VIEWS
  } from './AntennaPatternOptions';

  interface Props {
    /** Anfangs gewählte Bauform */
    initialType?: PatternType;
  }

  let { initialType = 'dipol' }: Props = $props();

  let type = $state<PatternType>(untrack(() => initialType));
  let scale = $state<'db' | 'linear'>('db');
  let gainDbi = $state(12);
  let elementCount = $state(4);
  let spacing = $state(0.5);
  let steerDeg = $state(90);

  const choice = $derived(PATTERN_CHOICES.find((entry) => entry.id === type) ?? PATTERN_CHOICES[0]);
  const adjustable = $derived(choice.gainMinDbi !== undefined);
  /** Dipole und Kugelstrahler: zweite Ebene statt Winkelkurve */
  const twoPlanes = $derived(!adjustable && type !== 'array');
  /** Quer zum Draht strahlt ein Dipol in alle Richtungen gleich. */
  const roundSamples = samplePattern({ type: 'isotrop' }, PATTERN_STEP_DEG);
  /** Ab dieser Breite stehen die Bilder nebeneinander. */
  const SIDE_BY_SIDE = 640;
  const POLAR_MAX = 440;

  function selectType(next: PatternType) {
    type = next;
    const entry = PATTERN_CHOICES.find((item) => item.id === next);
    if (entry?.gainMinDbi !== undefined && entry.gainMaxDbi !== undefined) {
      gainDbi = Math.min(Math.max(gainDbi, entry.gainMinDbi), entry.gainMaxDbi);
    }
  }

  const config = $derived<PatternConfig>({
    type,
    beamwidthDeg: adjustable ? beamwidthFromGainDeg(gainDbi) : undefined,
    frontToBackDb: choice.frontToBackDb,
    elementCount,
    spacingWavelengths: spacing,
    steerDeg
  });

  const samples = $derived(samplePattern(config, PATTERN_STEP_DEG));
  const beamwidth = $derived(halfPowerBeamwidthDeg(samples));
  const frontToBack = $derived(frontToBackRatioDb(samples));
  const mainLobe = $derived(mainLobeAngleDeg(samples));
  const omnidirectional = $derived(beamwidth >= 360);

  /** Gewinnschätzung: fest, eingestellt oder aus der Elementzahl. */
  const gainEstimateDbi = $derived(
    type === 'array' ? arrayGainDbi(GAIN_DIPOLE_DBI, elementCount) : adjustable ? gainDbi : (choice.fixedGainDbi ?? 0)
  );

  const description = $derived(
    `Polardiagramm ${choice.label}: Hauptstrahlrichtung ${formatNumber(mainLobe, 0)} Grad, ` +
      `Halbwertsbreite ${omnidirectional ? 'rundum gleich' : `${formatNumber(beamwidth, 1)} Grad`}, ` +
      `Gewinn rund ${formatNumber(gainEstimateDbi, 1)} dBi.`
  );
</script>

<div class="widget">
  <div class="types" role="group" aria-label="Antennenbauform wählen">
    {#each PATTERN_CHOICES as entry (entry.id)}
      <Button
        size="sm"
        variant={type === entry.id ? 'primary' : 'secondary'}
        pressed={type === entry.id}
        onclick={() => selectType(entry.id)}
      >
        {entry.label}
      </Button>
    {/each}
  </div>

  <p class="hint">{choice.hint}</p>

  <ChartFrame
    {description}
    minWidth={0}
    footnote="Yagi und Parabol: Gaußkeule mit Rückkeule, Breite aus dem Gewinn. Nebenkeulen: gleichmäßig ausgeleuchtete Kreisapertur. Gruppe: Gruppenfaktor ohne Einzelstrahler."
  >
    {#snippet readout()}
      <ResultCard
        label="Halbwertsbreite"
        value={omnidirectional ? 'keine, rundum gleich' : `${formatNumber(beamwidth, 1)}°`}
        emphasis="hero"
        copyable={false}
      />
      <ResultCard
        label="Gewinn"
        value={formatNumber(gainEstimateDbi, 1)}
        unit="dBi"
        secondary={`= ${formatNumber(dbiToDbd(gainEstimateDbi), 1)} dBd`}
      />
      <ResultCard label="Vor-Rück-Verhältnis" value={formatNumber(frontToBack, 1)} unit="dB" />
      <ResultCard
        label="Hauptrichtung"
        value={omnidirectional ? 'keine' : `${formatNumber(mainLobe, 0)}°`}
        copyable={false}
      />
    {/snippet}
    {#snippet controls()}
      {#if adjustable}
        <Slider
          label="Gewinn"
          bind:value={gainDbi}
          min={choice.gainMinDbi ?? 0}
          max={choice.gainMaxDbi ?? 20}
          step={0.5}
          format={(value) => `${formatNumber(value, 1)} dBi`}
          unitSymbol="dBi"
          hint="Die Halbwertsbreite folgt daraus über θ ≈ √(41253 / G)."
        />
      {/if}
      {#if type === 'array'}
        <Slider
          label="Elementzahl N"
          bind:value={elementCount}
          min={ARRAY_MIN_ELEMENTS}
          max={ARRAY_MAX_ELEMENTS}
          step={1}
          format={(value) => formatNumber(value, 0)}
        />
        <Slider
          label="Elementabstand d/λ"
          bind:value={spacing}
          min={ARRAY_MIN_SPACING}
          max={ARRAY_MAX_SPACING}
          step={0.05}
          format={(value) => `${formatNumber(value, 2)} λ`}
          hint={`Bei diesem Schwenkwinkel entstehen ab d = ${formatNumber(gratingLobeSpacingWavelengths(steerDeg), 2)} λ zusätzliche Hauptkeulen (Gitterkeulen).`}
        />
        <Slider
          label="Schwenkwinkel"
          bind:value={steerDeg}
          min={ARRAY_MIN_STEER_DEG}
          max={ARRAY_MAX_STEER_DEG}
          step={1}
          format={(value) => `${formatNumber(value, 0)}°`}
          unitSymbol="Grad"
        />
      {/if}
      <div class="scale" role="group" aria-label="Skala der radialen Achse">
        <span class="scale-label">Skala</span>
        <Button
          size="sm"
          variant={scale === 'db' ? 'primary' : 'secondary'}
          pressed={scale === 'db'}
          onclick={() => (scale = 'db')}>dB</Button
        >
        <Button
          size="sm"
          variant={scale === 'linear' ? 'primary' : 'secondary'}
          pressed={scale === 'linear'}
          onclick={() => (scale = 'linear')}>linear</Button
        >
      </div>
    {/snippet}
    {#snippet children(stageWidth)}
      {@const usable = Math.max(280, stageWidth - 24)}
      {@const wide = stageWidth >= SIDE_BY_SIDE && type !== 'isotrop'}
      {@const polarWidth = wide ? Math.min(POLAR_MAX, (usable - 32) / 2) : usable}
      <div class="planes" class:planes--wide={wide} style:--polar="{polarWidth}px">
        <AntennaPolarPlot
          width={polarWidth}
          title={PATTERN_VIEWS[type].title}
          {samples}
          {scale}
          source={PATTERN_VIEWS[type].source}
          floorDb={PATTERN_FLOOR_DB}
          mainLobeDeg={mainLobe}
          beamwidthDeg={omnidirectional ? undefined : beamwidth}
        />
        {#if type === 'isotrop'}
          <!-- Der Kugelstrahler sieht in jeder Ebene gleich aus. -->
        {:else if twoPlanes}
          <AntennaPolarPlot
            width={polarWidth}
            title="H-Ebene: Draht von der Stirnseite"
            samples={roundSamples}
            {scale}
            source="draht-stirn"
            floorDb={PATTERN_FLOOR_DB}
          />
        {:else}
          <AntennaCutPlot
            width={wide ? usable - polarWidth - 32 : usable}
            height={wide ? 400 : 300}
            {config}
            mainLobeDeg={mainLobe}
            beamwidthDeg={beamwidth}
          />
        {/if}
      </div>
    {/snippet}
    {#snippet dataTable()}
      <table>
        <caption>Kennwerte des dargestellten Richtdiagramms</caption>
        <tbody>
          <tr><th scope="row">Bauform</th><td>{choice.label}</td></tr>
          <tr><th scope="row">Gewinn</th><td>{formatNumber(gainEstimateDbi, 1)} dBi</td></tr>
          <tr>
            <th scope="row">Halbwertsbreite</th>
            <td>{omnidirectional ? 'rundum gleich' : `${formatNumber(beamwidth, 1)}°`}</td>
          </tr>
          <tr><th scope="row">Vor-Rück-Verhältnis</th><td>{formatNumber(frontToBack, 1)} dB</td></tr>
          <tr><th scope="row">Hauptstrahlrichtung</th><td>{formatNumber(mainLobe, 0)}°</td></tr>
        </tbody>
      </table>
    {/snippet}
  </ChartFrame>
</div>

<style>
  .widget {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .types {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .planes {
    display: grid;
    gap: 1rem 2rem;
    align-items: center;
    justify-content: center;
  }

  .planes--wide {
    grid-template-columns: var(--polar) auto;
  }

  .scale {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .scale-label {
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    color: var(--color-ink);
  }

  .hint {
    margin: 0;
    font-size: var(--font-size-sm);
    color: var(--color-ink-subtle);
  }
</style>
