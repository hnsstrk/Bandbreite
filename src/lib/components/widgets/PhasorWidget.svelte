<script lang="ts">
  /**
   * Zeigerdiagramm: Die Kurven stehen still, die Zeitmarke wandert nach rechts
   * und die Zeiger drehen mit. Waagerechte Linien verbinden jede Zeigerspitze mit
   * ihrem Punkt auf der Kurve; beide Felder haben denselben senkrechten Maßstab.
   * Der Winkel φ erscheint zweimal: als Bogen und als Abstand auf der Zeitachse.
   * Gerechnet wird in PhasorModel.ts.
   */
  import { scaleLinear } from 'd3-scale';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { AnimationLoop } from '$lib/components/knowledge/animationLoop.svelte';
  import { Axis, Cursor, Dimension, INITIAL_WIDTH, Plot, SERIES, Series, plotFrame } from '$lib/components/plot';
  import Slider from '$lib/components/ui/Slider.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import { formatLocaleNumber, formatNumber } from '$lib/utils/formatting';
  import Arrow from './Arrow.svelte';
  import SceneLabel from './SceneLabel.svelte';
  import { PHASOR_LIMITS, degToRad, phasorNames, phasorPoint, phasorSum, radToDeg, waveSamples } from './PhasorModel';
  import { arcPath, linePath, type Point } from './shapes';

  /** Dauer einer vollen Umdrehung (ms) */
  const CYCLE_MS = 4000;
  const CYCLES = 2;
  const SAMPLES = 241;
  /** Startbild: Beide Zeiger stehen schräg, keiner auf einer Achse. */
  const START_PERIODS = 0.07;
  /** Größte Summe zweier Zeiger mit Amplitude 1; die Skala bleibt dadurch ruhig. */
  const RANGE = 2;
  /** Pixel je Amplitude 1, in beiden Feldern gleich */
  const UNIT = 66;
  const PHASOR_SIZE = 2 * RANGE * UNIT + 24;
  /** Ab dieser Breite steht das Zeigerbild neben den Kurven. */
  const SIDE_BY_SIDE = 700;
  const HEAD = 34;
  const TICKS = [0, 0.5, 1, 1.5, 2];

  let amplitude1 = $state<number>(PHASOR_LIMITS.amplitude.default);
  let amplitude2 = $state<number>(0.7);
  let phase2Deg = $state<number>(PHASOR_LIMITS.phaseDeg.default);

  const loop = new AnimationLoop();
  loop.playing = false;
  loop.elapsedMs = START_PERIODS * CYCLE_MS;
  $effect(() => loop.attach());

  /** Zeit in Perioden, 0 … 2 */
  const time = $derived((loop.elapsedMs / CYCLE_MS) % CYCLES);
  const omegaT = $derived(time * 2 * Math.PI);
  function handleTimeChange(periods: number) {
    loop.playing = false;
    loop.elapsedMs = Math.min(periods, CYCLES - 1e-6) * CYCLE_MS;
  }

  const phase2Rad = $derived(degToRad(phase2Deg));
  const sum = $derived(phasorSum(amplitude1, 0, amplitude2, phase2Rad));

  /** Löschen sich beide aus, hat die Summe keine Richtung. */
  const sumPhaseLabel = $derived(sum.amplitude < 1e-6 ? 'keine, Summe null' : `${formatNumber(sum.phaseDeg, 1)}°`);

  let width = $state(INITIAL_WIDTH);
  const wide = $derived(width >= SIDE_BY_SIDE);
  const top = $derived(HEAD + (wide ? 0 : PHASOR_SIZE + 24));
  const frame = $derived(
    plotFrame(width, {
      height: top + 2 * RANGE * UNIT + (wide ? 34 : 52),
      left: wide ? PHASOR_SIZE + 52 : 30,
      right: 58,
      top,
      bottom: wide ? 34 : 52
    })
  );
  const x = $derived(scaleLinear([0, CYCLES], [frame.left, frame.right]));
  const y = $derived(scaleLinear([-RANGE, RANGE], [frame.bottom, frame.top]));
  const center = $derived<Point>(wide ? [PHASOR_SIZE / 2, y(0)] : [width / 2, HEAD + PHASOR_SIZE / 2 - 12]);
  const place = ({ x: right, y: up }: { x: number; y: number }): Point => [
    center[0] + right * UNIT,
    center[1] - up * UNIT
  ];

  const names = $derived(phasorNames(amplitude1, amplitude2, phase2Rad, omegaT));
  const phasors = $derived(
    [
      { id: 'u1' as const, name: 'u₁', color: SERIES[0], amplitude: amplitude1, phaseRad: 0 },
      { id: 'u2' as const, name: 'u₂', color: SERIES[2], amplitude: amplitude2, phaseRad: phase2Rad },
      { id: 'summe' as const, name: 'Summe', color: SERIES[1], amplitude: sum.amplitude, phaseRad: sum.phaseRad }
    ].map((entry) => {
      const point = phasorPoint(entry.amplitude, entry.phaseRad, omegaT);
      return {
        ...entry,
        value: point.y,
        tip: place(point),
        label: place(names[entry.id]),
        points: waveSamples(entry.amplitude, entry.phaseRad, 0, CYCLES, SAMPLES).map((s) => ({
          x: s.u * CYCLES,
          y: s.value
        }))
      };
    })
  );
  const lines = $derived(phasors.map(({ id, name, color, points }) => ({ id, label: name, color, points })));

  /** Scheitel in der zweiten Periode: Dort liegen beide für jedes φ im Bild. */
  const peak1 = 1.25;
  const peak2 = $derived(peak1 - phase2Deg / 360);
  const shiftVisible = $derived(Math.abs(phase2Deg) >= 5 && amplitude1 > 0 && amplitude2 > 0);
  const arcStartDeg = $derived(radToDeg(omegaT));
  const arcMiddle = $derived.by(() => {
    // Die Summe liegt näher am längeren Zeiger; die Zahl weicht zum kürzeren aus.
    const angle = omegaT + phase2Rad * (amplitude1 >= amplitude2 ? 0.75 : 0.25);
    return place({ x: Math.cos(angle) * 0.6, y: Math.sin(angle) * 0.6 });
  });
