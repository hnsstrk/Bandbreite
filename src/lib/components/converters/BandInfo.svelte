<script lang="ts">
  /**
   * Bandtafel: alle Bänder, in denen eine Frequenz liegt, mit Grenzen in Frequenz und
   * Wellenlänge. Mit `onchoose` werden die Bandnamen zu Schaltern.
   */
  import { shortLength } from '$lib/components/plot/format';
  import {
    SYSTEM_NAMES,
    bandList,
    rangeText,
    type BandChoice,
    type SpectrumBand
  } from '$lib/components/spectrum/spectrumData';
  import InfoTooltip from '$lib/components/ui/InfoTooltip.svelte';
  import { bandExplanations } from '$lib/data/explanations';
  import { frequencyToWavelength } from '$lib/utils/calculations';

  interface Props {
    frequencyHz?: number | null;
    /** Kennung des hervorgehobenen Bands */
    currentId?: string;
    onchoose?: (choice: BandChoice) => void;
  }

  let { frequencyHz = null, currentId, onchoose }: Props = $props();

  const bands = $derived(frequencyHz !== null && frequencyHz > 0 ? bandList(frequencyHz) : []);

  function explanationOf(band: SpectrumBand) {
    return band.system in bandExplanations ? bandExplanations[band.system as keyof typeof bandExplanations] : undefined;
  }

  /** Bandgrenzen sind runde Frequenzen; zwei Stellen geben die übliche Welle wieder: 1 m bis 10 m. */
  const WAVE_DIGITS = 2;
  const waveText = (hz: number, digits = WAVE_DIGITS) => shortLength(frequencyToWavelength(hz), digits);

  /** Obere Bandgrenze ist die kürzere Welle; NATO A beginnt bei 0 Hz und hat keine längste. */
  function wavelengths({ from, to }: SpectrumBand): string {
    if (from <= 0) return `ab ${waveText(to)}`;
    // Schmale Dienste brauchen eine Stelle mehr, sonst stünde dort „12 cm – 12 cm".
    const digits = waveText(to) === waveText(from) ? WAVE_DIGITS + 1 : WAVE_DIGITS;
    return `${waveText(to, digits)} – ${waveText(from, digits)}`;
  }
</script>

{#if bands.length === 0}
  <p class="empty">
    {frequencyHz ? 'Für diese Frequenz ist kein Band festgelegt.' : 'Frequenz eingeben, dann stehen hier die Bänder.'}
  </p>
{:else}
  <div class="table-scroll">
    <table class="data-table">
      <thead>
        <tr>
          <th scope="col">Einteilung</th>
          <th scope="col">Band</th>
          <th scope="col">Frequenz</th>
          <th scope="col">Wellenlänge</th>
        </tr>
      </thead>
      <tbody>
        {#each bands as band (band.id)}
          {@const explanation = explanationOf(band)}
          <tr class:is-current={band.id === currentId}>
            <th scope="row">
              {SYSTEM_NAMES[band.system]}
              {#if explanation}<InfoTooltip {...explanation} />{/if}
            </th>
            <td>
              {#if onchoose}
                <button
                  type="button"
                  aria-pressed={band.id === currentId}
                  onclick={() => onchoose({ system: band.system, id: band.id })}>{band.title}</button
                >
              {:else}
                {band.title}
              {/if}
            </td>
            <td>{rangeText(band.from, band.to)}</td>
            <td>{wavelengths(band)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}

<style>
  .empty {
    margin: 0;
    color: var(--color-ink-muted);
  }

  th {
    white-space: nowrap;
  }

  button {
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    text-decoration: underline;
    text-decoration-color: var(--color-line-strong);
    text-underline-offset: 0.2em;
    cursor: pointer;
  }

  button:hover {
    text-decoration-color: currentcolor;
  }

  @media (max-width: 47.99rem) {
    .data-table {
      font-size: var(--font-size-sm);
    }

    button {
      min-height: 1.75rem;
    }
  }
</style>
