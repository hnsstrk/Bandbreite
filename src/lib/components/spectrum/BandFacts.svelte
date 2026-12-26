<script lang="ts">
  /** Was an einer Frequenz gilt: Ausbreitung und Nutzung, oberhalb des Funks die Photonenenergie. */
  import { ITU_BANDS } from '$lib/data/bands';
  import { MICROWAVES, OVERLAP_ID, PROPAGATION, bandsAt, photonEnergyText, type SpectrumBand } from './spectrumData';

  interface Props {
    frequencyHz: number;
    /** Band, um das es in der Tafel geht; bringt seine Einschränkung mit */
    band: SpectrumBand | undefined;
  }

  let { frequencyHz, band }: Props = $props();

  const at = $derived(bandsAt(frequencyHz));
  const itu = $derived(ITU_BANDS.find(({ id }) => id === at.itu?.id));
  const propagation = $derived(at.itu?.propagation && PROPAGATION[at.itu.propagation]);
  const services = $derived(at.services.map((service) => service.title).join(' · '));
  const ionizing = $derived(at.radiation?.id === OVERLAP_ID || at.radiation?.id === 'em-gamma');
</script>

<dl>
  {#if propagation}
    <dt>Ausbreitung</dt>
    <dd>
      <span
        class="swatch"
        style:background={`linear-gradient(${propagation.colors[0]} 50%, ${propagation.colors[1]} 50%)`}
      ></span>{propagation.name}
    </dd>
  {/if}
  {#if frequencyHz >= MICROWAVES.to}
    <dt>Photonenenergie</dt>
    <dd>{photonEnergyText(frequencyHz)}</dd>
  {/if}
  {#if itu && itu.applications.length > 0}
    <dt>Typische Nutzung {itu.name}</dt>
    <dd>{itu.applications.join(' · ')}</dd>
  {/if}
  {#if services}
    <dt>Dienste an dieser Frequenz</dt>
    <dd>{services}</dd>
  {/if}
  {#if itu?.notes}
    <dt>Hinweis</dt>
    <dd>{itu.notes}</dd>
  {/if}
  {#if band?.caution}
    <dt>Bandgrenzen</dt>
    <dd>Die Grenzen dieses Bands sind nicht amtlich gesichert.</dd>
  {/if}
  {#if ionizing}
    <dt>Abgrenzung</dt>
    <dd>Röntgen entsteht in der Elektronenhülle, Gamma im Atomkern. ISO 21348 trennt formal bei 1 pm.</dd>
  {/if}
</dl>

<style>
  dl {
    display: grid;
    grid-template-columns: 11.25rem minmax(0, 1fr);
    margin: 0.75rem 0 0;
    font-size: var(--font-size-base);
  }

  dt,
  dd {
    margin: 0;
    padding: 0.375rem 0.5rem;
    border-bottom: 1px solid var(--color-line-subtle);
  }

  dt {
    color: var(--color-ink-subtle);
  }

  .swatch {
    display: inline-block;
    width: 1.125rem;
    height: 0.375rem;
    margin-right: 0.5rem;
    vertical-align: middle;
  }

  @media (max-width: 47.99rem) {
    dl {
      display: block;
      font-size: var(--font-size-sm);
    }

    dt {
      padding-bottom: 0;
      border-bottom: 0;
    }

    dd {
      padding-top: 0.125rem;
    }
  }
</style>
