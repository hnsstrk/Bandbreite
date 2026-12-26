<script lang="ts">
  /**
   * Elektromagnetisches Spektrum von 3 Hz bis 30 ZHz: Ablesung, Bedienleiste und Diagramm.
   * `frequencyHz` ist gebunden; ändert sie sich von außen, wandert der Ausschnitt mit.
   */
  import { untrack } from 'svelte';
  import SpectrumControls from './SpectrumControls.svelte';
  import type { BandChoice } from './spectrumData';
  import SpectrumFigure from './SpectrumFigure.svelte';
  import SpectrumReadout from './SpectrumReadout.svelte';
  import { SpectrumView } from './spectrumView.svelte';

  interface Props {
    frequencyHz: number;
    /** Ein Klick auf ein Band oder einen Dienst */
    onchoose?: (choice: BandChoice) => void;
  }

  let { frequencyHz = $bindable(), onchoose }: Props = $props();

  const view = new SpectrumView();

  $effect(() => {
    const hz = frequencyHz;
    untrack(() => view.follow(hz));
  });
</script>

<section class="spectrum" aria-label="Spektrum mit einstellbarer Frequenz">
  <SpectrumReadout {frequencyHz} />
  <SpectrumControls {view} {frequencyHz} />
  <figure>
    <SpectrumFigure bind:frequencyHz {view} {onchoose} />
  </figure>
  <p>
    Grenzen: Sichtbares Licht 380 bis 780 nm (CIE). Weiche und harte Röntgenstrahlung trennt ISO 21348 bei 0,1 nm.
    Röntgen und Gamma überlappen, sie unterscheiden sich nach der Entstehung.
  </p>
</section>

<style>
  .spectrum {
    display: flex;
    flex-direction: column;
    gap: 0.625rem;
  }

  figure {
    margin: 0;
  }

  figure > :global(.ui-plot-surface) {
    padding: 0.375rem 0.5rem;
    border: 1px solid var(--color-line);
    background: var(--color-surface);
  }

  p {
    margin: 0;
    font-size: var(--font-size-sm);
    color: var(--color-ink-muted);
  }
</style>
