<script lang="ts">
  /**
   * Alarmierungskette der BOS: Notruf, Leitstelle, Alarmierung, Einsatzkräfte,
   * Rückmeldung als Schrittkette. Darunter die drei Alarmwege mit ihrer
   * Aussendedauer im selben Zeitmaßstab. Rechnung in BosAlarmChainModel.ts.
   */
  import { scaleLinear } from 'd3-scale';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { AnimationLoop } from '$lib/components/knowledge/animationLoop.svelte';
  import { Axis, INITIAL_WIDTH, Plot, plotFrame, shortNumber } from '$lib/components/plot';
  import Select from '$lib/components/ui/Select.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import Callout from '$lib/components/ui/Callout.svelte';
  import { formatFixed, formatNumber } from '$lib/utils/formatting';
  import StepChain from './StepChain.svelte';
  import {
    alertSignalDurationS,
    stepAtProgress,
    tetraSlotDurationS,
    ALERT_PATHS,
    CHAIN_STEPS,
    POCSAG_RATES_BPS,
    TETRA_CARRIER_HZ,
    type AlertVariant
  } from './BosAlarmChainModel';

  /** Ein Durchlauf der Kette in ms */
  const SWEEP_MS = 14_000;
  const ROW_HEIGHT = 46;
  const BAR_HEIGHT = 14;
  /** Rechtes Ende der Zeitachse in s; der längste Funkruf dauert 2,19 s. */
  const MAX_SECONDS = 2.5;

  let variant = $state<AlertVariant>('pocsag');
  let rateBps = $state<number>(1200);

  const loop = new AnimationLoop();
  $effect(() => loop.attach());

  /** Angeklickter Schritt; ohne Klick führt die Animation */
  let chosen = $state<number | null>(null);
  const active = $derived(chosen ?? stepAtProgress((loop.elapsedMs % SWEEP_MS) / SWEEP_MS).index);
  const chain = CHAIN_STEPS.map((step) => ({
    id: step.id,
    label: step.label,
    detail: step.actorDE,
    text: step.detailDE
  }));

  const path = $derived(ALERT_PATHS[variant]);
  const signalS = $derived(alertSignalDurationS(variant, rateBps));
  const rows = $derived(
    Object.values(ALERT_PATHS).map((entry) => ({ ...entry, seconds: alertSignalDurationS(entry.id, rateBps) }))
  );

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(
    plotFrame(width, { height: rows.length * ROW_HEIGHT + 36, left: 4, right: 20, top: 0, bottom: 36 })
  );
  const x = $derived(scaleLinear([0, MAX_SECONDS], [frame.left, frame.right]));

  function handleStepSelect(index: number) {
    chosen = index;
    if (loop.playing) loop.toggle();
  }

  function handleToggle() {
    chosen = null;
    loop.toggle();
  }

  const seconds = (value: number) => `${formatFixed(value, 2)} s`;
  const variantOptions = Object.values(ALERT_PATHS).map((entry) => ({
    value: entry.id,
    label: entry.label
  }));
  const rateOptions = POCSAG_RATES_BPS.map((rate) => ({
    value: String(rate),
    label: `${formatNumber(rate, 0)} bit/s`
  }));
</script>

<WidgetFrame
  title="Alarmierungskette: vom Notruf bis zur Rückmeldung"
  description="Fünf Schritte: Notruf 112, Leitstelle, Alarmierung, Einsatzkräfte und Rückmeldung. Darunter die Aussendedauer der drei Alarmwege als Balken über einer gemeinsamen Zeitachse."
  playable
  playing={loop.playing}
  reducedMotion={loop.reducedMotion}
  ontoggle={handleToggle}
  footnote="Die Schritte haben keinen Zeitmaßstab. Berechnet ist allein die Aussendedauer des Telegramms: POCSAG nach ITU-R M.584-2, ZVEI-Tonfolge nach TR BOS, TETRA nach ETSI EN 300 392-2. Annahme: Ein TETRA-Multirahmen ist die kleinste Signalisierungseinheit. Rufaufbau- und Netzlaufzeiten sind nicht enthalten."
  stacked
  interactive
