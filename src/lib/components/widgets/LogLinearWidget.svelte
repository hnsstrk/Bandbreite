<script lang="ts">
  /**
   * Linear oder logarithmisch: „mal A, mal B" auf einer linearen und auf einer
   * Dezibel-Achse. Linear verschwindet der erste Schritt am Rand, in Dezibel
   * stehen beide Schritte als Strecken hintereinander. Die Merkregeln setzen A.
   */
  import { scaleLinear } from 'd3-scale';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { AnimationLoop } from '$lib/components/knowledge/animationLoop.svelte';
  import { INITIAL_WIDTH, Plot, plotFrame, shortNumber } from '$lib/components/plot';
  import Button from '$lib/components/ui/Button.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import Slider from '$lib/components/ui/Slider.svelte';
  import { dbToPowerRatio, dbToVoltageRatio, powerRatioToDb } from '$lib/utils/decibel';
  import { formatPowerDb } from '$lib/utils/formatting';
  import LogLinearStage from './LogLinearStage.svelte';
  import {
    DECIBEL_RULES,
    FACTOR_LIMITS,
    animatedFactor,
    combineFactors,
    dbAxisDomain,
    linearAxisMax
  } from './LogLinearModel';

  /** Dauer eines vollen Durchlaufs beider Schritte (ms) */
  const CYCLE_MS = 5200;
  /** Höhe einer Achsengruppe in px */
  const GROUP_HEIGHT = 144;
  /** Bis zu dieser Abweichung gilt eine Merkregel als eingestellt. */
  const RULE_TOLERANCE_DB = 1e-6;

  let factorA = $state<number>(FACTOR_LIMITS.a.default);
  let factorB = $state<number>(FACTOR_LIMITS.b.default);
  let width = $state(INITIAL_WIDTH);

  const loop = new AnimationLoop();
  $effect(() => loop.attach());

  const frame = $derived(plotFrame(width, { height: 2 * GROUP_HEIGHT, left: 16, right: 24, top: 0, bottom: 8 }));
  const pair = $derived(combineFactors(factorA, factorB));
  const linear = $derived(scaleLinear([0, linearAxisMax(pair)], [frame.left, frame.right]));
  const decibel = $derived(scaleLinear(dbAxisDomain(pair), [frame.left, frame.right]));

  /** Vor dem ersten Abspielen steht der Marker am Ziel. */
  const marker = $derived(animatedFactor(loop.elapsedMs === 0 ? 1 : (loop.elapsedMs % CYCLE_MS) / CYCLE_MS, pair));

  const times = (value: number) => `× ${shortNumber(value)}`;
  const signed = (db: number) => formatPowerDb(db, 1, true);
  const describeFactor = (value: number) => `${times(value)} = ${signed(powerRatioToDb(value))}`;
</script>

<WidgetFrame
  title="Linear oder logarithmisch"
  description="Zwei Achsen: Oben liegen die Faktoren linear, der Schritt mal {shortNumber(
    pair.a
  )} endet nahe dem linken Rand. Unten dieselben Schritte in Dezibel: {signed(pair.dbA)} und {signed(
    pair.dbB
  )} ergeben {signed(pair.dbProduct)}."
  playable
  playing={loop.playing}
  reducedMotion={loop.reducedMotion}
  ontoggle={() => loop.toggle()}
  footnote="Leistung: dB = 10 · lg(P₂/P₁). Spannung: dB = 20 · lg(U₂/U₁). Faktoren werden multipliziert, Dezibel addiert."
>
  <Plot {frame} bind:width>
    <LogLinearStage
      title="Linear: Faktoren werden multipliziert"
      scale={linear}
      top={0}
      width={frame.width}
      steps={[
        { name: `A ${times(pair.a)}`, from: 1, to: pair.a },
        { name: `B ${times(pair.b)}`, from: pair.a, to: pair.product }
      ]}
      value={marker.value}
      label={times(marker.value)}
      format={shortNumber}
    />
    <LogLinearStage
      title="Dezibel: Schritte werden addiert"
      scale={decibel}
      top={GROUP_HEIGHT}
      width={frame.width}
      steps={[
        { name: `A ${signed(pair.dbA)}`, from: 0, to: pair.dbA },
        { name: `B ${signed(pair.dbB)}`, from: pair.dbA, to: pair.dbProduct }
      ]}
      value={marker.db}
      label={signed(marker.db)}
      format={(db) => formatPowerDb(db, 0)}
    />
  </Plot>

  {#snippet dataTable()}
    <table>
      <caption>Faktoren und Pegel</caption>
      <thead>
        <tr><th scope="col">Schritt</th><th scope="col">Faktor</th><th scope="col">Dezibel</th></tr>
      </thead>
      <tbody>
        <tr><th scope="row">A</th><td>{times(pair.a)}</td><td>{signed(pair.dbA)}</td></tr>
        <tr><th scope="row">B</th><td>{times(pair.b)}</td><td>{signed(pair.dbB)}</td></tr>
        <tr><th scope="row">A und B</th><td>{times(pair.product)}</td><td>{signed(pair.dbProduct)}</td></tr>
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <div class="rules" role="group" aria-label="Merkregeln für Faktor A">
      {#each DECIBEL_RULES as rule (rule.db)}
        <Button
          size="sm"
          pressed={Math.abs(pair.dbA - rule.db) < RULE_TOLERANCE_DB}
          title={rule.hint}
          onclick={() => (factorA = dbToPowerRatio(rule.db))}
        >
          {rule.label}
        </Button>
      {/each}
    </div>
    <Slider
      label="Faktor A"
      bind:value={factorA}
      min={FACTOR_LIMITS.a.min}
      max={FACTOR_LIMITS.a.max}
      scale="log"
      format={describeFactor}
    />
    <Slider
      label="Faktor B"
      bind:value={factorB}
      min={FACTOR_LIMITS.b.min}
      max={FACTOR_LIMITS.b.max}
      scale="log"
      format={describeFactor}
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="A und B zusammen"
      value={signed(pair.dbProduct)}
      secondary="Leistung {times(pair.product)}"
      emphasis="hero"
      copyable={false}
    />
    <ResultCard label="A als Leistung" value={times(pair.a)} hint={signed(pair.dbA)} copyable={false} />
    <ResultCard
      label="A als Spannung"
      value={times(dbToVoltageRatio(pair.dbA))}
      hint={signed(pair.dbA)}
      copyable={false}
    />
  {/snippet}
</WidgetFrame>

<style>
  .rules {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
  }
</style>
