<script lang="ts" module>
  export interface Mast {
    id: string;
    /** Lage auf der Strecke in m */
    atM: number;
    heightM: number;
    /** Name mit Höhe, steht am Fußpunkt im Boden */
    label: string;
    /** Grundlinie des Namens in px, wenn er tiefer stehen soll; eine Linie führt zum Fuß */
    labelY?: number;
  }
</script>

<script lang="ts">
  /**
   * Geländeschnitt: gekrümmter Boden, zwei Antennen und die gerade Sichtlinie.
   * Gehört in einen `Plot`; Zonen, Hindernis und Maße kommen als Inhalt dazu.
   *
   * Unter dem tiefsten Fußpunkt braucht die Höhenskala `GROUND_STRIP` px Platz
   * für die Namen (`terrain.ts` liefert die Höhen).
   */
  import type { Snippet } from 'svelte';
  import { getPlotContext, measureText, type PlotScale } from '$lib/components/plot';
  import { boxesAlong } from '$lib/components/plot/labels';

  interface Props {
    /** Skalen für Meter */
    x: PlotScale;
    y: PlotScale;
    /** Höhe des Bodens an einer Stelle in m */
    ground: (atM: number) => number;
    masts: [Mast, Mast];
    /** Weiterer Name im Boden, x in px */
    note?: { text: string; x: number } | null;
    children?: Snippet;
  }

  let { x, y, ground, masts, note = null, children }: Props = $props();

  const SAMPLES = 96;
  const LABEL_DROP = 19;

  const plot = getPlotContext();
  const frame = $derived(plot.frame);

  const surface = $derived(
    Array.from({ length: SAMPLES + 1 }, (_, i) => {
      const px = frame.left + ((frame.right - frame.left) * i) / SAMPLES;
      return `${px.toFixed(1)},${Math.min(y(ground(x.invert(px))), frame.bottom).toFixed(1)}`;
    }).join('L')
  );

  const drawn = $derived(
    masts.map((mast, i) => {
      const px = x(mast.atM);
      const footY = y(ground(mast.atM));
      // Nie weiter außen als der Mast: Dort fällt der Boden ab und schnitte den Namen.
      const labelX = i === 0 ? Math.max(frame.left + 6, px) : Math.min(frame.right - 6, px);
      const labelY = Math.max(mast.labelY ?? 0, footY + LABEL_DROP);
      return { ...mast, px, footY, topY: y(ground(mast.atM) + mast.heightM), labelX, labelY, first: i === 0 };
    })
  );

  const noteY = $derived(y(0) + LABEL_DROP);
  const noteBoxes = $derived.by(() => {
    if (!note) return [];
    const half = measureText(note.text, 12, 500) / 2;
    return [{ x0: note.x - half, x1: note.x + half, y0: noteY - 12, y1: noteY + 4 }];
  });
  const labelBoxes = () => [
    ...noteBoxes,
    ...drawn.map(({ label, labelX, labelY, first }) => {
      const width = measureText(label, 12, 500);
      const y0 = labelY - 12;
      return { x0: first ? labelX : labelX - width, x1: first ? labelX + width : labelX, y0, y1: y0 + 16 };
    })
  ];

  const uid = $props.id();
  plot.occupy(uid, () => [...labelBoxes(), ...boxesAlong(drawn.map(({ px, topY }) => ({ x: px, y: topY })))]);
  plot.occupyNames(uid, labelBoxes);
</script>

<path d="M{surface}V{frame.bottom}H{frame.left}Z" class="ground" />
<path d="M{surface}" class="surface" />
{@render children?.()}
<line x1={drawn[0].px} y1={drawn[0].topY} x2={drawn[1].px} y2={drawn[1].topY} class="sight" />
{#each drawn as mast (mast.id)}
  <line x1={mast.px} x2={mast.px} y1={mast.footY} y2={mast.topY} class="mast" />
  {#if mast.labelY > mast.footY + LABEL_DROP}
    <line x1={mast.px} x2={mast.px} y1={mast.footY} y2={mast.labelY - 13} class="drop" />
  {/if}
  <circle cx={mast.px} cy={mast.topY} r="4" class="antenna" />
  <text x={mast.labelX} y={mast.labelY} text-anchor={mast.first ? 'start' : 'end'}>{mast.label}</text>
{/each}
{#if note}<text x={note.x} y={noteY} text-anchor="middle">{note.text}</text>{/if}

<style>
  .ground {
    fill: var(--color-sunken);
  }

  .surface {
    fill: none;
    stroke: var(--color-ink-muted);
    stroke-width: 1.5;
  }

  .sight {
    stroke: var(--color-ink);
    stroke-width: 1.5;
  }

  .mast {
    stroke: var(--color-ink);
    stroke-width: 3;
  }

  .drop {
    stroke: var(--color-line-strong);
  }

  .antenna {
    fill: var(--color-ink);
    stroke: var(--color-surface);
  }

  text {
    font-weight: 500;
    fill: var(--color-ink);
    stroke: var(--color-sunken);
    stroke-width: 3;
    paint-order: stroke;
  }
</style>