>
  <StepChain items={chain} {active} label="Alarmierungskette" onselect={handleStepSelect} />

  <h4>So lange ist der Alarm in der Luft</h4>
  <Plot {frame} bind:width>
    <Axis scale={x} side="bottom" values={[0, 0.5, 1, 1.5, 2, 2.5]} format={(value) => `${shortNumber(value)} s`} />
    {#each rows as row, index (row.id)}
      {@const top = index * ROW_HEIGHT}
      <text x={frame.left} y={top + 16} class:chosen={row.id === variant}>{row.label}</text>
      <rect
        x={frame.left}
        y={top + 24}
        width={x(row.seconds) - frame.left}
        height={BAR_HEIGHT}
        fill={row.id === variant ? 'var(--color-brand)' : 'var(--color-rest)'}
      />
      <text x={x(row.seconds) + 6} y={top + 36} class="value" class:chosen={row.id === variant}>
        {seconds(row.seconds)}
      </text>
    {/each}
  </Plot>

  {#snippet dataTable()}
    <table>
      <caption>Glieder der Alarmierungskette und Kennwerte des Alarmierungswegs</caption>
      <thead><tr><th>Glied</th><th>Beteiligte</th></tr></thead>
      <tbody>
        {#each CHAIN_STEPS as step (step.id)}
          <tr><td>{step.label}</td><td>{step.actorDE}</td></tr>
        {/each}
        <tr><th>Alarmierungsweg</th><td>{path.label}</td></tr>
        <tr><th>Träger</th><td>{path.carrierDE}</td></tr>
        <tr><th>Aussendedauer</th><td>{seconds(signalS)}</td></tr>
        <tr><th>TETRA-Zeitschlitz</th><td>{formatFixed(tetraSlotDurationS() * 1000, 2)} ms</td></tr>
        <tr><th>TETRA-Trägerabstand</th><td>{formatNumber(TETRA_CARRIER_HZ / 1000, 0)} kHz</td></tr>
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Select
      label="Alarmierungsweg"
      value={variant}
      options={variantOptions}
      onchange={(value) => (variant = value as AlertVariant)}
    />
    <Select
      label="Übertragungsrate des Funkrufs"
      value={String(rateBps)}
      options={rateOptions}
      disabled={variant !== 'pocsag'}
      hint={variant === 'pocsag' ? 'ITU-R M.584-2 kennt drei Raten.' : 'Nur beim POCSAG-Funkruf wirksam.'}
      onchange={(value) => (rateBps = Number(value))}
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Aussendedauer des Telegramms"
      value={seconds(signalS)}
      hint={path.payloadDE}
      emphasis="hero"
      copyable={false}
    />
    <ResultCard label="Träger" value={path.carrierDE} copyable={false} />
  {/snippet}

  {#snippet note()}
    <Callout tone="info" title={path.label} source={path.source}>
      {path.noteDE}
    </Callout>
    <Callout tone="warning" title="Warum hier keine Minutenangaben stehen">
      Wie lange Abfrage, Disposition und Ausrücken dauern, hängt von Leitstelle, Einsatzstichwort und Einheit ab. Für
      diese Glieder gibt es keinen zitierbaren Zahlenwert — die Kette ist deshalb bewusst ohne Zeitachse gezeichnet.
      Berechenbar ist nur, wie lange das Alarmierungstelegramm selbst in der Luft ist.
    </Callout>
  {/snippet}
</WidgetFrame>

<style>
  h4 {
    margin: 0.75rem 0 0.25rem;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
  }

  .value {
    font-variant-numeric: tabular-nums;
  }

  .chosen {
    font-weight: 600;
    fill: var(--color-ink);
  }
</style>