</script>

<WidgetFrame
  title="Zeigerdiagramm: Sinus, Amplitude, Phase"
  description="Links drehen sich zwei Zeiger gleicher Frequenz und ihre Summe gegen den Uhrzeigersinn. Rechts stehen die zugehörigen Sinuskurven über zwei Perioden; eine Zeitmarke wandert nach rechts. Waagerechte Linien führen von jeder Zeigerspitze zum Momentanwert auf der Kurve. Ein voreilender Zeiger erreicht seinen Scheitel früher."
  playable
  playing={loop.playing}
  reducedMotion={loop.reducedMotion}
  ontoggle={() => loop.toggle()}
  interactive
  footnote="Beide Schwingungen haben dieselbe Frequenz. Nur dann bleibt der Winkel zwischen den Zeigern gleich. Amplituden sind auf 1 normiert."
>
  <Plot {frame} bind:width>
    <SceneLabel x={0} y={14} tone="title">Zeiger, ωt = {formatNumber((omegaT * 180) / Math.PI, 0)}°</SceneLabel>
    {#each [1, RANGE] as level (level)}
      <circle cx={center[0]} cy={center[1]} r={level * UNIT} class="ring" />
    {/each}
    <path
      d={linePath([place({ x: -RANGE, y: 0 }), place({ x: RANGE, y: 0 })]) +
        linePath([place({ x: 0, y: -RANGE }), place({ x: 0, y: RANGE })])}
      class="axes"
    />
    <Axis
      scale={x}
      side="bottom"
      values={TICKS}
      format={(t) => (t === 0 ? '0' : `${formatLocaleNumber(t, { maxFrac: 1 })} T`)}
      grid={false}
      title="Zeit t"
    />
    <Axis
      scale={y}
      side="left"
      values={[-2, -1, 0, 1, 2]}
      format={(v) => formatLocaleNumber(v)}
      title={wide ? undefined : 'Momentanwert'}
    />
    {#if wide}<SceneLabel x={frame.left - 24} y={14} tone="title">Momentanwerte</SceneLabel>{/if}
    <line x1={frame.left} x2={frame.right} y1={Math.round(y(0)) + 0.5} y2={Math.round(y(0)) + 0.5} class="axes" />
    {#if shiftVisible}
      {@const at = y(1) - 40}
      {#each [{ t: peak1, a: amplitude1 }, { t: peak2, a: amplitude2 }] as peak (peak.t)}
        <line x1={x(peak.t)} x2={x(peak.t)} y1={y(peak.a) - 3} y2={at} class="ring" />
      {/each}
      <Dimension
        from={x(peak1)}
        to={x(peak2)}
        {at}
        label="φ₂: {formatLocaleNumber(Math.abs(phase2Deg) / 360, { maxFrac: 2 })} T"
      />
    {/if}
    <Series {x} {y} {lines} />
    {#if wide}
      {#each phasors as { id, tip, value, color } (id)}
        <line x1={tip[0]} x2={x(time)} y1={tip[1]} y2={y(value)} stroke={color} class="link" />
      {/each}
    {/if}
    <Cursor
      scale={x}
      value={time}
      onchange={handleTimeChange}
      label="Zeitpunkt in Perioden"
      format={(t) => `t = ${formatNumber(t, 2)} T`}
      snap={(t) => Math.round(t * 100) / 100}
    />
    {#each phasors as { id, value, color } (id)}
      <circle cx={x(time)} cy={y(value)} r="4.5" fill={color} class="dot" />
    {/each}
    <path d={linePath([phasors[0].tip, phasors[2].tip, phasors[1].tip])} class="parallelogram" />
    {#if shiftVisible}
      <path d={arcPath(center, 0.42 * UNIT, arcStartDeg, arcStartDeg + phase2Deg)} class="angle" />
    {/if}
    {#each phasors as { id, name, tip, label, color, amplitude } (id)}
      <Arrow from={center} to={tip} {color} width={id === 'summe' ? 3.5 : 2.5} head={11} />
      {#if amplitude > 0.15}
        <SceneLabel x={label[0]} y={label[1] + 4} anchor="middle" tone="title">{name}</SceneLabel>
      {/if}
    {/each}
    {#if shiftVisible && Math.abs(phase2Deg) >= 25}
      <SceneLabel x={arcMiddle[0]} y={arcMiddle[1] + 4} anchor="middle">φ₂</SceneLabel>
    {/if}
  </Plot>

  {#snippet dataTable()}
    <table>
      <caption>Zeiger und Summe bei den eingestellten Werten</caption>
      <tbody>
        <tr><th>Amplitude Û₁</th><td>{formatNumber(amplitude1, 2)} (Phase 0°)</td></tr>
        <tr><th>Amplitude Û₂</th><td>{formatNumber(amplitude2, 2)}</td></tr>
        <tr><th>Zeitpunkt t</th><td>{formatNumber(time, 2)} T</td></tr>
        <tr><th>Phasenverschiebung φ₂</th><td>{formatNumber(phase2Deg, 0)}°</td></tr>
        <tr><th>Summenamplitude</th><td>{formatNumber(sum.amplitude, 3)}</td></tr>
        <tr><th>Summenphase</th><td>{sumPhaseLabel}</td></tr>
        <tr><th>Momentanwert der Summe</th><td>{formatNumber(phasors[2].value, 3)}</td></tr>
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Slider
      label="Amplitude Û₁"
      bind:value={amplitude1}
      min={PHASOR_LIMITS.amplitude.min}
      max={PHASOR_LIMITS.amplitude.max}
      step={0.05}
      format={(v) => formatNumber(v, 2)}
      unitSymbol="normiert"
    />
    <Slider
      label="Amplitude Û₂"
      bind:value={amplitude2}
      min={PHASOR_LIMITS.amplitude.min}
      max={PHASOR_LIMITS.amplitude.max}
      step={0.05}
      format={(v) => formatNumber(v, 2)}
      unitSymbol="normiert"
    />
    <Slider
      label="Phasenverschiebung φ₂"
      bind:value={phase2Deg}
      min={PHASOR_LIMITS.phaseDeg.min}
      max={PHASOR_LIMITS.phaseDeg.max}
      step={1}
      format={(v) => `${formatNumber(v, 0)}°`}
      unitSymbol="Grad"
      ticks={[
        { at: -180, label: '−180°' },
        { at: 0, label: '0°' },
        { at: 180, label: '180°' }
      ]}
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Summenamplitude"
      value={formatNumber(sum.amplitude, 3)}
      emphasis="hero"
      hint="√(Û₁² + Û₂² + 2·Û₁·Û₂·cos φ₂)"
      copyable={false}
    />
    <ResultCard label="Summenphase" value={sumPhaseLabel} copyable={false} />
    <ResultCard
      label="Momentanwert u(t)"
      value={formatNumber(phasors[2].value, 3)}
      hint="senkrechte Projektion des Summenzeigers"
      copyable={false}
    />
  {/snippet}
</WidgetFrame>

<style>
  .ring {
    fill: none;
    stroke: var(--color-line);
  }

  .axes {
    fill: none;
    stroke: var(--color-axis);
  }

  .link {
    opacity: 0.6;
  }

  .dot {
    stroke: var(--color-surface);
    pointer-events: none;
  }

  .parallelogram {
    fill: none;
    stroke: var(--color-ink-muted);
    stroke-dasharray: 4 3;
  }

  .angle {
    fill: none;
    stroke: var(--color-ink);
  }
</style>
