<script lang="ts">
  /** Ablesungen des Modulationslabors: Bandbreite, dazu die Kenngrößen des Verfahrens. */
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import { formatFixed, formatFrequency, formatNumber } from '$lib/utils/formatting';
  import {
    SCHEME_STATES,
    amSidebandPowerRatio,
    fmModulationIndex,
    isOvermodulated,
    type WaveformParams
  } from '$lib/utils/modulationMath';
  import {
    bitsPerSymbol,
    isDigital,
    isScheme,
    labBitErrorRate,
    labRequiredSnrDb,
    type LabKind
  } from './ModulationLabModel';
  import { formatRate } from './ModulationOptions';

  interface Props {
    kind: LabKind;
    params: WaveformParams;
    snrDb: number;
    bandwidthHz: number;
  }

  let { kind, params, snrDb, bandwidthHz }: Props = $props();

  /** Darunter schreibt die Ablesung keine Fehlerrate mehr aus. */
  const SMALLEST_RATE = 1e-12;

  const digital = $derived(isDigital(kind));
  const rate = $derived(labBitErrorRate(kind, snrDb));
  const needed = $derived(labRequiredSnrDb(kind));
  const index = $derived(
    kind === 'pm' ? params.phaseDeviationRad : fmModulationIndex(params.deviationHz, params.messageHz)
  );
  const formatDb = (value: number) => `${formatNumber(value, 1)} dB`;
</script>

<ResultCard label="Belegte Bandbreite B" value={formatFrequency(bandwidthHz)} emphasis="hero" copyable={false} />
{#if digital}
  <ResultCard
    label="Bit je Symbol"
    value={String(bitsPerSymbol(kind))}
    hint={isScheme(kind) ? `${SCHEME_STATES[kind]} Symbole` : '2 Zustände'}
    copyable={false}
  />
  <ResultCard label="Bitfehlerrate" value={rate < SMALLEST_RATE ? 'unter 10⁻¹²' : formatRate(rate)} copyable={false} />
  <ResultCard
    label="Nötig für 10⁻⁶: E_s/N₀"
    value={formatDb(needed)}
    hint={snrDb < needed ? `${formatDb(needed - snrDb)} fehlen` : `${formatDb(snrDb - needed)} Reserve`}
    copyable={false}
  />
{:else if kind === 'am'}
  <ResultCard
    label="Leistung in den Seitenbändern"
    value={formatNumber(amSidebandPowerRatio(params.amDepth) * 100, 1)}
    unit="%"
    copyable={false}
  />
  {#if isOvermodulated(params.amDepth)}
    <ResultCard label="Übermodulation" value="m > 1" hint="Die Hüllkurve klappt um" tone="warning" copyable={false} />
  {/if}
{:else}
  <ResultCard
    label="Modulationsindex β"
    value={formatFixed(index, 2)}
    hint={index <= 1 ? 'schmalbandig' : 'breitbandig'}
    copyable={false}
  />
{/if}
