<script lang="ts">
  /**
   * OFDM-Unterträger: si-förmige Spektren im Abstand Δf = 1/T_u. Jede
   * Nullstelle eines Trägers liegt auf den Maxima aller anderen — deshalb
   * dürfen sie sich überlappen. Ein Frequenzfehler
   * verschiebt die Abtastlinie, dann sprechen die Nachbarn über. Gerechnet wird in
   * OfdmModel.ts.
   */
  import { scaleLinear } from 'd3-scale';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { Axis, Cursor, INITIAL_WIDTH, Plot, plotFrame, shortNumber } from '$lib/components/plot';
  import Slider from '$lib/components/ui/Slider.svelte';
  import MathText from '$lib/components/ui/MathText.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import { formatDataRate, formatFixed, formatFrequency, formatNumber } from '$lib/utils/formatting';
  import { clamp } from '$lib/utils/handlers';
  import OfdmReadout from './OfdmReadout.svelte';
  import OfdmSymbol from './OfdmSymbol.svelte';
  import { linePath, type Point } from './shapes';
  import {
    BITS_PER_SYMBOL_OPTIONS,
    LTE_SUBCARRIER_SPACING_HZ,
    OFDM_LIMITS,
    crosstalkDb,
    grossBitRateBps,
    nominalBandwidthHz,
    nullToNullBandwidthHz,
    sampledAmplitudes,
    sinc,
    symbolDurationS,
    targetCarrier
  } from './OfdmModel';

  const SIDE_BY_SIDE = 760;
  const HEIGHT = 330;
  const SAMPLES = 641;
  const ERROR_STEP = 0.01;
  const ERROR = OFDM_LIMITS.errorShare;

  let subcarriers = $state<number>(OFDM_LIMITS.subcarriers.default);
  let spacingHz = $state<number>(OFDM_LIMITS.spacingHz.default);
  let bitsValue = $state<string>('4');
  /** Frequenzfehler des Empfängers in Anteilen von Δf */
  let errorShare = $state<number>(ERROR.default);

  const bitsPerSymbol = $derived(Number(bitsValue));
  const symbolS = $derived(symbolDurationS(spacingHz));
  const nominalHz = $derived(nominalBandwidthHz(subcarriers, spacingHz));
  const nullToNullHz = $derived(nullToNullBandwidthHz(subcarriers, spacingHz));
  const bitRate = $derived(grossBitRateBps(subcarriers, bitsPerSymbol, spacingHz));
  const crosstalk = $derived(crosstalkDb(subcarriers, errorShare));
  const sampled = $derived(sampledAmplitudes(subcarriers, errorShare));
  const target = $derived(targetCarrier(subcarriers));
  /** Nummern der Träger, gezählt vom ausgewerteten */
  const offsets = $derived(Array.from({ length: subcarriers }, (_, index) => index - target));

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(plotFrame(width, { height: HEIGHT, left: 40, right: 12, bottom: 50 }));
  const x = $derived(scaleLinear([-target - 1.5, subcarriers - target + 0.5], [frame.left, frame.right]));
  const y = $derived(scaleLinear([0, 1.08], [frame.bottom, frame.top]));
  /** Kurven, die wichtigste zuletzt: eigener Träger (Rang 0), Nachbarn (1), übrige (2) */
  const curves = $derived.by(() => {
    const [from, to] = x.domain();
    return offsets
      .map((center) => ({
        center,
        rank: Math.min(Math.abs(center), 2),
        path: linePath(
          Array.from({ length: SAMPLES }, (_, k): Point => {
            const offset = from + ((to - from) * k) / (SAMPLES - 1);
            return [x(offset), y(Math.abs(sinc(offset - center)))];
          })
        )
      }))
      .sort((a, b) => b.rank - a.rank);
  });

  function handleErrorChange(next: number) {
    errorShare = clamp(next, ERROR.min, ERROR.max);
  }

  /** Symboldauer lesbar: Sekunden mit passender Vorsilbe. */
  function formatDuration(seconds: number): string {
    if (seconds >= 1e-3) return `${formatNumber(seconds * 1e3, 3)} ms`;
    if (seconds >= 1e-6) return `${formatNumber(seconds * 1e6, 2)} µs`;
    return `${formatNumber(seconds * 1e9, 1)} ns`;
  }
  const formatError = (share: number) => (share === 0 ? '0' : `${formatFixed(share * 100, 0)} % von Δf`);
  const crosstalkText = $derived(Number.isFinite(crosstalk) ? `${formatFixed(crosstalk, 1)} dB` : 'keins');
</script>

<WidgetFrame
  title="OFDM: orthogonale Unterträger"
  description="Die Spektren der Unterträger überlappen sich stark. Auf der Mittenfrequenz eines Trägers haben alle anderen eine Nullstelle, der Empfänger misst dort nur den eigenen. Liegt seine Frequenz daneben, sprechen die Nachbarn über. Darunter steht ein Symbol mit Schutzintervall auf der Zeitachse."
  interactive
  footnote="Die Träger stören sich nicht, solange ihr Abstand Δf gleich dem Kehrwert der nutzbaren Symboldauer ist. Schutzintervall wie bei LTE mit normalem Cyclic Prefix, 7 % der Symboldauer (3GPP TS 36.211, Tab. 6.12-1). Übersprechen als Leistungssumme bei unabhängigen Daten."
