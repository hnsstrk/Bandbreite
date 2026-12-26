<script lang="ts">
  /**
   * Pegelkette im Kapitel Dezibel: Gewinne und Verluste eines Signalwegs mit
   * laufender Summe. Bild und Modell teilt sie mit Link-Budget und Pegelrechner.
   */
  import LevelPlan from '$lib/components/charts/LevelPlan.svelte';
  import LevelPlanTable from '$lib/components/charts/LevelPlanTable.svelte';
  import { chainLevelSteps, describeLevels, signedDb } from '$lib/components/charts/levelPlan';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import Slider from '$lib/components/ui/Slider.svelte';
  import { chainGainDb, chainLossDb } from '$lib/utils/decibel';
  import { formatFixed, formatPowerDb, formatPowerDbm } from '$lib/utils/formatting';
  import { DEFAULT_CHAIN, TYPICAL_RX_SENSITIVITY_DBM, chainTotalDbm, type ChainStage } from './DecibelModel';

  const defaults = () => DEFAULT_CHAIN.map((stage) => ({ ...stage }));

  let stages = $state<ChainStage[]>(defaults());

  const steps = $derived(chainLevelSteps(stages));
  const total = $derived(chainTotalDbm(stages));
  const spare = $derived(total - TYPICAL_RX_SENSITIVITY_DBM);
  /** Der Startpegel ist kein Gewinn. */
  const changes = $derived(stages.slice(1));
</script>

<WidgetFrame
  title="Pegelkette"
  description={describeLevels(steps, TYPICAL_RX_SENSITIVITY_DBM)}
  footnote="dBm ist ein Pegel, bezogen auf 1 mW. Gewinne und Verluste stehen in dB und werden nur addiert. Die Empfindlichkeit von {formatPowerDbm(
    TYPICAL_RX_SENSITIVITY_DBM,
    0
  )} ist ein typischer Wert."
>
  <LevelPlan {steps} sensitivityDbm={TYPICAL_RX_SENSITIVITY_DBM} />

  {#snippet dataTable()}<LevelPlanTable {steps} />{/snippet}

  {#snippet controls()}
    {#each stages as stage, i (stage.id)}
      <Slider
        label={stage.label}
        bind:value={stage.db}
        min={stage.min}
        max={stage.max}
        step={1}
        format={(db) => `${i === 0 ? formatFixed(db, 0) : signedDb(db, 0)} ${stage.unit}`}
      />
    {/each}
    <Button size="sm" variant="ghost" icon="reset" onclick={() => (stages = defaults())}>Kette zurücksetzen</Button>
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Empfangspegel"
      value={formatPowerDbm(total)}
      secondary={spare >= 0
        ? `${formatPowerDb(spare)} über der Empfindlichkeit`
        : `${formatPowerDb(-spare)} unter der Empfindlichkeit`}
      emphasis="hero"
      copyable={false}
    />
    <ResultCard label="Alle Gewinne" value={formatPowerDb(chainGainDb(changes), 1, true)} copyable={false} />
    <ResultCard label="Alle Verluste" value={formatPowerDb(-chainLossDb(changes))} copyable={false} />
  {/snippet}
</WidgetFrame>
