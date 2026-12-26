<script lang="ts">
  /** Wertetabelle des Modulationslabors: Einstellungen, Symbole bzw. Spektrallinien. */
  import MathText from '$lib/components/ui/MathText.svelte';
  import { formatFixed, formatFrequency, formatNumber } from '$lib/utils/formatting';
  import {
    noiseSigmaFromSnrDb,
    requiredEbN0Db,
    spectrumLines,
    type ModulationKind,
    type WaveformParams
  } from '$lib/utils/modulationMath';
  import {
    isDigital,
    isScheme,
    labBandwidthHz,
    labRequiredSnrDb,
    symbolPoints,
    type LabKind
  } from './ModulationLabModel';

  import { formatSymbolRate } from './ModulationOptions';

  interface Props {
    label: string;
    kind: LabKind;
    params: WaveformParams;
    snrDb: number;
  }

  let { label, kind, params, snrDb }: Props = $props();

  const digital = $derived(isDigital(kind));
  const points = $derived(symbolPoints(kind));
  const rows = $derived<[string, string][]>([
    ['Verfahren', label],
    [
      digital ? 'Symbolrate R_s' : 'Nachrichtenfrequenz f_m',
      digital ? formatSymbolRate(params.messageHz) : formatFrequency(params.messageHz)
    ],
    ['Trägerfrequenz f_c', formatFrequency(params.carrierHz)],
    ['Belegte Bandbreite B', formatFrequency(labBandwidthHz(kind, params))],
    ['Störabstand', `${formatNumber(snrDb, 1)} dB`],
    ['Rauschstreuung σ je Komponente', formatFixed(noiseSigmaFromSnrDb(snrDb), 3)],
    ...(digital
      ? ([['Nötiges E_s/N₀ für Bitfehlerrate 10⁻⁶', `${formatNumber(labRequiredSnrDb(kind), 1)} dB`]] as [
          string,
          string
        ][])
      : []),
    ...(isScheme(kind)
      ? ([['Nötiges E_b/N₀ für Bitfehlerrate 10⁻⁶', `${formatNumber(requiredEbN0Db(kind), 1)} dB`]] as [
          string,
          string
        ][])
      : [])
  ]);
</script>

<table>
  <caption>Eingestellte Werte</caption>
  <tbody>
    {#each rows as [name, value] (name)}
      <tr><th scope="row"><MathText text={name} /></th><td>{value}</td></tr>
    {/each}
  </tbody>
</table>

{#if points.length > 0}
  <table>
    <caption>Symbole mit Gray-codierten Bits</caption>
    <thead>
      <tr><th scope="col">Bits</th><th scope="col">I</th><th scope="col">Q</th></tr>
    </thead>
    <tbody>
      {#each points as point (point.index)}
        <tr>
          <th scope="row">{point.bits}</th>
          <td>{formatFixed(point.i, 2)}</td>
          <td>{formatFixed(point.q, 2)}</td>
        </tr>
      {/each}
    </tbody>
  </table>
{:else if !digital}
  <table>
    <caption>Linien des Spektrums</caption>
    <thead>
      <tr><th scope="col">Linie</th><th scope="col">Frequenz</th><th scope="col">Amplitude</th></tr>
    </thead>
    <tbody>
      {#each spectrumLines(kind as ModulationKind, params) as line (line.label)}
        <tr>
          <th scope="row">{line.label}</th>
          <td>{formatFrequency(params.carrierHz + line.offsetHz)}</td>
          <td>{formatFixed(line.amplitude, 2)}</td>
        </tr>
      {/each}
    </tbody>
  </table>
{/if}
