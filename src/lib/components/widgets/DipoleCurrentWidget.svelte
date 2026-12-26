<script lang="ts">
  /**
   * Strom und Spannung auf einem mittengespeisten Dipol. Oben fließt der Strom
   * als Pfeile im Draht, darunter steht die Spannung mit Plus und Minus an den
   * Enden, daneben der zeitliche Versatz von 90°. Gerechnet wird in
   * DipoleCurrentModel.ts, gezeichnet in DipoleWireField.svelte.
   */
  import { scaleLinear } from 'd3-scale';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { AnimationLoop } from '$lib/components/knowledge/animationLoop.svelte';
  import { Axis, Cursor, Dimension, Plot, SERIES, Series, plotFrame } from '$lib/components/plot';
  import Slider from '$lib/components/ui/Slider.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import { formatLocaleNumber, formatNumber, formatPercentage } from '$lib/utils/formatting';
  import {
    DIPOLE_LIMITS,
    HALF_WAVE_RESISTANCE_OHM,
    dipoleSamples,
    feedCurrentFraction,
    feedImpedanceNote,
    feedShortLabel,
    isShortDipole,
    shortDipoleResistanceOhm
  } from './DipoleCurrentModel';
  import DipoleWireField from './DipoleWireField.svelte';
  import SceneLabel from './SceneLabel.svelte';

  /** Dauer einer vollen Schwingung (ms) */
  const CYCLE_MS = 4000;
  /** Startbild bei ωt = 45°: Strom und Spannung sind beide zu sehen. */
  const START_PERIODS = 0.125;
  /** Ab dieser Bühnenbreite steht der Zeitverlauf neben dem Draht. */
  const SIDE_BY_SIDE = 820;
  const TIME_WIDTH = 300;
  const TIME_STEPS = Array.from({ length: 73 }, (_, i) => i / 72);

  let lengthWavelengths = $state<number>(DIPOLE_LIMITS.lengthWavelengths.default);

  const loop = new AnimationLoop();
  loop.playing = false;
  loop.elapsedMs = START_PERIODS * CYCLE_MS;
  $effect(() => loop.attach());

  /** Zeit in Perioden, 0 … 1 */
  const time = $derived((loop.elapsedMs / CYCLE_MS) % 1);
  const omegaT = $derived(time * 2 * Math.PI);
  function handleTimeChange(periods: number) {
    loop.playing = false;
    loop.elapsedMs = Math.min(periods, 1 - 1e-6) * CYCLE_MS;
  }

  const samples = $derived(dipoleSamples(lengthWavelengths));
  const feedFraction = $derived(feedCurrentFraction(lengthWavelengths));
  const shortResistance = $derived(shortDipoleResistanceOhm(lengthWavelengths));
  const note = $derived(feedImpedanceNote(lengthWavelengths));

  let timeWidth = $state(TIME_WIDTH);
  const frame = $derived(plotFrame(timeWidth, { height: 250, left: 30, right: 76, top: 60, bottom: 50 }));
  const x = $derived(scaleLinear([0, 1], [frame.left, frame.right]));
  const y = $derived(scaleLinear([-1.1, 1.1], [frame.bottom, frame.top]));
  /** Momentanfaktoren der stehenden Welle: Strom cos(ωt), Spannung sin(ωt). */
  const lines = [
    {
      id: 'strom',
      label: 'Strom',
      color: SERIES[0],
      points: TIME_STEPS.map((t) => ({ x: t, y: Math.cos(2 * Math.PI * t) }))
    },
    {
      id: 'spannung',
      label: 'Spannung',
      color: SERIES[2],
      points: TIME_STEPS.map((t) => ({ x: t, y: Math.sin(2 * Math.PI * t) }))
    }
  ];
</script>

<WidgetFrame
  title="Dipol: Strom und Spannung auf dem Draht"
  description="Ein waagerechter, in der Mitte gespeister Dipol. Oben der Strom als Pfeile im Draht: In beiden Hälften fließt er in dieselbe Richtung, an den Enden ist er null. Unten die Spannung: Ein Ende ist positiv, das andere negativ. Daneben der Zeitverlauf; die Spannung folgt dem Strom eine Viertelperiode später."
  playable
  playing={loop.playing}
  reducedMotion={loop.reducedMotion}
  ontoggle={() => loop.toggle()}
  interactive
  stacked
  footnote="Sinusförmige Stromnäherung des dünnen Dipols (Balanis, Kap. 4.5). Strom auf sein Maximum bezogen, Spannung schematisch. Der wirkliche Widerstand am Speisepunkt hängt auch von Drahtdicke und Umgebung ab."
