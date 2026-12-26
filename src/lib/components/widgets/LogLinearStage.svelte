<script lang="ts">
  /**
   * Zwei Schritte „mal A, mal B" auf einer Achse: Pfeile über der Achse, orange
   * der laufende Stand. Einmal mit linearer, einmal mit Dezibel-Skala benutzt.
   */
  import { Axis, SERIES, measureText, type PlotScale } from '$lib/components/plot';

  interface Step {
    name: string;
    from: number;
    to: number;
  }

  interface Props {
    title: string;
    scale: PlotScale;
    /** Oberkante der Gruppe in px */
    top: number;
    steps: Step[];
    /** Stand des Markers und sein Text */
    value: number;
    label: string;
    format: (value: number) => string;
    /** Breite des Diagramms in px */
    width: number;
  }

  let { title, scale, top, steps, value, label, format, width }: Props = $props();

  const LANE = 26;
  const FIRST_LANE = 58;
  const HEAD = 7;
  const COLORS = [SERIES[0], SERIES[1]];

  const axisY = $derived(top + FIRST_LANE + steps.length * LANE - 8);
  const markerX = $derived(scale(value));
  const labelWidth = $derived(measureText(label, 12, 600));
  const labelX = $derived(Math.min(Math.max(markerX, labelWidth / 2 + 2), width - labelWidth / 2 - 2));

  const arrows = $derived(
    steps.map((step, i) => {
      const from = scale(step.from);
      const to = scale(step.to);
      const size = measureText(step.name, 12, 500);
      const right = Math.max(from, to);
      const left = Math.min(from, to);
      const inside = right - left > size + 2 * HEAD + 8;
      // Zu kurz für den Namen: Er steht daneben, wo Platz ist.
      const beside = right + 10 + size < width ? right + 10 : left - 10 - size;
      const direction = to >= from ? 1 : -1;
      return {
        ...step,
        y: top + FIRST_LANE + i * LANE,
        fromX: from,
        toX: to,
        color: COLORS[i],
        textX: inside ? (left + right) / 2 - size / 2 : beside,
        inside,
        head: right - left > HEAD ? `M${to - direction * HEAD} -4L${to} 0L${to - direction * HEAD} 4` : `M${to} -5V5`
      };
    })
  );
</script>

<text x="0" y={top + 12} class="title">{title}</text>
<line x1={markerX} x2={markerX} y1={top + 38} y2={axisY} class="marker" />
<text x={labelX} y={top + 32} text-anchor="middle" class="value">{label}</text>
{#each arrows as arrow (arrow.name)}
  <g transform="translate(0 {arrow.y})" style:color={arrow.color}>
    <line x1={arrow.fromX} x2={arrow.toX} y1="0" y2="0" class="arrow" />
    <path d={arrow.head} class="arrow" />
    <text x={arrow.textX} y={arrow.inside ? -6 : 4} class="name">{arrow.name}</text>
  </g>
{/each}
<Axis {scale} side="bottom" at={axisY} {format} grid={false} />

<style>
  .title {
    font-weight: 600;
    fill: var(--color-ink);
  }

  .marker {
    stroke: var(--color-marker);
    stroke-width: 2;
  }

  .value {
    font-weight: 600;
    fill: var(--color-marker);
  }

  .arrow {
    fill: none;
    stroke: currentcolor;
    stroke-width: 2;
  }

  .name {
    font-weight: 500;
    fill: var(--color-ink);
    stroke: var(--color-surface);
    stroke-width: 3;
    paint-order: stroke;
  }
</style>
