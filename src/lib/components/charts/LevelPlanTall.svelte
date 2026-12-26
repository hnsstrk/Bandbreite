<script lang="ts">
  /** Pegelplan hochkant: Stufen als Zeilen, Pegel nach rechts. */
  import { scaleLinear } from 'd3-scale';
  import { Plot, measureText, plotFrame } from '$lib/components/plot';
  import { formatFixed } from '$lib/utils/formatting';
  import { crosses, levelDomain, signedDb, type LevelStep } from './levelPlan';

  interface Props {
    width: number;
    steps: LevelStep[];
    sensitivityDbm: number;
    fadeMarginDb: number;
  }

  let { width = $bindable(), steps, sensitivityDbm, fadeMarginDb }: Props = $props();

  const ROW = 38;
  const TOP = 30;
  const TICK_STEPS = [40, 80, 100, 200];
  const MIN_TICK_PX = 40;
  /** Breite der Namensspalte */
  const HEAD = 122;

  const count = $derived(steps.length);
  const summaryRows = $derived(fadeMarginDb > 0 ? 4 : 2);
  const frame = $derived(
    plotFrame(width, { height: TOP + (count + summaryRows) * ROW + 8, left: HEAD, right: 14, top: TOP, bottom: 8 })
  );
  const end = $derived(TOP + count * ROW);

  const required = $derived(sensitivityDbm + fadeMarginDb);
  const thresholds = $derived(fadeMarginDb > 0 ? [sensitivityDbm, required] : [sensitivityDbm]);
  const x = $derived(scaleLinear(levelDomain(steps, thresholds), [frame.left + 10, frame.right - 10]));
  const lines = $derived(thresholds.map((value) => x(value)));
  const received = $derived(steps[count - 1]?.level ?? 0);
  const spare = $derived(received - required);
  const sharp = (value: number) => Math.round(value) + 0.5;

  const ticks = $derived.by(() => {
    const [min, max] = x.domain();
    const step = TICK_STEPS.find((candidate) => x(candidate) - x(0) > MIN_TICK_PX) ?? TICK_STEPS[TICK_STEPS.length - 1];
    const from = Math.ceil(min / step);
    return Array.from({ length: Math.max(0, Math.floor(max / step) - from + 1) }, (_, i) => (from + i) * step);
  });

  const stairs = $derived(
    steps.map((step, i) => `${i === 0 ? 'M' : 'L'}${x(step.level)} ${TOP + i * ROW}V${TOP + (i + 1) * ROW}`).join('')
  );

  /** Text neben einer senkrechten Linie: rechts, wenn dort Platz und keine Schwelle ist */
  function beside(left: number, right: number, text: string, weight: number, gap: number) {
    const size = measureText(text, 12, weight);
    const places = [
      { x: right + gap, anchor: 'start' as const, x0: right + gap },
      { x: left - gap, anchor: 'end' as const, x0: left - gap - size }
    ].filter((place) => place.x0 > HEAD - 4 && place.x0 + size < width - 4);
    const free = places.find((place) => !crosses(lines, place.x0, place.x0 + size));
    const place = free ?? places[0] ?? { x: right + gap, anchor: 'start' as const, x0: right + gap };
    return { ...place, size, text };
  }

  const rows = $derived(
    steps.map((step, i) => {
      const last = i === count - 1;
      const text = `${formatFixed(step.level, 1)} dBm${step.note ? ` ${step.note}` : ''}`;
      return {
        id: step.id,
        name: step.group === 'Empfänger' ? `Empfang: ${step.name}` : step.name,
        value: step.db === null ? '' : `${signedDb(step.db)} dB`,
        y: TOP + i * ROW,
        last,
        label: beside(x(step.level), x(step.level), text, last ? 600 : 400, 7)
      };
    })
  );

  const summary = $derived.by(() => {
    const items = [
      {
        name: 'Empfindlichkeit',
        value: `${formatFixed(sensitivityDbm, 1)} dBm`,
        from: sensitivityDbm,
        to: sensitivityDbm,
        text: ''
      },
      ...(fadeMarginDb > 0
        ? [
            {
              name: 'Schwundreserve',
              value: `${formatFixed(fadeMarginDb, 1)} dB`,
              from: sensitivityDbm,
              to: required,
              text: `nötig ${formatFixed(required, 1)} dBm`
            }
          ]
        : []),
      {
        name: spare < 0 ? 'Es fehlen' : fadeMarginDb > 0 ? 'Systemreserve' : 'Reserve',
        value: `${formatFixed(Math.abs(spare), 1)} dB`,
        from: required,
        to: received,
        text: ''
      },
      ...(fadeMarginDb > 0
        ? [
            {
              name: 'Reserve gesamt',
              value: `${signedDb(received - sensitivityDbm)} dB`,
              from: sensitivityDbm,
              to: received,
              text: ''
            }
          ]
        : [])
    ];
    return items.map((item, i) => {
      const from = Math.min(x(item.from), x(item.to));
      const to = Math.max(x(item.from), x(item.to));
      return { ...item, y: end + i * ROW, from, to, label: item.text ? beside(from, to, item.text, 400, 10) : null };
    });
  });