>
  {#snippet children(stageWidth)}
    {@const wide = stageWidth >= SIDE_BY_SIDE}
    {@const wireWidth = wide ? stageWidth - 24 - TIME_WIDTH - 32 : Math.max(280, stageWidth - 16)}
    <div class="stage" class:stage--split={wide}>
      <DipoleWireField width={wireWidth} {samples} {lengthWavelengths} {omegaT} />
      <Plot {frame} bind:width={timeWidth}>
        <SceneLabel x={0} y={14} tone="title">Zeitlicher Verlauf</SceneLabel>
        <Axis
          scale={x}
          side="bottom"
          values={[0, 0.25, 0.5, 0.75, 1]}
          format={(t) => (t === 0 ? '0' : `${formatLocaleNumber(t, { maxFrac: 2 })} T`)}
          grid={false}
          title="Zeit t"
        />
        <Axis scale={y} side="left" values={[-1, 0, 1]} format={(v) => formatLocaleNumber(v)} />
        <Dimension from={x(0)} to={x(0.25)} at={frame.top - 6} label="¼ T" />
        <Series {x} {y} {lines} />
        <Cursor
          scale={x}
          value={time}
          onchange={handleTimeChange}
          label="Zeitpunkt in Perioden"
          format={(t) => `ωt = ${formatNumber(t * 360, 0)}°`}
          snap={(t) => Math.round(t * 72) / 72}
        />
      </Plot>
    </div>
  {/snippet}

  {#snippet dataTable()}
    <table>
      <caption>Strom- und Spannungsverteilung des Dipols</caption>
      <tbody>
        <tr><th>Drahtlänge</th><td>{formatNumber(lengthWavelengths, 2)}·λ</td></tr>
        <tr><th>Halbe Länge (je Schenkel)</th><td>{formatNumber(lengthWavelengths / 2, 3)}·λ</td></tr>
        <tr><th>Strom im Speisepunkt</th><td>{formatPercentage(feedFraction * 100, 1)} des Maximums</td></tr>
        <tr><th>Fußpunkt</th><td>{note}</td></tr>
        <tr>
          <th>Strahlungswiderstand</th>
          <td>
            {isShortDipole(lengthWavelengths)
              ? `${formatNumber(shortResistance, 2)} Ω (kurzer Dipol, 20·π²·(L/λ)²)`
              : `beim λ/2-Dipol ${formatNumber(HALF_WAVE_RESISTANCE_OHM, 1)} Ω`}
          </td>
        </tr>
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Slider
      label="Drahtlänge L in Wellenlängen"
      bind:value={lengthWavelengths}
      min={DIPOLE_LIMITS.lengthWavelengths.min}
      max={DIPOLE_LIMITS.lengthWavelengths.max}
      step={0.01}
      format={(v) => `${formatNumber(v, 2)}·λ`}
      unitSymbol="Wellenlängen"
      ticks={[
        { at: 0.25, label: 'λ/4' },
        { at: 0.5, label: 'λ/2' },
        { at: 1, label: 'λ' },
        { at: 1.5, label: '3λ/2' }
      ]}
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Strom im Speisepunkt"
      value={formatPercentage(feedFraction * 100, 1)}
      emphasis="hero"
      hint="bezogen auf das Strommaximum"
      copyable={false}
    />
    <ResultCard label="Fußpunktimpedanz" value={feedShortLabel(lengthWavelengths)} copyable={false} />
    <ResultCard
      label="Strahlungswiderstand λ/2-Dipol"
      value={formatNumber(HALF_WAVE_RESISTANCE_OHM, 1)}
      unit="Ω"
      hint={isShortDipole(lengthWavelengths)
        ? `kurzer Dipol: 20·π²·(L/λ)² = ${formatNumber(shortResistance, 2)} Ω`
        : 'die Näherung für kurze Dipole gilt nur bis λ/10'}
      copyable={false}
    />
  {/snippet}
</WidgetFrame>

<style>
  .stage {
    display: grid;
    gap: 1rem 2rem;
    align-items: center;
  }

  .stage--split {
    grid-template-columns: minmax(0, 1fr) 300px;
  }
</style>
