<script lang="ts">
  /**
   * FDD und TDD als Zeit-Frequenz-Feld: links zwei durchgehende Bänder, rechts
   * ein Band mit wechselnder Richtung. Rechnung in FddTddModel.ts (Bandgrenzen
   * aus $lib/data/mobileNetworks).
   */
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import Slider from '$lib/components/ui/Slider.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import Callout from '$lib/components/ui/Callout.svelte';
  import { formatDistance, formatFixed, formatFrequency, formatNumber, formatPercentage } from '$lib/utils/formatting';
  import FddTddField, { type FieldBlock } from './FddTddField.svelte';
  import {
    duplexSegments,
    duplexSpacingHz,
    findBand,
    guardRangeM,
    guardTimeS,
    patternString,
    periodDurationS,
    slotDurationS,
    slotPattern,
    slotShares,
    symbolDurationS,
    FDD_BANDS,
    FDD_TDD_DEFAULTS,
    FDD_TDD_LIMITS,
    SCS_OPTIONS_HZ,
    SYMBOLS_PER_SLOT,
    TDD_BANDS
  } from './FddTddModel';

  const SIDE_BY_SIDE = 760;
  const MS = 1e3;
  const MHZ = 1e6;
  /** Kurze Muster erscheinen zweimal, damit der Wechsel sichtbar wird. */
  const REPEAT_UP_TO = 6;

  let fddBandId = $state<string>(FDD_TDD_DEFAULTS.fddBandId);
  let tddBandId = $state<string>(FDD_TDD_DEFAULTS.tddBandId);
  let scsHz = $state<number>(FDD_TDD_DEFAULTS.subcarrierSpacingHz);
  let dlSlots = $state<number>(FDD_TDD_DEFAULTS.dlSlots);
  let ulSlots = $state<number>(FDD_TDD_DEFAULTS.ulSlots);
  let guardSymbols = $state<number>(FDD_TDD_DEFAULTS.guardSymbols);

  const fddBand = $derived(findBand(FDD_BANDS, fddBandId));
  const tddBand = $derived(findBand(TDD_BANDS, tddBandId));
  const spacingHz = $derived(duplexSpacingHz(fddBand));
  const pattern = $derived(slotPattern(dlSlots, ulSlots));
  const shares = $derived(slotShares(pattern));
  const guardS = $derived(guardTimeS(guardSymbols, scsHz));
  const periodS = $derived(periodDurationS(pattern, scsHz));

  const shown = $derived(pattern.length <= REPEAT_UP_TO ? [...pattern, ...pattern] : pattern);
  const slotMs = $derived(slotDurationS(scsHz) * MS);
  const durationMs = $derived(shown.length * slotMs);
  const fddBlocks = $derived.by((): FieldBlock[] => [
    {
      direction: 'dl',
      fromMs: 0,
      toMs: durationMs,
      minMhz: fddBand.downlinkMinHz / MHZ,
      maxMhz: fddBand.downlinkMaxHz / MHZ,
      text: 'Downlink, ohne Pause'
    },
    {
      direction: 'ul',
      fromMs: 0,
      toMs: durationMs,
      minMhz: fddBand.uplinkMinHz / MHZ,
      maxMhz: fddBand.uplinkMaxHz / MHZ,
      text: 'Uplink, ohne Pause'
    }
  ]);
  const tddBlocks = $derived(
    duplexSegments(shown, guardSymbols).map((segment): FieldBlock => ({
      direction: segment.direction,
      fromMs: segment.from * slotMs,
      toMs: segment.to * slotMs,
      minMhz: tddBand.downlinkMinHz / MHZ,
      maxMhz: tddBand.downlinkMaxHz / MHZ
    }))
  );

  const ms = (seconds: number) => `${formatFixed(seconds * 1000, 3)} ms`;
  const us = (seconds: number) => `${formatFixed(seconds * 1e6, 1)} µs`;
</script>

