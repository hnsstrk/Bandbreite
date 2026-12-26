<script lang="ts">
  /**
   * ADS-B-Aussendung DF17: der ganze Rahmen mit seinen Bitfeldern und eine Lupe
   * auf Preambel und Formatkennung. Feldaufteilung und Zeitlagen in
   * ModeSFrameModel.ts (ICAO Annex 10 Vol. IV).
   */
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import { formatLocaleNumber } from '$lib/utils/formatting';
  import ModeSFramePlot from './ModeSFramePlot.svelte';
  import { SSR_REPLY_HZ } from './SsrModel';
  import {
    fieldTiming,
    frameDurationUs,
    toBinary,
    DF17_FIELDS,
    DF17_FORMAT_NUMBER,
    DF17_TOTAL_BITS,
    MODE_S_BIT_RATE_BPS,
    MODE_S_PULSE_WIDTH_US
  } from './ModeSFrameModel';

  let selectedId = $state('aa');

  const selected = $derived(DF17_FIELDS.find((field) => field.id === selectedId) ?? DF17_FIELDS[0]);
  const timing = $derived(fieldTiming(selected));
  const options = DF17_FIELDS.map((field) => ({
    value: field.id,
    label: `${field.label} — ${field.nameDE} (${field.bits} Bit)`
  }));
  /** Die ersten fünf Bit jeder DF17-Aussendung: 17 im Zweiersystem */
  const formatBits = toBinary(DF17_FORMAT_NUMBER, DF17_FIELDS[0].bits)
    .split('')
    .map((digit): 0 | 1 => (digit === '1' ? 1 : 0));
  const number = (value: number) => formatLocaleNumber(value, { maxFrac: 1 });
</script>

<WidgetFrame
  title="ADS-B-Aussendung (DF17)"
  description="Oben der ganze Rahmen von 120 Mikrosekunden: vier Preambelimpulse, danach 112 Bit in fünf Feldern. Darunter eine Lupe auf die ersten 13 Mikrosekunden: die Preambelimpulse bei 0, 1, 3,5 und 4,5 Mikrosekunden und das Bitmuster 1 0 0 0 1, das die Zahl 17 bedeutet. Bei einer Eins liegt der Impuls in der ersten Hälfte der Bitzelle, bei einer Null in der zweiten."
  footnote="{SSR_REPLY_HZ / 1e6} MHz, {number(MODE_S_BIT_RATE_BPS / 1e6)} Mbit/s, Impulsbreite {number(
    MODE_S_PULSE_WIDTH_US
  )} µs. Quelle: ICAO Annex 10 Vol. IV, §3.1.2.3; Feldbedeutung nach RTCA DO-260B."
>
  <ModeSFramePlot
    fields={DF17_FIELDS}
    title="{DF17_TOTAL_BITS} Bit in {number(frameDurationUs())} µs"
    {selectedId}
    lensBits={formatBits}
  />

  {#snippet dataTable()}
    <table>
      <caption>Felder der DF17-Aussendung</caption>
      <thead>
        <tr><th scope="col">Feld</th><th scope="col">Bits</th><th scope="col">Lage im Rahmen</th></tr>
      </thead>
      <tbody>
        {#each DF17_FIELDS as field (field.id)}
          {@const span = fieldTiming(field)}
          <tr>
            <td>{field.label} — {field.nameDE}</td>
            <td>{field.startBit} bis {field.startBit + field.bits - 1}</td>
            <td>{number(span.startUs)} bis {number(span.startUs + span.durationUs)} µs</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Select label="Feld auswählen" bind:value={selectedId} {options} />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="{selected.label} — {selected.nameDE}"
      value="{selected.bits} Bit"
      secondary="Bit {selected.startBit} bis {selected.startBit + selected.bits - 1}, {number(
        timing.startUs
      )} bis {number(timing.startUs + timing.durationUs)} µs"
      hint={selected.purposeDE}
      emphasis="hero"
      copyable={false}
    />
  {/snippet}
</WidgetFrame>
