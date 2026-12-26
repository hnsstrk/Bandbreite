<script lang="ts">
  /** Pegelplan quer: Stufen als Spalten, Pegel nach oben. */
  import { scaleLinear } from 'd3-scale';
  import { Plot, measureText, plotFrame } from '$lib/components/plot';
  import { formatFixed } from '$lib/utils/formatting';
  import { crosses, levelDomain, levelGroups, signedDb, type LevelStep } from './levelPlan';

  interface Props {
    width: number;
    steps: LevelStep[];
    sensitivityDbm: number;
    fadeMarginDb: number;
  }

  let { width = $bindable(), steps, sensitivityDbm, fadeMarginDb }: Props = $props();

  const GRID_DB = 20;
  /** Gitterschritt, wenn 20 dB zu dicht stehen */
  const WIDE_GRID_DB = 50;
  const MIN_GRID_PX = 18;
  /** Mindestabstand der Maßtexte am rechten Rand */
  const NOTE_SPACING = 36;
  const LINE = 15;

  const frame = $derived(plotFrame(width, { kind: 'scatter', left: 48, right: 198, top: 52, bottom: 88 }));
  const required = $derived(sensitivityDbm + fadeMarginDb);
  const thresholds = $derived(fadeMarginDb > 0 ? [sensitivityDbm, required] : [sensitivityDbm]);
  const domain = $derived(levelDomain(steps, thresholds));
  const y = $derived(scaleLinear(domain, [frame.bottom, frame.top]));
  /** Achse unter der Zeichenfläche */
  const floor = $derived(frame.height - 52);

  const column = $derived((frame.right - frame.left) / Math.max(1, steps.length));
  const at = (index: number) => frame.left + index * column;
  const sharp = (value: number) => Math.round(value) + 0.5;

  const grid = $derived.by(() => {
    const step = Math.abs(y(GRID_DB) - y(0)) < MIN_GRID_PX ? WIDE_GRID_DB : GRID_DB;
    const reach = (px: number) => y.invert(px) / step;
    const from = Math.ceil(reach(floor - 8));
    const to = Math.floor(reach(14));
    return Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => (from + i) * step);
  });

  const groups = $derived(levelGroups(steps));
  const useShort = $derived(steps.some((step) => measureText(step.name, 12, 500) > column - 6));
  const stairs = $derived(
    steps.map((step, i) => `${i === 0 ? 'M' : 'L'}${at(i)} ${y(step.level)}L${at(i + 1)} ${y(step.level)}`).join('')
  );
  const received = $derived(steps[steps.length - 1]?.level ?? 0);
  const lines = $derived(thresholds.map((value) => y(value)));

  const labels = $derived(
    steps.map((step, i) => {
      const change = step.db === null ? null : `${signedDb(step.db)} dB`;
      const level = `${formatFixed(step.level, 1)} dBm`;
      const rows = change ? 2 : 1;
      const top = y(step.level);
      const size = rows * LINE;
      // Über der Stufe, außer dort läuft eine Schwelle und darunter keine.
      const above = !crosses(lines, top - size - 3, top - 3) || crosses(lines, top + 4, top + size + 5);
      const first = above ? top - size + 8 : top + LINE;
      const noteFits = step.note && column > measureText(level) + measureText(step.note, 12, 600) + 18;
      return {
        id: step.id,
        x: at(i) + 7,
        change,
        level,
        y: first,
        levelY: first + (rows - 1) * LINE,
        note: noteFits ? step.note : null,
        noteX: at(i) + 12 + measureText(level),
        last: i === steps.length - 1
      };
    })
  );

  /** Lage der Maßlinien rechts der Treppe */
  const total = $derived(frame.right + 14);
  const part = $derived(frame.right + 38);
  const missing = $derived(frame.right + 52);
  const notesX = $derived(frame.right + 64);

  const spare = $derived(received - required);
  const notes = $derived.by(() => {
    const short = spare < 0;
    const items = [
      {
        name: short ? 'Es fehlen' : fadeMarginDb > 0 ? 'Systemreserve' : 'Reserve',
        value: `${formatFixed(Math.abs(spare), 1)} dB`,
        x: short ? missing : part,
        from: y(received),
        to: y(required),
        strong: true
      },
      ...(fadeMarginDb > 0
        ? [
            {
              name: 'Schwundreserve',
              value: `${formatFixed(fadeMarginDb, 1)} dB`,
              x: part,
              from: y(required),
              to: y(sensitivityDbm),
              strong: false
            }
          ]
        : [])
    ]
      .map((item) => ({ ...item, middle: (item.from + item.to) / 2 }))
      .sort((a, b) => a.middle - b.middle);
    const tight = items.length === 2 && items[1].middle - items[0].middle < NOTE_SPACING;
    const center = items.reduce((sum, item) => sum + item.middle, 0) / items.length;
    return items.map((item, i) => ({ ...item, y: tight ? center + (i - 0.5) * NOTE_SPACING : item.middle }));
  });
  const totalY = $derived(
    Math.min(frame.height - 8, Math.max(y(sensitivityDbm), y(received), ...notes.map((note) => note.y + LINE)) + 18)
  );

  /** Läuft die Treppe links dicht unter der Schwelle, steht deren Name darüber. */
  const nameAbove = $derived.by(() => {
    const line = y(sensitivityDbm);
    const start = y(steps[0]?.level ?? 0);
    return start > line && start < line + 34;
  });
  const measure = (x: number, from: number, to: number) =>
    `M${sharp(x)} ${from}V${to}M${sharp(x) - 5} ${from}h10M${sharp(x) - 5} ${to}h10`;
