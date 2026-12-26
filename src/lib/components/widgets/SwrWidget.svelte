<script lang="ts">
  /**
   * Anpassung auf einen Blick: Stehwellenverhältnis, Reflexionsfaktor,
   * Rückflussdämpfung, reflektierte Leistung und Fehlanpassungsverlust
   * hängen alle am selben Wert. Das Bild zeigt, woher er kommt: die stehende
   * Welle auf der Leitung, darunter die Aufteilung der Leistung.
   */
  import ChartFrame from '$lib/components/charts/ChartFrame.svelte';
  import Slider from '$lib/components/ui/Slider.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import { formatNumber } from '$lib/utils/formatting';
  import { mismatchLossDb, reflectedPowerPercent, reflectionFromVswr, returnLossDb } from '$lib/utils/antennaMath';
  import SwrLinePlot from './SwrLinePlot.svelte';

  const SWR_MIN = 1;
  const SWR_MAX = 10;
  /** Bis hierher gilt eine Antennenanlage als gut angepasst. */
  const SWR_GOOD = 1.5;
  /** Ab hier schalten viele Sender ihre Leistung zurück. */
  const SWR_CRITICAL = 3;
  const FULL_PERCENT = 100;
  /** Stützwerte der Wertetabelle */
  const TABLE_VALUES = [1.2, 1.5, 2, 3, 5, 10];

  let vswr = $state(1.5);

  const reflection = $derived(reflectionFromVswr(vswr));
  const returnLoss = $derived(returnLossDb(reflection));
  const reflectedPercent = $derived(reflectedPowerPercent(reflection));
  const mismatchLoss = $derived(mismatchLossDb(reflection));
  const verdict = $derived(
    vswr <= SWR_GOOD
      ? 'gut angepasst'
      : vswr < SWR_CRITICAL
        ? 'brauchbar, aber verbesserungswürdig'
        : 'kritisch — viele Sender regeln hier ab'
  );
</script>

<ChartFrame
  description="Betrag der Spannung entlang der Speiseleitung bis zur Antenne. Bei Anpassung ist sie überall gleich. Je schlechter die Anpassung, desto weiter liegen Maxima und Minima auseinander; sie folgen im Abstand einer halben Wellenlänge aufeinander."
  minWidth={0}
  footnote="Spannung bezogen auf die hinlaufende Welle; gestrichelt: angepasste Leitung. Gerechnet für eine verlustfreie Leitung und eine reelle Antennenimpedanz über dem Wellenwiderstand. Auf einer Leitung mit Dämpfung sinkt das SWR zum Sender hin."
>
  {#snippet readout()}
    <ResultCard
      label="Reflektierte Leistung"
      value={formatNumber(reflectedPercent, 1)}
      unit="%"
      emphasis="hero"
      hint={verdict}
    />
    <ResultCard label="Reflexionsfaktor |Γ|" value={formatNumber(reflection, 3)} hint="Γ = (s − 1)/(s + 1)" />
    <ResultCard
      label="Rückflussdämpfung"
      value={Number.isFinite(returnLoss) ? formatNumber(returnLoss, 2) : '∞'}
      unit="dB"
      hint="RL = −20 · log₁₀|Γ|"
    />
    <ResultCard
      label="Fehlanpassungsverlust"
      value={formatNumber(mismatchLoss, 2)}
      unit="dB"
      hint="−10 · log₁₀(1 − |Γ|²)"
    />
  {/snippet}
  {#snippet children(stageWidth)}
    <SwrLinePlot width={Math.max(280, stageWidth - 24)} {reflection} />
    <div class="power" aria-hidden="true">
      <span class="power__head">Leistung</span>
      <div class="bar"><div class="bar__reflected" style="width: {reflectedPercent}%"></div></div>
      <div class="power__labels">
        <span>zur Antenne {formatNumber(FULL_PERCENT - reflectedPercent, 1)} %</span>
        <span>reflektiert {formatNumber(reflectedPercent, 1)} %</span>
      </div>
    </div>
  {/snippet}
  {#snippet controls()}
    <Slider
      label="Stehwellenverhältnis SWR"
      bind:value={vswr}
      min={SWR_MIN}
      max={SWR_MAX}
      step={0.05}
      format={(value) => `${formatNumber(value, 2)} : 1`}
      ticks={[
        { at: 1, label: '1' },
        { at: 2, label: '2' },
        { at: 5, label: '5' },
        { at: 10, label: '10' }
      ]}
    />
  {/snippet}
  {#snippet dataTable()}
    <table>
      <caption>Kennwerte bei verschiedenen Stehwellenverhältnissen</caption>
      <thead>
        <tr>
          <th scope="col">SWR</th>
          <th scope="col">Reflexionsfaktor</th>
          <th scope="col">Rückflussdämpfung</th>
          <th scope="col">reflektierte Leistung</th>
          <th scope="col">Fehlanpassungsverlust</th>
        </tr>
      </thead>
      <tbody>
        {#each TABLE_VALUES as value (value)}
          {@const gamma = reflectionFromVswr(value)}
          <tr>
            <th scope="row">{formatNumber(value, 1)} : 1</th>
            <td>{formatNumber(gamma, 3)}</td>
            <td>{formatNumber(returnLossDb(gamma), 1)} dB</td>
            <td>{formatNumber(reflectedPowerPercent(gamma), 1)} %</td>
            <td>{formatNumber(mismatchLossDb(gamma), 2)} dB</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/snippet}
</ChartFrame>

<style>
  .power {
    padding-top: 0.75rem;
    font-size: var(--font-size-xs);
    color: var(--color-ink);
  }

  .power__head {
    font-size: 13px;
    font-weight: var(--font-weight-semibold);
  }

  .bar {
    display: flex;
    justify-content: flex-end;
    height: 1.25rem;
    margin-block: 0.25rem;
    border: 1px solid var(--color-line-strong);
    background-color: var(--color-band);
  }

  .bar__reflected {
    background-color: var(--color-series-1);
  }

  .power__labels {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
  }
</style>
