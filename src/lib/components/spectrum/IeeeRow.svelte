<script lang="ts">
  /**
   * Reihe der IEEE-Bänder. Die Einteilung nach IEEE Std 521 reicht nur von 3 MHz bis
   * 300 GHz; wo sie im gezeigten Bereich noch nicht begonnen hat, sagt die Reihe das.
   */
  import { BandRow, freeSpans, getPlotContext, measureText, type PlotScale } from '$lib/components/plot';
  import { IEEE_ROW } from './spectrumData';

  interface Props {
    scale: PlotScale;
    y: number;
    height: number;
    label: string;
    active?: number;
    /** Zeile einer Übersicht: nur Bandnamen, die Marke läuft dahinter durch */
    overview?: boolean;
    /** Senkrechte Linien in px, denen Namen und Hinweis ausweichen */
    cuts?: readonly number[];
  }

  let { scale, y, height, label, active, overview = false, cuts = [] }: Props = $props();

  const NOTES = ['unter 3 MHz keine IEEE-Bänder', 'erst ab 3 MHz'];
  const PADDING = 6;
  const LINE_GAP = 4;

  const plot = getPlotContext();
  const bands = $derived(overview ? IEEE_ROW.map(({ id, name, from, to }) => ({ id, name, from, to })) : IEEE_ROW);

  /** Der Hinweis steht am ersten Band, ohne sichtbares Band am Anfang der Reihe. */
  const note = $derived.by(() => {
    const { left, right } = plot.frame;
    const first = scale(IEEE_ROW[0].from);
    if (first <= left) return undefined;
    const lines = active === undefined ? cuts : [...cuts, scale(active)];
    const spans = freeSpans(left, Math.min(first, right), lines, LINE_GAP);
    if (first < right) spans.reverse();
    for (const text of NOTES) {
      const size = measureText(text);
      const span = spans.find(([a, b]) => b - a >= size + 2 * PADDING);
      if (span) return { text, x: first < right ? span[1] - PADDING - size : span[0] + PADDING };
    }
    return undefined;
  });
</script>

<BandRow {bands} {scale} {y} {height} {label} {active} {overview} {cuts} />
{#if note}<text x={note.x} y={y + height / 2 + 4.5}>{note.text}</text>{/if}

<style>
  text {
    fill: var(--color-ink-muted);
  }
</style>
