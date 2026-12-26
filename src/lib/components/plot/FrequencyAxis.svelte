<script lang="ts">
  /**
   * Frequenzachse unter der Zeichenfläche, auf Wunsch mit Wellenlängen darüber.
   * Titel in enger Fassung: f und λ.
   */
  import { frequencyToWavelength, wavelengthToFrequency } from '$lib/utils/calculations';
  import Axis from './Axis.svelte';
  import { shortFrequency, shortLength } from './format';
  import { getPlotContext } from './frame.svelte';
  import type { PlotScale } from './ticks';

  interface Props {
    /** Logarithmische Skala in Hz */
    scale: PlotScale;
    /** Zweite Achse mit Wellenlängen an der Oberkante */
    wavelength?: boolean;
    grid?: boolean;
    /** Lage beider Achsen in px, wenn sie nicht am Rand der Zeichenfläche liegen */
    at?: { top: number; bottom: number };
    /** Senkrechte Linien in px, denen die Werte ausweichen */
    cuts?: readonly number[];
  }

  let { scale, wavelength = false, grid = true, at, cuts }: Props = $props();

  const plot = getPlotContext();
  const compact = $derived(plot.frame.compact);

  /** Dieselbe Achse in Metern: runde Wellenlängen statt umgerechneter Frequenzen */
  const lengthScale = $derived.by((): PlotScale => {
    const position = (meters: number) => scale(wavelengthToFrequency(meters));
    return Object.assign(position, {
      invert: (pixel: number) => frequencyToWavelength(scale.invert(pixel)),
      domain: () => scale.domain().map((hz) => frequencyToWavelength(hz)),
      range: () => scale.range(),
      ticks: () => [],
      base: scale.base
    });
  });
</script>

<Axis {scale} side="bottom" format={shortFrequency} title={compact ? 'f' : 'Frequenz'} {grid} at={at?.bottom} {cuts} />
{#if wavelength}
  <Axis
    scale={lengthScale}
    side="top"
    format={shortLength}
    title={compact ? 'λ' : 'Wellenlänge'}
    grid={false}
    at={at?.top}
  />
{/if}
