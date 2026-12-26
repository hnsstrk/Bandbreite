<script lang="ts" module>
  export interface Band {
    id: string;
    /** Kurzname in der Zelle */
    name: string;
    from: number;
    to: number;
    /** Ganzer Bereich, wenn die Zelle nur einen Teil des Bands zeigt */
    extent?: readonly [number, number];
    /** Angaben hinter dem Namen, solange Platz ist; die letzte entfällt zuerst */
    detail?: string | readonly string[];
    /** Eigene Füllung, z. B. Farbverlauf oder Schraffur; der Name steht dann auf einem Schild */
    fill?: string;
  }
</script>

<script lang="ts">
  /**
   * Reihe von Bandzellen über einer Frequenzachse. Die Zelle, in der `active`
   * liegt, ist hellblau mit blauer Unterkante. Namen weichen der Marke aus und
   * entfallen, wenn die Zelle zu schmal ist (dann nennt sie der Tooltip).
   */
  import { shortFrequencyRange } from './format';
  import { getPlotContext } from './frame.svelte';
  import { freeSpans } from './labels';
  import { measureText } from './measureText.svelte';
  import type { PlotScale } from './ticks';

  interface Props {
    bands: readonly Band[];
    scale: PlotScale;
    /** Oberkante in px */
    y: number;
    height?: number;
    /** Reihenname in der linken Randspalte */
    label: string;
    /** Eingestellter Wert, z. B. die Frequenz in Hz */
    active?: number;
    /** Text des Bereichs im Tooltip */
    range?: (from: number, to: number) => string;
    /**
     * Zeile einer Übersicht: Die Marke läuft dahinter durch, enge Zellen nehmen 12 px,
     * und das Band am eingestellten Wert behält seinen Namen immer.
     */
    overview?: boolean;
    /** Senkrechte Linien in px, denen die Namen ausweichen */
    cuts?: readonly number[];
  }

  let {
    bands,
    scale,
    y,
    height = 28,
    label,
    active,
    range = shortFrequencyRange,
    overview = false,
    cuts = []
  }: Props = $props();

  const PADDING = 6;
  /** Luft um einen Namen, der seine Zelle fast füllt; in der Übersicht reicht die Fuge. */
  const SLIM = 2;
  const SLIM_OVERVIEW = -1;
  const MARKER_GAP = 4;
  const DETAIL_GAP = 8;

  const plot = getPlotContext();
  const compact = $derived(plot.frame.compact);

  const nameSize = $derived.by(() => {
    if (!overview) return 13;
    const fits = bands.every(({ name, from, to }) => scale(to) - scale(from) - 2 >= measureText(name, 13, 600) + SLIM);
    return fits ? 13 : 12;
  });

  const cells = $derived.by(() => {
    const [min, max] = [Math.min(...scale.domain()), Math.max(...scale.domain())];
    const marker = !overview && active !== undefined && active >= min && active <= max ? [scale(active)] : [];
    return bands
      .filter((band) => band.to > min && band.from < max)
      .map((band) => {
        const x0 = scale(Math.max(band.from, min));
        // 2 px Fuge trennen Nachbarn ohne Rahmenlinie.
        const x1 = Math.max(x0 + 1, scale(Math.min(band.to, max)) - 2);
        const current = active !== undefined && active >= band.from && active < band.to;
        const gaps = freeSpans(x0, x1, [...cuts, ...marker], MARKER_GAP);
        const name = measureText(band.name, nameSize, 600);
        const texts = band.fill ? [] : [band.detail ?? []].flat();
        // Erst mit allen Angaben suchen, dann mit einer weniger, zuletzt nur der Name.
        for (let count = texts.length; count >= 0; count--) {
          const shown = texts.slice(0, count);
          const need = shown.reduce((sum, text) => sum + DETAIL_GAP + measureText(text), name + 2 * PADDING);
          const gap = gaps.find(([a, b]) => b - a >= need);
          if (!gap) continue;
          let next = gap[0] + PADDING + name;
          const details = shown.map((text) => {
            const at = next + DETAIL_GAP;
            next = at + measureText(text);
            return { text, at };
          });
          const textX = band.fill ? (gap[0] + gap[1] - name) / 2 : gap[0] + PADDING;
          return { band, x0, x1, current, name, textX, details };
        }
        const widest = gaps.reduce((best, gap) => (gap[1] - gap[0] > best[1] - best[0] ? gap : best));
        const fits = widest[1] - widest[0] >= name + (overview ? SLIM_OVERVIEW : SLIM);
        const slim = !band.fill && (fits || (overview && current)) ? widest : undefined;
        return { band, x0, x1, current, name, textX: slim && (slim[0] + slim[1] - name) / 2, details: [] };
      });
  });
  const baseline = $derived(y + height / 2 + 4.5);
</script>

<g>
  <text x={0} y={baseline} class="head" class:compact>{label}</text>
  {#each cells as { band, x0, x1, current, name, textX, details } (band.id)}
    <g class:current>
      <title>{band.name}: {range(...(band.extent ?? ([band.from, band.to] as const)))}</title>
      <rect x={x0} {y} width={x1 - x0} {height} style:fill={band.fill} />
      {#if band.fill && textX !== undefined}
        <rect x={textX - PADDING} y={y + height / 2 - 10} width={name + 2 * PADDING} height={20} class="plate" />
      {/if}
      {#if current}<rect x={x0} y={y + height - 2} width={x1 - x0} height={2} class="edge" />{/if}
      {#if textX !== undefined}<text x={textX} y={baseline} class="name" style:font-size="{nameSize}px"
          >{band.name}</text
        >{/if}
      {#each details as { text, at } (at)}<text x={at} y={baseline}>{text}</text>{/each}
    </g>
  {/each}
</g>

<style>
  .head {
    font-size: 13px;
    font-weight: 500;
    fill: var(--color-ink);
  }

  .head.compact {
    font-size: 12px;
  }

  rect {
    fill: var(--color-band);
  }

  rect.plate {
    fill: var(--color-surface);
  }

  .name {
    font-weight: 600;
    fill: var(--color-ink);
  }

  .current rect {
    fill: var(--color-brand-soft);
  }

  .current .edge {
    fill: var(--color-brand);
  }

  .current text {
    fill: var(--color-brand-ink);
  }
</style>
