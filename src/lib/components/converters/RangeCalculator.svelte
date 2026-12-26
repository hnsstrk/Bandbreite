<script lang="ts">
  /** Reichweite im freien Raum aus Sendeleistung und Empfindlichkeit, ohne Antennengewinn. */
  import NumberInput from '$lib/components/ui/NumberInput.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import { shortFrequency, shortLength } from '$lib/components/plot/format';
  import { FSPL, RX_SENSITIVITY, TX_POWER } from '$lib/data/explanations';
  import { calculateFSPL, calculateRange } from '$lib/utils/calculations';
  import { formatFixed } from '$lib/utils/formatting';
  import FieldPair from './FieldPair.svelte';

  interface Props {
    frequencyHz: number | null;
  }

  let { frequencyHz }: Props = $props();

  const DBM = [{ id: 'dBm', symbol: 'dBm', factor: 1 }];
  /** Richtwerte aus den Erläuterungen in `data/explanations.ts` */
  const TYPICAL = [
    { system: 'WLAN', tx: '15 bis 20 dBm', rx: '−90 bis −75 dBm' },
    { system: 'LoRa', tx: '10 bis 14 dBm', rx: 'bis −137 dBm' },
    { system: 'Mobilfunk', tx: 'bis 23 dBm', rx: '–' },
    { system: 'Bluetooth', tx: '–', rx: '−90 bis −70 dBm' }
  ];
  const METERS_PER_KM = 1e3;
  const KM_PER_MILLION = 1e6;

  let txPowerDbm = $state(20);
  let rxSensitivityDbm = $state(-90);

  const rangeMeters = $derived(
    frequencyHz !== null && frequencyHz > 0 ? calculateRange(frequencyHz, txPowerDbm, rxSensitivityDbm) : null
  );
  const lossDb = $derived(rangeMeters !== null && frequencyHz ? calculateFSPL(rangeMeters, frequencyHz) : null);

  function rangeText(meters: number | null): string {
    if (meters === null || !Number.isFinite(meters)) return '–';
    if (meters < 1) return shortLength(meters);
    if (meters < METERS_PER_KM) return `${formatFixed(meters, 2)} m`;
    const km = meters / METERS_PER_KM;
    return km < KM_PER_MILLION ? `${formatFixed(km, 2)} km` : `${formatFixed(km / KM_PER_MILLION, 2)} Mio. km`;
  }
</script>

<FieldPair summary="Formel und typische Werte">
  {#snippet fields()}
    <NumberInput id="tx-power" label="Sendeleistung (TX)" bind:value={txPowerDbm} units={DBM} />
    <NumberInput id="rx-sensitivity" label="Empfindlichkeit (RX)" bind:value={rxSensitivityDbm} units={DBM} />
  {/snippet}

  <div class="results">
    <ResultCard
      label={frequencyHz
        ? `Reichweite im freien Raum bei ${shortFrequency(frequencyHz, 4)}`
        : 'Reichweite im freien Raum'}
      value={rangeText(rangeMeters)}
      hint={rangeMeters === null ? 'Frequenz eingeben' : undefined}
      emphasis="hero"
      copyable={false}
    />
    <ResultCard
      label="Freiraumdämpfung"
      value={lossDb !== null && Number.isFinite(lossDb) ? formatFixed(lossDb, 1) : '–'}
      unit="dB"
      copyable={false}
    />
  </div>

  {#snippet details()}
    <span class="formula">FSPL = 20 · log₁₀(d) + 20 · log₁₀(f) − 147,55, mit d in m und f in Hz</span>
    <ul>
      <li>{FSPL.title}: {FSPL.short} Doppelte Distanz oder Frequenz bedeutet 6 dB mehr.</li>
      <li>{TX_POWER.title}: {TX_POWER.short}</li>
      <li>{RX_SENSITIVITY.title}: {RX_SENSITIVITY.short}</li>
    </ul>
    <table>
      <thead>
        <tr><th scope="col">System</th><th scope="col">Sendeleistung</th><th scope="col">Empfindlichkeit</th></tr>
      </thead>
      <tbody>
        {#each TYPICAL as { system, tx, rx } (system)}
          <tr><th scope="row">{system}</th><td>{tx}</td><td>{rx}</td></tr>
        {/each}
      </tbody>
    </table>
  {/snippet}
</FieldPair>

<style>
  .results {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.25rem 1.5rem;
  }

  .formula {
    font-size: var(--font-size-base);
    color: var(--color-ink);
  }

  ul {
    margin: 0;
    padding-left: 1.125rem;
    list-style: disc;
  }

  table {
    width: 100%;
    border-collapse: collapse;
  }

  th,
  td {
    padding: 0.375rem 0.75rem 0.375rem 0;
    border-bottom: 1px solid var(--color-line-subtle);
    text-align: left;
    font-weight: var(--font-weight-normal);
  }

  tbody th {
    color: var(--color-ink);
  }
</style>