</script>

{#snippet grounded(label: ReturnType<typeof beside>, baseline: number, marker: boolean)}
  <!-- Eigener Grund, damit keine senkrechte Linie durch die Ziffern läuft. -->
  <rect x={label.x0 - 2} y={baseline - 12} width={label.size + 4} height="16" class="ground" />
  <text x={label.x} y={baseline} text-anchor={label.anchor} class:marker>{label.text}</text>
{/snippet}

<Plot {frame} bind:width>
  {#if fadeMarginDb > 0}
    <rect
      x={x(sensitivityDbm)}
      y={TOP}
      width={x(required) - x(sensitivityDbm)}
      height={frame.bottom - TOP}
      class="reserve"
    />
  {/if}
  {#each ticks as tick (tick)}
    <line x1={sharp(x(tick))} x2={sharp(x(tick))} y1={TOP} y2={end} class="grid" />
    <text x={x(tick)} y={TOP - 8} text-anchor="middle">{formatFixed(tick, 0)}</text>
  {/each}
  <text x="2" y={TOP - 8}>Pegel in dBm</text>

  {#each lines as line (line)}
    <line x1={sharp(line)} x2={sharp(line)} y1={TOP} y2={frame.bottom} class="threshold" />
  {/each}

  {#each rows as row (row.id)}
    <line x1="0" x2={HEAD - 6} y1={sharp(row.y)} y2={sharp(row.y)} class="divider" />
    <text x="2" y={row.y + (row.value ? 16 : 23)} class="name">{row.name}</text>
    {#if row.value}<text x="2" y={row.y + 31} class="strong">{row.value}</text>{/if}
  {/each}
  <path d={stairs} class="stairs" />
  {#each rows as row (row.id)}
    {@render grounded(row.label, row.y + ROW / 2 + 4, row.last)}
  {/each}

  <line x1={x(received)} x2={x(received)} y1={end} y2={frame.bottom} class="received" />
  {#each summary as item (item.name)}
    {@const middle = item.y + ROW / 2}
    <line x1="0" x2={width} y1={sharp(item.y)} y2={sharp(item.y)} class="divider" />
    <text x="2" y={item.y + 16} class="name">{item.name}</text>
    <text x="2" y={item.y + 31} class="strong">{item.value}</text>
    {#if item.to > item.from}
      <path d="M{item.from} {middle}H{item.to}M{item.from} {middle - 5}v10M{item.to} {middle - 5}v10" class="measure" />
    {/if}
    {#if item.label}{@render grounded(item.label, middle + 4, false)}{/if}
  {/each}
  <circle cx={x(received)} cy={end} r="4.5" />
</Plot>

<style>
  .reserve {
    fill: var(--color-elevated);
  }

  .ground {
    fill: var(--color-surface);
  }

  .grid {
    stroke: var(--color-grid);
  }

  .divider {
    stroke: var(--color-line-subtle);
  }

  .threshold {
    stroke: var(--color-ink);
    stroke-width: 1.5;
    stroke-dasharray: 6 4;
  }

  .received {
    stroke: var(--color-marker);
  }

  .stairs {
    fill: none;
    stroke: var(--color-ink);
    stroke-width: 2;
  }

  .measure {
    fill: none;
    stroke: var(--color-ink);
  }

  circle {
    fill: var(--color-marker);
    stroke: var(--color-surface);
    stroke-width: 1.5;
  }

  .name {
    font-weight: 500;
    fill: var(--color-ink);
  }

  .strong {
    font-weight: 600;
    fill: var(--color-ink);
  }

  .marker {
    font-weight: 600;
    fill: var(--color-marker);
  }
</style>
