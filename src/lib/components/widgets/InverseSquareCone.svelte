<script lang="ts">
  /**
   * Strahlenkegel der Kugelausbreitung: Dieselbe Leistung fällt im Abstand d, 2d
   * und 3d auf 1, 4 und 9 gleich große Felder. Maßstäblich in Abstand und Höhe.
   */
  import { INITIAL_WIDTH, Plot, plotFrame, shortLength } from '$lib/components/plot';
  import { formatFixed } from '$lib/utils/formatting';
  import { spreadingLossDb } from './InverseSquareModel';
  import SceneLabel from './SceneLabel.svelte';
  import { linePath, type Point } from './shapes';

  interface Props {
    distanceM: number;
  }

  let { distanceM }: Props = $props();

  const HEIGHT = 330;
  const STEPS = [1, 2, 3];
  /** Schräge Ansicht: So breit erscheint eine Fläche im Verhältnis zu ihrer Höhe. */
  const SLANT = 0.42;
  /** Anteil der Kantenlänge, um den die hintere Kante höher liegt */
  const RISE = 0.18;
  /** Deckkraft der Fläche bei d; sie sinkt wie die Leistungsdichte mit 1/d². */
  const FULL_SHADE = 0.75;

  let width = $state(INITIAL_WIDTH / 2);
  const frame = $derived(plotFrame(width, { height: HEIGHT, left: 14, right: 8, top: 26, bottom: 62 }));
  const source = $derived<Point>([frame.left, (frame.top + frame.bottom) / 2]);
  /** Kantenlänge der ersten Fläche und Abstand je Schritt in px */
  const edge = $derived(Math.min((frame.bottom - frame.top) / (STEPS.length * (1 + RISE)), width / 8));
  const stride = $derived((frame.right - frame.left - (STEPS.length * edge * SLANT) / 2 - 4) / STEPS.length);

  /** Punkt einer Fläche; u und v laufen von −½ bis ½. */
  function corner(step: number, u: number, v: number): Point {
    const size = step * edge;
    return [source[0] + step * stride + u * size * SLANT, source[1] + v * size - u * size * RISE];
  }

  const CORNERS: Point[] = [
    [-0.5, -0.5],
    [0.5, -0.5],
    [0.5, 0.5],
    [-0.5, 0.5]
  ];
  const screens = $derived(
    STEPS.map((step) => {
      const grid = Array.from({ length: step - 1 }, (_, k) => (k + 1) / step - 0.5);
      return {
        step,
        x: source[0] + step * stride,
        outline: linePath(
          CORNERS.map(([u, v]) => corner(step, u, v)),
          true
        ),
        grid: grid
          .map(
            (g) =>
              linePath([corner(step, g, -0.5), corner(step, g, 0.5)]) +
              linePath([corner(step, -0.5, g), corner(step, 0.5, g)])
          )
          .join('')
      };
    })
  );
  const rays = $derived(CORNERS.map(([u, v]) => linePath([source, corner(STEPS.length, u, v)])).join(''));
</script>

<Plot {frame} bind:width aria-hidden="true">
  <text x="0" y="14" class="title">Dieselbe Leistung auf wachsender Fläche</text>
  {#each screens.toReversed() as screen (screen.step)}
    <path d={screen.outline} class="back" />
    <path d={screen.outline} class="screen" fill-opacity={FULL_SHADE / screen.step ** 2} />
    <path d={screen.grid} class="grid" />
  {/each}
  <path d={rays} class="ray" />
  <circle cx={source[0]} cy={source[1]} r="5" class="source" />
  {#each screens as { step, x } (step)}
    <SceneLabel {x} y={frame.bottom + 20} anchor="middle" tone="title">{shortLength(step * distanceM)}</SceneLabel>
    <SceneLabel {x} y={frame.bottom + 37} anchor="middle" text={step === 1 ? '1 Feld' : `${step ** 2} Felder`} />
    <SceneLabel {x} y={frame.bottom + 54} anchor="middle" tone="strong">
      {step === 1 ? '0 dB' : `${formatFixed(-spreadingLossDb(1, step), 1)} dB`}
    </SceneLabel>
  {/each}
</Plot>

<style>
  .title {
    font-weight: 500;
    fill: var(--color-ink);
  }

  .back {
    fill: var(--color-surface);
  }

  .screen {
    fill: var(--color-series-1);
    stroke: var(--color-series-1);
    stroke-width: 2;
    stroke-linejoin: round;
  }

  .grid {
    fill: none;
    stroke: var(--color-series-1);
  }

  .ray {
    fill: none;
    stroke: var(--color-ink-subtle);
  }

  .source {
    fill: var(--color-ink);
  }
</style>
