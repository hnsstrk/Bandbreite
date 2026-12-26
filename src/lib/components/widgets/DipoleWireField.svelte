<script lang="ts">
  /**
   * Zwei Ansichten desselben Drahts: oben der Strom als Pfeile im Draht mit
   * Hüllkurve, unten die Spannung mit Vorzeichen an den Enden.
   */
  import { Dimension, Plot, SERIES, plotFrame } from '$lib/components/plot';
  import Arrow from './Arrow.svelte';
  import SceneLabel from './SceneLabel.svelte';
  import { feedShortLabel, type DipoleSample } from './DipoleCurrentModel';
  import { linePath, type Point } from './shapes';

  interface Props {
    width: number;
    samples: readonly DipoleSample[];
    lengthWavelengths: number;
    omegaT: number;
  }

  let { width, samples, lengthWavelengths, omegaT }: Props = $props();

  const HEIGHT = 366;
  /** Mittellinien der beiden Drähte */
  const CURRENT_Y = 98;
  const VOLTAGE_Y = 252;
  const AMPLITUDE = 50;
  const WIRE = 16;
  const ARROW_SPACING = 40;
  const MAX_ARROW = 30;
  /** Halbe Lücke am Speisepunkt */
  const GAP = 5;

  const frame = $derived(plotFrame(width, { height: HEIGHT, left: 0, right: 0, top: 0, bottom: 0 }));
  /** Bildbreite in Wellenlängen: Der Draht füllt das Bild, kurze Dipole bleiben kurz. */
  const span = $derived(Math.max(0.72, lengthWavelengths * 1.16));
  const px = (z: number) => width / 2 + (z / span) * width;
  const ends = $derived([px(-lengthWavelengths / 2), px(lengthWavelengths / 2)]);

  const currentNow = $derived(Math.cos(omegaT));
  const voltageNow = $derived(Math.sin(omegaT));
  const curve = (y0: number, value: (sample: DipoleSample) => number) =>
    samples.map((sample): Point => [px(sample.zWavelengths), y0 - value(sample) * AMPLITUDE]);
  /** Je Drahthälfte eine Linie: Am Speisepunkt springt die Spannung. */
  const halves = $derived([samples.filter((s) => s.zWavelengths < 0), samples.filter((s) => s.zWavelengths > 0)]);
  const branch = (half: readonly DipoleSample[], factor: number) =>
    half.map((s): Point => [px(s.zWavelengths), VOLTAGE_Y - s.voltage * factor * AMPLITUDE]);

  const arrows = $derived.by(() => {
    const half = (ends[1] - ends[0]) / 2;
    const count = Math.max(1, Math.floor(half / ARROW_SPACING));
    const spacing = half / count;
    return [-1, 1].flatMap((side) =>
      Array.from({ length: count }, (_, i) => {
        const x = width / 2 + side * (i + 0.5) * spacing;
        const z = ((x - width / 2) / width) * span;
        const sample = samples.reduce((best, s) =>
          Math.abs(s.zWavelengths - z) < Math.abs(best.zWavelengths - z) ? s : best
        );
        return { x, half: (sample.current * currentNow * Math.min(MAX_ARROW, spacing - 8)) / 2 };
      })
    );
  });
  const signs = $derived(
    ends.map((x, i) => {
      const end = samples[i === 0 ? 0 : samples.length - 1];
      const value = end.voltage * voltageNow;
      return { x: x + (i === 0 ? -16 : 16), text: Math.abs(value) < 0.05 ? '0' : value > 0 ? '+' : '−' };
    })
  );
  /** Maßlinie: beim Regelfall die Drahtlänge selbst, sonst λ/2 zum Vergleich */
  const ruler = $derived(Math.abs(lengthWavelengths - 0.5) < 0.005 ? 'L = λ/2' : 'λ/2');
</script>

{#snippet wire(y: number)}
  <rect x={ends[0]} y={y - WIRE / 2} width={width / 2 - GAP - ends[0]} height={WIRE} class="wire" />
  <rect x={width / 2 + GAP} y={y - WIRE / 2} width={ends[1] - width / 2 - GAP} height={WIRE} class="wire" />
{/snippet}

<Plot {frame} aria-hidden="true">
  <SceneLabel x={0} y={14} tone="title">Strom im Draht</SceneLabel>
  {#each [1, -1] as side (side)}
    <path d={linePath(curve(CURRENT_Y, (s) => s.current * side))} stroke={SERIES[0]} class="hull" />
  {/each}
  {@render wire(CURRENT_Y)}
  <path d={linePath(curve(CURRENT_Y, (s) => s.current * currentNow))} stroke={SERIES[0]} class="now" />
  {#each arrows as { x, half }, i (i)}
    {#if Math.abs(half) > 1.5}
      <Arrow from={[x - half, CURRENT_Y]} to={[x + half, CURRENT_Y]} width={2} head={8} />
    {/if}
  {/each}
  <path d="M{width / 2 - GAP} {CURRENT_Y + WIRE / 2}v10M{width / 2 + GAP} {CURRENT_Y + WIRE / 2}v10" class="feed" />
  <SceneLabel x={width / 2} y={CURRENT_Y + 68} anchor="middle"
    >Speisepunkt: {feedShortLabel(lengthWavelengths)}</SceneLabel
  >

  <SceneLabel x={0} y={VOLTAGE_Y - 66} tone="title">Spannung</SceneLabel>
  {#each halves as half, i (i)}
    {#each [1, -1] as side (side)}
      <path d={linePath(branch(half, side))} stroke={SERIES[2]} class="hull" />
    {/each}
    {#if half.length > 0}
      {@const now = branch(half, voltageNow)}
      <path
        d={linePath([[now[0][0], VOLTAGE_Y], ...now, [now[now.length - 1][0], VOLTAGE_Y]], true)}
        fill={SERIES[2]}
        opacity="0.12"
      />
    {/if}
  {/each}
  {@render wire(VOLTAGE_Y)}
  {#each halves as half, i (i)}
    <path d={linePath(branch(half, voltageNow))} stroke={SERIES[2]} class="now" />
  {/each}
  {#each signs as { x, text }, i (i)}
    <text {x} y={VOLTAGE_Y + 7} text-anchor="middle" class="sign">{text}</text>
  {/each}
  <Dimension from={px(-0.25)} to={px(0.25)} at={HEIGHT - 26} label={ruler} />
</Plot>

<style>
  .wire {
    fill: var(--color-band);
    stroke: var(--color-line-strong);
  }

  .hull {
    fill: none;
    opacity: 0.6;
    stroke-dasharray: 4 4;
  }

  .now {
    fill: none;
    stroke-width: 2.5;
  }

  .feed {
    fill: none;
    stroke: var(--color-ink);
    stroke-width: 1.5;
  }

  .sign {
    font-size: 20px;
    font-weight: 600;
    fill: var(--color-ink);
  }
</style>
