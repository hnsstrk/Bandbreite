<script lang="ts">
  /** Wo eine Frequenz im ganzen Spektrum liegt: der Übersichtsstreifen mit Marke, ohne Bedienung. */
  import { scaleLog } from 'd3-scale';
  import { INITIAL_WIDTH, Plot, plotFrame, shortFrequency } from '$lib/components/plot';
  import { FULL_DOMAIN, bandsAt } from './spectrumData';
  import SpectrumStrip from './SpectrumStrip.svelte';
  import { stripLayout } from './stripLayout';

  interface Props {
    frequencyHz: number;
  }

  let { frequencyHz }: Props = $props();

  let width = $state(INITIAL_WIDTH);
  const compact = $derived(width < 700);
  const strip = $derived(stripLayout(compact));
  const frame = $derived(
    plotFrame(width, {
      height: strip.bottom,
      top: strip.top,
      bottom: strip.bottom - strip.axisY,
      left: compact ? 34 : 92,
      right: compact ? 4 : 8
    })
  );
  const scale = $derived(scaleLog(FULL_DOMAIN, [frame.left, frame.right]));
  const description = $derived(
    `${shortFrequency(frequencyHz, 4)} im Spektrum von 3 Hz bis 30 ZHz: ${bandsAt(frequencyHz).radiation?.title ?? 'außerhalb'}`
  );
</script>

<Plot {frame} bind:width role="img" aria-label={description}>
  <SpectrumStrip {scale} layout={strip} active={frequencyHz} />
</Plot>