</script>

<Plot {frame} bind:width>
  {#if fadeMarginDb > 0}
    <rect
      x={frame.left}
      y={y(required)}
      width={part - frame.left}
      height={y(sensitivityDbm) - y(required)}
      class="reserve"
    />
  {/if}

  {#each grid as value (value)}
    <line x1={frame.left} x2={frame.right} y1={sharp(y(value))} y2={sharp(y(value))} class="grid" />
    <text x={frame.left - 8} y={y(value) + 4} text-anchor="end">{formatFixed(value, 0)}</text>
  {/each}
  <text x={frame.left - 8} y={floor + 16} text-anchor="end">dBm</text>
  <line x1={frame.left} x2={frame.right} y1={sharp(floor)} y2={sharp(floor)} class="axis" />

  {#each groups as group, i (group.from)}
    {#if i > 0}
      <line x1={sharp(at(group.from))} x2={sharp(at(group.from))} y1="14" y2={floor + 22} class="divider" />
    {/if}
    <line x1={at(group.from) + 4} x2={at(group.to) - 4} y1={sharp(floor + 24)} y2={sharp(floor + 24)} class="group" />
    <text x={(at(group.from) + at(group.to)) / 2} y={floor + 40} text-anchor="middle" class="strong">{group.name}</text>
  {/each}
  {#each steps as step, i (step.id)}
    <text x={at(i) + column / 2} y={floor + 16} text-anchor="middle" class="name">
      {useShort ? (step.short ?? step.name) : step.name}
    </text>
  {/each}

  {#each lines as line (line)}
    <line x1={frame.left} x2={part + 6} y1={sharp(line)} y2={sharp(line)} class="threshold" />
  {/each}

  <line x1={frame.right} x2={part + 6} y1={y(received)} y2={y(received)} class="received" />
  <path d={stairs} class="stairs" />

  <text x={frame.left + 8} y={y(sensitivityDbm) + (nameAbove ? -6 : 15)} class="ink halo">
    Empfindlichkeit <tspan class="strong">{formatFixed(sensitivityDbm, 1)} dBm</tspan>
  </text>
  {#if fadeMarginDb > 0}
    <text x={frame.left + 8} y={y(required) - 6} class="ink halo">
      Nötig mit Schwundreserve <tspan class="strong">{formatFixed(required, 1)} dBm</tspan>
    </text>
  {/if}

  {#each labels as label (label.id)}
    {#if label.change}<text x={label.x} y={label.y} class="strong halo">{label.change}</text>{/if}
    <text x={label.x} y={label.levelY} class="halo" class:strong={!label.change} class:marker={label.last}>
      {label.level}
    </text>
    {#if label.note}<text x={label.noteX} y={label.levelY} class="strong halo">{label.note}</text>{/if}
  {/each}

  {#if fadeMarginDb > 0}
    <path d={measure(total, y(sensitivityDbm), y(received))} class="measure" />
    <text x={total - 5} y={totalY} class="ink halo">
      Reserve gesamt {signedDb(received - sensitivityDbm)} dB
    </text>
  {/if}
  {#each notes as note (note.name)}
    <path d={measure(note.x, note.from, note.to)} class="measure" />
    <path d="M{note.x + 2} {note.middle}L{notesX} {note.y}h4" class="leader" />
    <text x={notesX + 8} y={note.y - 3} class="ink" class:strong={note.strong}>{note.name}</text>
    <text x={notesX + 8} y={note.y + 13} class="strong" class:big={note.strong}>{note.value}</text>
  {/each}

  <circle cx={frame.right} cy={y(received)} r="4.5" />
</Plot>

<style>
  .reserve {
    fill: var(--color-elevated);
  }

  .grid {
    stroke: var(--color-grid);
  }

  .axis,
  .leader {
    fill: none;
    stroke: var(--color-axis);
  }

  .divider {
    stroke: var(--color-line);
  }

  .group {
    stroke: var(--color-line-strong);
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

  .ink {
    fill: var(--color-ink);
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

  .big {
    font-size: 14px;
  }

  .halo {
    stroke: var(--color-surface);
    stroke-width: 3;
    paint-order: stroke;
  }
</style>
