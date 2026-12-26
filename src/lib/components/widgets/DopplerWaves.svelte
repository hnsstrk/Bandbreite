<script lang="ts">
  /**
   * Drei Wellenzüge zwischen Radar und Ziel: gesendet, am Ziel, Echo. Die
   * Maßlinien über je drei Wellenlängen beginnen an derselben Stelle.
   */
  import { Dimension, Plot, SERIES, plotFrame } from '$lib/components/plot';
  import { formatNumber } from '$lib/utils/formatting';
  import Arrow from './Arrow.svelte';
  import { oneWayVisualFactor, visualWavelengthFactor, type DopplerTarget } from './DopplerModel';
  import SceneLabel from './SceneLabel.svelte';
  import { linePath, type Point } from './shapes';

  interface Props {
    width: number;
    velocityMs: number;
    target: DopplerTarget;
    /** Fortschritt der Wellen in Wellenlängen, 0 … 1 */
    cycles: number;
  }

  let { width, velocityMs, target, cycles }: Props = $props();

  const HEIGHT = 330;
  const ROWS = [62, 162, 262];
  const AMPLITUDE = 17;
  /** Rand links für das Radar, rechts für das Ziel */
  const SIDE = 74;
  const MEASURED_WAVES = 3;

  const frame = $derived(plotFrame(width, { height: HEIGHT, left: 0, right: 0, top: 0, bottom: 0 }));
  const left = SIDE;
  const right = $derived(width - SIDE - 8);
  /** Gezeichnete Wellenlänge der gesendeten Welle; auch gedehnt passen drei hinein. */
  const wavelength = $derived(Math.min(110, (right - left) / 4.6));
  const echoFactor = $derived(visualWavelengthFactor(velocityMs));
  const narrow = $derived(right - left < 260);
  const arrowLength = $derived(narrow ? 20 : 44);
  const word = (times: 1 | 2, factor: number) => {
    if (factor === 1) return 'unverändert';
    const count = narrow ? `${times}×` : times === 1 ? 'einmal' : 'zweimal';
    return `${count} ${factor < 1 ? 'gestaucht' : 'gedehnt'}`;
  };
  const rows = $derived([
    { title: 'Gesendet', note: '', length: wavelength, color: SERIES[0], direction: 1, label: '3 λ' },
    {
      title: 'Am Ziel',
      note: word(1, echoFactor),
      length: wavelength * oneWayVisualFactor(echoFactor),
      color: SERIES[2],
      direction: 1,
      label: ''
    },
    {
      title: 'Echo',
      note: word(2, echoFactor),
      length: wavelength * echoFactor,
      color: SERIES[1],
      direction: -1,
      label: '3 λ′'
    }
  ]);
  /** Wellenzug; die Phase wandert mit der Zeit in Laufrichtung. */
  const wave = (y: number, length: number, direction: number) =>
    linePath(
      Array.from({ length: Math.floor((right - left) / 2) + 1 }, (_, i): Point => {
        const x = left + i * 2;
        return [x, y - AMPLITUDE * Math.cos(2 * Math.PI * ((x - left) / length - direction * cycles))];
      })
    );
  const targetX = $derived(width - SIDE / 2 + 2);
</script>

<Plot {frame} aria-hidden="true">
  {#each rows as row, i (row.title)}
    {@const y = ROWS[i]}
    {@const forward = row.direction > 0}
    <SceneLabel x={left} y={y - 30} tone="title">{row.title}</SceneLabel>
    {#if row.note}
      <SceneLabel x={left + 62} y={y - 30} tone="plain">{row.note}</SceneLabel>
    {/if}
    <path d={wave(y, row.length, row.direction)} stroke={row.color} class="wave" />
    <Arrow
      from={[forward ? right - arrowLength : right, y - 34]}
      to={[forward ? right : right - arrowLength, y - 34]}
      color={row.color}
      width={2}
    />
    <Dimension from={left} to={left + MEASURED_WAVES * row.length} at={y + 38} label={row.label || '3 Wellenlängen'} />
  {/each}

  <g transform="translate(34 {ROWS[1]})" class="symbol">
    <path d="M14 -26Q-10 0 14 26M2 0H20" class="dish" />
    <path d="M-1 6L-10 34H12L3 6" />
  </g>
  <SceneLabel x={34} y={ROWS[1] + 54} anchor="middle">Radar</SceneLabel>

  <g transform="translate({targetX} {ROWS[1]})" class="symbol">
    {#if target === 'auto'}
      <path d="M-28 8V-2L-20 -4L-12 -15H10L20 -4L28 -1V8Z" />
      <circle cx="-15" cy="9" r="6" class="wheel" />
      <circle cx="16" cy="9" r="6" class="wheel" />
    {:else if target === 'schiff'}
      <path d="M-30 0H30L22 14H-20ZM-6 0V-12H14V0M2 -12V-22" />
    {:else}
      <path d="M-30 0Q-26 -5 -14 -5H20L28 -17H32L29 0L22 5H-14Q-26 5 -30 0ZM-6 -2L10 16H16L8 -2" />
    {/if}
  </g>
  <SceneLabel x={targetX} y={ROWS[1] + 36} anchor="middle">Ziel</SceneLabel>
  {#if velocityMs !== 0}
    {@const toRadar = velocityMs > 0}
    <Arrow
      from={[targetX + (toRadar ? 24 : -24), ROWS[1] - 34]}
      to={[targetX + (toRadar ? -26 : 26), ROWS[1] - 34]}
      width={2.5}
    />
    <SceneLabel x={targetX} y={ROWS[1] - 44} anchor="middle" tone="strong">
      {formatNumber(Math.abs(velocityMs), 0)} m/s
    </SceneLabel>
  {/if}
</Plot>

<style>
  .wave {
    fill: none;
    stroke-width: 2;
  }

  .symbol path {
    fill: var(--color-band);
    stroke: var(--color-ink);
    stroke-width: 1.5;
    stroke-linejoin: round;
  }

  .symbol .dish {
    fill: none;
    stroke-width: 3;
  }

  .wheel {
    fill: var(--color-ink);
  }
</style>
