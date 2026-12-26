<script lang="ts" module>
  export interface TimelineEvent {
    id: string;
    /** Name am Punkt, mit Jahr */
    name: string;
    from: number;
    /** Letztes Jahr eines Zeitraums */
    to?: number;
    /** Hohler Punkt: Ereignis von geringerer Bedeutung */
    minor?: boolean;
  }

  export interface TimelinePhase {
    name: string;
    from: number;
    to: number;
    /** Zurückgenommen: Aufbau oder Auslaufen */
    soft?: boolean;
  }

  export interface TimelineLane {
    id: string;
    name: string;
    events: TimelineEvent[];
    /** Balken über den Ereignissen der Spur */
    phases?: TimelinePhase[];
    color?: string;
  }
</script>

<script lang="ts">
  /**
   * Zeitstrahl mit Themenspuren: Jede Spur trägt ihre Ereignisse als Punkte, der
   * Name steht daneben. Reicht eine Zeile nicht, bekommt die Spur weitere.
   * Verwendet von der Fernmeldegeschichte und vom BOS-Zeitstrahl.
   */
  import { scaleLinear } from 'd3-scale';
  import { Axis, INITIAL_WIDTH, Plot, laneLayout, measureText, plotFrame } from '$lib/components/plot';

  interface Props {
    lanes: TimelineLane[];
    /** Gezeigter Zeitraum in Jahren */
    domain: [number, number];
    /** Beschriftete Jahre */
    ticks: number[];
    selected?: string | null;
    onselect: (id: string) => void;
  }

  let { lanes, domain, ticks, selected = null, onselect }: Props = $props();

  const ROW_HEIGHT = 20;
  const PHASE_HEIGHT = 22;
  const LANE_PADDING = 8;
  const NAME_HEIGHT = 20;
  const AXIS_HEIGHT = 28;
  const MAX_ROWS = 12;

  let width = $state(INITIAL_WIDTH);
  const compact = $derived(plotFrame(width, { height: 1 }).compact);
  /** Breite Fassung: Spurname links; enge Fassung: Spurname über der Spur */
  const left = $derived(compact ? 6 : Math.max(...lanes.map((lane) => measureText(lane.name, 13, 600))) + 20);
  const x = $derived(scaleLinear(domain, [left, width - 8]));

  const rows = $derived.by(() => {
    let y = 4;
    return lanes.map((lane) => {
      const layout = laneLayout(
        lane.events.map(({ id, name, from, to }) => ({ id, name, from, to: to ?? from })),
        x,
        MAX_ROWS
      );
      const top = y;
      const phaseY = top + LANE_PADDING + (compact ? NAME_HEIGHT : 0);
      const eventsY = phaseY + (lane.phases ? PHASE_HEIGHT + 4 : 0);
      y = eventsY + layout.height + LANE_PADDING;
      return { lane, layout, top, phaseY, eventsY, bottom: y };
    });
  });
  const height = $derived((rows.at(-1)?.bottom ?? 0) + AXIS_HEIGHT);
  const frame = $derived(plotFrame(width, { height, left, right: 8, top: 4, bottom: AXIS_HEIGHT }));

  function handleEventKeydown(event: KeyboardEvent, id: string) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    onselect(id);
  }
</script>

<Plot {frame} bind:width>
  <Axis scale={x} side="bottom" values={ticks} format={String} />
  {#each rows as { lane, layout, top, phaseY, eventsY } (lane.id)}
    {@const color = lane.color ?? 'var(--color-series-1)'}
    <line x1="0" x2={width} y1={top} y2={top} class="rule" />
    <text x="0" y={top + (compact ? 16 : LANE_PADDING + 14)} class="lane">{lane.name}</text>
    {#each lane.phases ?? [] as phase (phase.name)}
      {@const [x0, x1] = [x(Math.max(phase.from, domain[0])), x(Math.min(phase.to, domain[1]))]}
      <rect
        x={x0}
        y={phaseY}
        width={x1 - x0}
        height={PHASE_HEIGHT - 4}
        fill={color}
        opacity={phase.soft ? 0.14 : 0.36}
      />
      {#if x1 - x0 > measureText(phase.name, 12, 500) + 12}
        <text x={x0 + 6} y={phaseY + 13} class="phase">{phase.name}</text>
      {/if}
    {/each}
    {#each layout.bars as bar (bar.item.id)}
      {@const y = eventsY + bar.lane * ROW_HEIGHT + ROW_HEIGHT / 2}
      {@const event = lane.events.find((entry) => entry.id === bar.item.id)}
      {@const active = selected === bar.item.id}
      <g
        role="button"
        tabindex="0"
        aria-label={bar.item.name}
        aria-pressed={active}
        class="event"
        class:active
        onclick={() => onselect(bar.item.id)}
        onkeydown={(e) => handleEventKeydown(e, bar.item.id)}
      >
        <title>{bar.item.name}</title>
        <rect
          x={Math.min(bar.x0 - 8, bar.labelX ?? bar.x0)}
          y={y - ROW_HEIGHT / 2}
          width={bar.x1 - bar.x0 + 16 + (bar.labelX === undefined ? 0 : measureText(bar.item.name, 12, 600))}
          height={ROW_HEIGHT}
          fill="transparent"
        />
        {#if event?.to}<line x1={bar.x0} x2={bar.x1} y1={y} y2={y} stroke={color} stroke-width="4" />{/if}
        <circle
          cx={bar.x0 + 1}
          cy={y}
          r="4"
          fill={event?.minor ? 'var(--color-surface)' : color}
          stroke={color}
          stroke-width="2"
        />
        {#if active}<circle cx={bar.x0 + 1} cy={y} r="8" class="ring" />{/if}
        {#if bar.labelX !== undefined}
          <text x={bar.labelX + (bar.labelX > bar.x0 ? 5 : -9)} y={y + 4}>{bar.item.name}</text>
        {/if}
      </g>
    {/each}
  {/each}
</Plot>

<style>
  .rule {
    stroke: var(--color-line);
  }

  .lane {
    font-size: 13px;
    font-weight: 600;
    fill: var(--color-ink);
  }

  .phase {
    font-weight: 500;
    fill: var(--color-ink);
  }

  .event {
    cursor: pointer;
  }

  .event text {
    fill: var(--color-ink);
    stroke: var(--color-surface);
    stroke-width: 3;
    paint-order: stroke;
  }

  .event:hover text,
  .active text {
    fill: var(--color-brand);
  }

  .active text {
    font-weight: 600;
  }

  .ring {
    fill: none;
    stroke: var(--color-brand);
    stroke-width: 2;
  }
</style>
