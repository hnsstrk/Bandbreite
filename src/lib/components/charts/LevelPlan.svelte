<script lang="ts">
  /**
   * Pegelplan: Treppe vom Sender zum Empfänger, darunter die Schwelle des
   * Empfängers und, was darüber übrig bleibt.
   *
   * Breit läuft der Signalweg von links nach rechts, auf dem Telefon von oben
   * nach unten. Orange ist allein der Pegel am Ende. Gehört in einen
   * `ChartFrame` oder `WidgetFrame`; die Textalternative liefert
   * `describeLevels`, die Werte `LevelPlanTable`.
   */
  import { INITIAL_WIDTH } from '$lib/components/plot';
  import LevelPlanTall from './LevelPlanTall.svelte';
  import LevelPlanWide from './LevelPlanWide.svelte';
  import type { LevelStep } from './levelPlan';

  interface Props {
    steps: LevelStep[];
    /** Kleinster auswertbarer Pegel in dBm */
    sensitivityDbm: number;
    /** Reserve für Schwund in dB; 0 zeigt nur die Empfindlichkeit */
    fadeMarginDb?: number;
  }

  let { steps, sensitivityDbm, fadeMarginDb = 0 }: Props = $props();

  /** Darunter steht der Plan hochkant. */
  const TALL_BELOW = 700;

  let width = $state(INITIAL_WIDTH);
</script>

{#if width < TALL_BELOW}
  <LevelPlanTall bind:width {steps} {sensitivityDbm} {fadeMarginDb} />
{:else}
  <LevelPlanWide bind:width {steps} {sensitivityDbm} {fadeMarginDb} />
{/if}