>
  {#snippet children(stageWidth)}
    <div class="stage" class:stage--split={stageWidth >= SIDE_BY_SIDE}>
      <div>
        <Plot {frame} bind:width>
          <Axis
            scale={y}
            side="left"
            format={(v) => shortNumber(v)}
            values={[0, 0.5, 1]}
            title="Betrag des Spektrums"
          />
          <Axis
            scale={x}
            side="bottom"
            format={(v) => shortNumber(v)}
            values={offsets}
            title="Ablage vom ausgewerteten Träger in Δf"
          />
          {#each curves as curve (curve.center)}<path d={curve.path} class="carrier rank-{curve.rank}" />{/each}
          <Cursor
            scale={x}
            bind:value={() => errorShare, handleErrorChange}
            label="Frequenzfehler in Δf"
            format={(v) => (v === 0 ? 'Abtastung' : `${formatFixed(v, 2)} Δf`)}
            snap={(v) => Math.round(v / ERROR_STEP) * ERROR_STEP}
          />
          {#each sampled as amplitude, index (index)}
            <circle cx={x(errorShare)} cy={y(amplitude)} r="4" class="sample" />
          {/each}
        </Plot>
      </div>
      <div>
        <OfdmReadout {offsets} {sampled} />
      </div>
      <div class="time">
        <OfdmSymbol {symbolS} {formatDuration} />
      </div>
    </div>
  {/snippet}

  {#snippet dataTable()}
    <table>
      <caption>OFDM-Parameter bei den eingestellten Werten</caption>
      <tbody>
        <tr><th>Zahl der Unterträger N</th><td>{formatNumber(subcarriers, 0)}</td></tr>
        <tr><th>Trägerabstand Δf</th><td>{formatFrequency(spacingHz, 2)}</td></tr>
        <tr><th><MathText text="Symboldauer T_u = 1/Δf" /></th><td>{formatDuration(symbolS)}</td></tr>
        <tr><th>Nominelle Bandbreite N·Δf</th><td>{formatFrequency(nominalHz, 2)}</td></tr>
        <tr><th>Bandbreite von Null zu Null</th><td>{formatFrequency(nullToNullHz, 2)}</td></tr>
        <tr><th>Bit je Unterträgersymbol</th><td>{formatNumber(bitsPerSymbol, 0)}</td></tr>
        <tr><th>Bruttodatenrate</th><td>{formatDataRate(bitRate)}</td></tr>
        <tr><th>Frequenzfehler</th><td>{formatError(errorShare)}</td></tr>
        <tr><th>Übersprechen der anderen Träger</th><td>{crosstalkText}</td></tr>
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Slider
      label="Zahl der Unterträger N"
      bind:value={subcarriers}
      min={OFDM_LIMITS.subcarriers.min}
      max={OFDM_LIMITS.subcarriers.max}
      step={1}
      format={(v) => formatNumber(v, 0)}
      unitSymbol="Träger"
    />
    <Slider
      label="Trägerabstand Δf"
      bind:value={spacingHz}
      min={OFDM_LIMITS.spacingHz.min}
      max={OFDM_LIMITS.spacingHz.max}
      step={500}
      format={(v) => formatFrequency(v, 1)}
      unitSymbol="Hz"
      ticks={[{ at: LTE_SUBCARRIER_SPACING_HZ, label: 'LTE 15 kHz' }]}
    />
    <Slider
      label="Frequenzfehler des Empfängers"
      bind:value={errorShare}
      min={ERROR.min}
      max={ERROR.max}
      step={ERROR_STEP}
      format={formatError}
      unitSymbol="Prozent des Trägerabstands"
    />
    <Select
      label="Modulation je Unterträger"
      bind:value={bitsValue}
      options={BITS_PER_SYMBOL_OPTIONS.map((option) => ({ value: option.value, label: option.label }))}
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Symboldauer T_u = 1/Δf"
      value={formatDuration(symbolS)}
      emphasis="hero"
      hint="je länger das Symbol, desto enger die Träger"
      copyable={false}
    />
    <ResultCard label="Belegte Bandbreite N·Δf" value={formatFrequency(nominalHz, 2)} copyable={false} />
    <ResultCard
      label="Bruttodatenrate"
      value={formatDataRate(bitRate)}
      hint="N · {formatNumber(bitsPerSymbol, 0)} Bit · Δf, ohne Schutzintervall"
      copyable={false}
    />
    <ResultCard
      label="Übersprechen der anderen Träger"
      value={crosstalkText}
      hint={Number.isFinite(crosstalk) ? 'gegen den eigenen Träger' : 'die Träger sind orthogonal'}
      copyable={false}
    />
  {/snippet}
</WidgetFrame>

<style>
  .stage {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
  }

  .stage--split {
    grid-template-columns: minmax(0, 2.2fr) minmax(0, 1fr);
  }

  .stage > div {
    min-width: 0;
  }

  .stage > .time {
    grid-column: 1 / -1;
  }

  .carrier {
    fill: none;
    stroke: var(--color-rest);
  }

  .rank-1 {
    stroke: var(--color-series-2);
    stroke-width: 1.5;
  }

  .rank-0 {
    stroke: var(--color-series-1);
    stroke-width: 2.5;
  }

  .sample {
    fill: var(--color-marker);
    stroke: var(--color-surface);
    stroke-width: 1.5;
    pointer-events: none;
  }
</style>
