<script lang="ts">
  /**
   * Kursablageanzeige. Die Nadel zeigt zum Kurs: Steht das Luftfahrzeug rechts
   * davon, schlägt sie nach links aus.
   */
  import { Plot, plotFrame } from '$lib/components/plot';
  import { formatLocaleNumber } from '$lib/utils/formatting';
  import SceneLabel from './SceneLabel.svelte';
  import { VOR_DOT_DEFLECTIONS, type VorIndication } from './VorModel';

  interface Props {
    width: number;
    indication: VorIndication;
    obsDeg: number;
  }

  let { width, indication, obsDeg }: Props = $props();

  const HEIGHT = 230;
  const CENTER_Y = 112;
  const RADIUS = 78;
  const TRAVEL = 60;

  const frame = $derived(plotFrame(width, { height: HEIGHT, left: 0, right: 0, top: 0, bottom: 0 }));
  const middle = $derived(width / 2);
  const needle = $derived(middle - indication.deflection * TRAVEL);
  const isTo = $derived(indication.flag === 'TO');
</script>

<Plot {frame} aria-hidden="true">
  <SceneLabel x={middle} y={16} anchor="middle" tone="strong">Kurs {formatLocaleNumber(obsDeg)}°</SceneLabel>
  <circle cx={middle} cy={CENTER_Y} r={RADIUS} class="dial" />
  {#each VOR_DOT_DEFLECTIONS as dot (dot)}
    <circle cx={middle + dot * TRAVEL} cy={CENTER_Y} r={Math.abs(dot) < 0.01 ? 5 : 2.5} class="dot" />
  {/each}
  <line x1={needle} x2={needle} y1={CENTER_Y - 44} y2={CENTER_Y + 44} class="needle" />
  <path d={isTo ? `M${middle + 22} 52l7 12h-14Z` : `M${middle + 22} 172l7 -12h-14Z`} class="flag" />
  <SceneLabel x={middle + 12} y={isTo ? 63 : 171} anchor="end" tone="strong">{indication.flag}</SceneLabel>
  <SceneLabel x={middle} y={HEIGHT - 16} anchor="middle">
    {indication.fullScale ? 'Vollausschlag' : 'Nadel zeigt zum Kurs'}
  </SceneLabel>
</Plot>

<style>
  .dial {
    fill: none;
    stroke: var(--color-line-strong);
  }

  .dot {
    fill: var(--color-ink-muted);
  }

  .needle {
    stroke: var(--color-ink);
    stroke-width: 4;
  }

  .flag {
    fill: var(--color-ink);
  }
</style>