<WidgetFrame
  title="FDD und TDD im Zeit-Frequenz-Bild"
  description="Zwei Zeit-Frequenz-Felder mit derselben Zeitachse. Beim Frequenzduplex liegen Downlink und Uplink als zwei durchgehende Bänder übereinander, getrennt durch den Duplexabstand. Beim Zeitduplex wechselt die Richtung in einem einzigen Band von Zeitschlitz zu Zeitschlitz."
  footnote="Bandgrenzen nach 3GPP TS 36.101 Tab. 5.5-1 und TS 38.101-1; Numerologie (14 Symbole je Slot, Slotdauer 1 ms bei 15 kHz) nach TS 38.211 §4.3, Slot-Format und Sonderslot nach TS 38.213 §11.1, Aufteilung des Sonderslots als typisches Beispiel. Beide Frequenzachsen haben ihren eigenen Maßstab. Die Schutzzeit begrenzt die Zellgröße, weil das letzte Downlink-Symbol den entferntesten Teilnehmer erreichen und dessen Antwort zurücklaufen muss."
>
  {#snippet children(stageWidth)}
    <ul class="names">
      <li><span class="swatch"></span>Downlink: Basisstation sendet</li>
      <li><span class="swatch swatch--ul"></span>Uplink: Gerät sendet</li>
    </ul>
    <div class="stage" class:stage--split={stageWidth >= SIDE_BY_SIDE}>
      <div>
        <FddTddField
          title="FDD in {fddBand.band}: zwei Bänder, gleichzeitig"
          blocks={fddBlocks}
          {durationMs}
          edgesMhz={[fddBand.downlinkMinHz, fddBand.downlinkMaxHz, fddBand.uplinkMinHz, fddBand.uplinkMaxHz].map(
            (hz) => hz / MHZ
          )}
          spacing={{
            from: fddBand.uplinkMinHz / MHZ,
            to: fddBand.downlinkMinHz / MHZ,
            label: formatFrequency(spacingHz, 0)
          }}
        />
      </div>
      <div>
        <FddTddField
          title="TDD in {tddBand.band}: ein Band, abwechselnd"
          blocks={tddBlocks}
          {durationMs}
          edgesMhz={[tddBand.downlinkMinHz / MHZ, tddBand.downlinkMaxHz / MHZ]}
          slots={{ names: shown, slotMs }}
        />
      </div>
    </div>
    <p class="note">
      D ist ein Zeitschlitz für den Downlink, U einer für den Uplink. S ist der Sonderslot dazwischen: Seine Lücke ist
      die Schutzzeit von {us(guardS)}, in der niemand sendet.
    </p>
  {/snippet}

  {#snippet dataTable()}
    <table>
      <caption>Duplexverfahren im Vergleich</caption>
      <tbody>
        <tr><th>FDD-Band</th><td>{fddBand.band} ({fddBand.nameDE})</td></tr>
        <tr
          ><th>Uplink</th><td
            >{formatFrequency(fddBand.uplinkMinHz, 0)} bis {formatFrequency(fddBand.uplinkMaxHz, 0)}</td
          ></tr
        >
        <tr
          ><th>Downlink</th><td
            >{formatFrequency(fddBand.downlinkMinHz, 0)} bis {formatFrequency(fddBand.downlinkMaxHz, 0)}</td
          ></tr
        >
        <tr><th>Duplexabstand</th><td>{formatFrequency(spacingHz, 0)}</td></tr>
        <tr><th>TDD-Band</th><td>{tddBand.band} ({tddBand.nameDE})</td></tr>
        <tr><th>Slot-Muster</th><td>{patternString(pattern)}</td></tr>
        <tr><th>Anteil Downlink</th><td>{formatPercentage(shares.dl * 100, 0)}</td></tr>
        <tr><th>Anteil Sonderslot</th><td>{formatPercentage(shares.special * 100, 0)}</td></tr>
        <tr><th>Anteil Uplink</th><td>{formatPercentage(shares.ul * 100, 0)}</td></tr>
        <tr><th>Slotdauer</th><td>{ms(slotDurationS(scsHz))}</td></tr>
        <tr><th>Periode</th><td>{ms(periodS)}</td></tr>
        <tr><th>Symboldauer</th><td>{us(symbolDurationS(scsHz))}</td></tr>
        <tr><th>Schutzzeit</th><td>{us(guardS)}</td></tr>
        <tr><th>Zellgrenze aus der Schutzzeit</th><td>{formatDistance(guardRangeM(guardS), 1)}</td></tr>
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Select
      label="Gepaartes Band (FDD)"
      bind:value={fddBandId}
      options={FDD_BANDS.map((band) => ({ value: band.id, label: `${band.band} — ${band.nameDE}` }))}
    />
    <Select
      label="Ungepaartes Band (TDD)"
      bind:value={tddBandId}
      options={TDD_BANDS.map((band) => ({ value: band.id, label: `${band.band} — ${band.nameDE}` }))}
    />
    <Select
      label="Unterträgerabstand"
      value={String(scsHz)}
      options={SCS_OPTIONS_HZ.map((hz) => ({
        value: String(hz),
        label: `${formatNumber(hz / 1000, 0)} kHz — Slot ${ms(slotDurationS(hz))}`
      }))}
      onchange={(value) => (scsHz = Number(value))}
    />
    <Slider
      label="Downlink-Slots je Periode"
      bind:value={dlSlots}
      min={FDD_TDD_LIMITS.dlSlots.min}
      max={FDD_TDD_LIMITS.dlSlots.max}
      step={1}
      format={(v) => formatNumber(v, 0)}
    />
    <Slider
      label="Uplink-Slots je Periode"
      bind:value={ulSlots}
      min={FDD_TDD_LIMITS.ulSlots.min}
      max={FDD_TDD_LIMITS.ulSlots.max}
      step={1}
      format={(v) => formatNumber(v, 0)}
    />
    <Slider
      label="Schutzsymbole im Sonderslot"
      bind:value={guardSymbols}
      min={FDD_TDD_LIMITS.guardSymbols.min}
      max={FDD_TDD_LIMITS.guardSymbols.max}
      step={1}
      format={(v) => `${formatNumber(v, 0)} von ${formatNumber(SYMBOLS_PER_SLOT, 0)}`}
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Duplexabstand {fddBand.band}"
      value={formatFrequency(spacingHz, 0)}
      hint="fest verdrahtet, keine Umverteilung möglich"
      emphasis="hero"
      copyable={false}
    />
    <ResultCard
      label="Aufteilung {patternString(pattern)}"
      value="{formatPercentage(shares.dl * 100, 0)} Downlink"
      hint="{formatPercentage(shares.ul * 100, 0)} Uplink, {formatPercentage(shares.special * 100, 0)} Sonderslot"
      copyable={false}
    />
    <ResultCard
      label="Schutzzeit → Zellgrenze"
      value={formatDistance(guardRangeM(guardS), 1)}
      hint="{us(guardS)} bei {formatNumber(guardSymbols, 0)} Symbolen"
      copyable={false}
    />
  {/snippet}

  {#snippet note()}
    <Callout tone="info" title="Was jedes Verfahren teuer macht">
      FDD braucht ein gepaartes Spektrum und im Gerät eine Duplexweiche, die zwei Blöcke im Abstand von {formatFrequency(
        spacingHz,
        0
      )} sauber trennt. Dafür ist die Aufteilung fest bei 50 zu 50 — auch dann, wenn fast alle Daten in eine Richtung fließen.
      TDD kommt mit einem Block und einem Umschalter aus und lässt sich beliebig verteilen; dafür müssen benachbarte Netze
      dasselbe Muster synchron fahren, und die Schutzzeit begrenzt die Zellgröße.
    </Callout>
  {/snippet}
</WidgetFrame>

<style>
  .stage {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
  }

  .stage--split {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .stage > div {
    min-width: 0;
  }

  .names {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1.25rem;
    margin: 0 0 0.75rem;
    padding: 0;
    list-style: none;
    font-size: var(--font-size-sm);
  }

  .names li {
    display: flex;
    align-items: center;
    gap: 0.375rem;
  }

  .swatch {
    width: 0.875rem;
    height: 0.875rem;
    background-color: var(--color-series-1);
  }

  .swatch--ul {
    background-color: var(--color-series-2);
  }

  .note {
    margin: 0.5rem 0 0;
    font-size: var(--font-size-sm);
    color: var(--color-ink-muted);
  }
</style>
