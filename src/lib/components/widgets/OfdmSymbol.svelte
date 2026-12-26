<script lang="ts">
  /** Ein OFDM-Symbol auf der Zeitachse: Schutzintervall und nutzbare Dauer. */
  import { INITIAL_WIDTH, Plot, plotFrame } from '$lib/components/plot';
  import { LTE_GUARD_SHARE } from './OfdmModel';
  import SceneLabel from './SceneLabel.svelte';

  interface Props {
    /** Nutzbare Symboldauer in s */
    symbolS: number;
    formatDuration: (seconds: number) => string;
  }

  let { symbolS, formatDuration }: Props = $props();

  const STRIP_HEIGHT = 84;

  let stripWidth = $state(INITIAL_WIDTH);
  const strip = $derived(plotFrame(stripWidth, { height: STRIP_HEIGHT, left: 0, right: 0, top: 24, bottom: 26 }));
  const guardWidth = $derived((strip.right * LTE_GUARD_SHARE) / (1 + LTE_GUARD_SHARE));
</script>

<Plot frame={strip} bind:width={stripWidth}>
  <text x="0" y="14" class="title">Ein Symbol auf der Zeitachse</text>
  <rect x="0" y={strip.top} width={strip.right} height={strip.bottom - strip.top} class="useful" />
  {#each [0, strip.right - guardWidth] as start (start)}
    <rect x={start} y={strip.top} width={guardWidth} height={strip.bottom - strip.top} class="guard" />
  {/each}
  <SceneLabel
    x={(guardWidth + strip.right) / 2}
    y={strip.top + 21}
    anchor="middle"
    tone="strong"
    text="nutzbare Dauer T_u = {formatDuration(symbolS)}"
  />
  <text x="0" y={strip.height - 6}>Schutzintervall {formatDuration(symbolS * LTE_GUARD_SHARE)}</text>
  <text x={strip.right} y={strip.height - 6} text-anchor="end">
    {strip.compact ? 'Kopie von hier' : 'dieses Ende wird vorn als Schutzintervall wiederholt'}
  </text>
</Plot>

<style>
  .title {
    font-weight: 500;
    fill: var(--color-ink);
  }

  .useful {
    fill: var(--color-band);
  }

  .guard {
    fill: var(--color-step-1);
  }
</style>
