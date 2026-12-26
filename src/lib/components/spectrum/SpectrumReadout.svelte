<script lang="ts">
  /** Ablesung über dem Spektrum: die eingestellte Frequenz und alles, was an ihr liegt. */
  import { shortFrequency, shortLength } from '$lib/components/plot';
  import { frequencyToWavelength } from '$lib/utils/calculations';
  import { MICROWAVES, PROPAGATION, bandsAt, photonEnergyText, rangeText } from './spectrumData';

  interface Props {
    frequencyHz: number;
  }

  let { frequencyHz }: Props = $props();

  interface Entry {
    label: string;
    value: string;
    /** `hero`: groß, `minor`: auf schmalen Schirmen ausgeblendet */
    kind?: 'hero' | 'minor';
  }

  const entries = $derived.by((): Entry[] => {
    const { radiation, itu, ieee, nato, services } = bandsAt(frequencyHz);
    const start: Entry[] = [
      { label: 'Frequenz', value: shortFrequency(frequencyHz, 4), kind: 'hero' },
      { label: 'Wellenlänge', value: shortLength(frequencyToWavelength(frequencyHz)), kind: 'hero' },
      { label: 'Strahlung', value: radiation?.title ?? '–' }
    ];
    if (frequencyHz >= MICROWAVES.to || !itu?.propagation) {
      return [...start, { label: 'Photonenenergie', value: photonEnergyText(frequencyHz) }];
    }
    return [
      ...start,
      // IEEE zählt zuerst; unter 3 MHz gibt es dort kein Band, dann steht schmal die ITU.
      {
        label: 'IEEE',
        value: ieee ? `${ieee.name} · ${rangeText(ieee.from, ieee.to)}` : '–',
        kind: ieee ? undefined : 'minor'
      },
      { label: 'ITU', value: itu.title, kind: ieee ? 'minor' : undefined },
      { label: 'NATO', value: nato?.name ?? '–', kind: 'minor' },
      { label: 'Ausbreitung', value: PROPAGATION[itu.propagation].name, kind: 'minor' },
      { label: 'Dienste', value: services.map((service) => service.name).join(', ') || '–', kind: 'minor' }
    ];
  });
</script>

<dl class="readout">
  {#each entries as { label, value, kind }, i (label)}
    <div class={kind} class:marker={i === 0}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  {/each}
</dl>

<style>
  .readout {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1.5rem;
    margin: 0;
  }

  .readout > div {
    white-space: nowrap;
  }

  /* Nur die Liste der Dienste wird lang; sie kürzt, statt die Zeile umzubrechen. */
  .readout > div:last-child {
    flex: 1 1 8rem;
    min-width: 0;
  }

  .readout > div:last-child dd {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  dt {
    font-size: var(--font-size-xs);
    line-height: 1.4;
    color: var(--color-ink-subtle);
  }

  dd {
    margin: 0;
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    line-height: 1.6;
    font-variant-numeric: tabular-nums;
  }

  .hero dd {
    font-size: 1.75rem;
    font-weight: var(--font-weight-heading);
    line-height: 1.15;
    letter-spacing: -0.01em;
  }

  .marker dd {
    color: var(--color-marker);
  }

  @media (max-width: 43.74rem) {
    .readout {
      display: grid;
      grid-template-columns: 1fr 1fr;
    }

    .readout > .minor {
      display: none;
    }

    .hero dd {
      font-size: 1.5rem;
    }
  }
</style>
