<script lang="ts">
  /** Einzelheiten eines Senders: Kennwerte, Beschreibung und Quelle der Angaben. */
  import type { Transmitter } from '$lib/data/transmitters';
  import { formatFrequency, formatNumber, formatPowerWatts } from '$lib/utils/formatting';
  import Button from './Button.svelte';
  import { POWER_TYPE_LABELS, SUBTYPE_LABELS, formatVerified } from './transmitterDatabaseLogic.svelte';

  interface Props {
    transmitter: Transmitter;
  }

  let { transmitter }: Props = $props();

  const verified = $derived(formatVerified(transmitter.lastVerified));
</script>

<div class="tx">
  <p>{transmitter.descriptionDE}</p>
  {#if transmitter.notes}<p>{transmitter.notes}</p>{/if}

  <dl class="details">
    <div class="details__item">
      <dt>Frequenz</dt>
      <dd>
        {formatFrequency(transmitter.frequencyHz)}
        {#if transmitter.frequencyHzSecondary}
          <span class="details__secondary">
            sekundär {formatFrequency(transmitter.frequencyHzSecondary)}
          </span>
        {/if}
      </dd>
    </div>

    <div class="details__item">
      <dt>Standort</dt>
      <dd>
        {transmitter.location.name}, {transmitter.location.country}
        {#if transmitter.location.latitude !== undefined && transmitter.location.longitude !== undefined}
          <span class="details__secondary">
            {formatNumber(transmitter.location.latitude, 4)}° N,
            {formatNumber(transmitter.location.longitude, 4)}° E
          </span>
        {/if}
      </dd>
    </div>

    {#if transmitter.powerWatts}
      <div class="details__item">
        <dt>Sendeleistung</dt>
        <dd>
          {formatPowerWatts(transmitter.powerWatts)}
          {#if transmitter.powerType}
            <span class="details__secondary">{POWER_TYPE_LABELS[transmitter.powerType]}</span>
          {/if}
        </dd>
      </div>
    {/if}

    {#if transmitter.subtype}
      <div class="details__item">
        <dt>Einordnung</dt>
        <dd>{SUBTYPE_LABELS[transmitter.subtype]}</dd>
      </div>
    {/if}

    {#if transmitter.coverage}
      <div class="details__item">
        <dt>Reichweite</dt>
        <dd>{transmitter.coverage}</dd>
      </div>
    {/if}

    {#if transmitter.operator}
      <div class="details__item">
        <dt>Betreiber</dt>
        <dd>{transmitter.operator}</dd>
      </div>
    {/if}

    {#if verified}
      <div class="details__item">
        <dt>Zuletzt geprüft</dt>
        <dd>{verified}</dd>
      </div>
    {/if}
  </dl>

  <p class="source">
    {#if transmitter.pruefung}<strong>Wert wird geprüft:</strong> {transmitter.pruefung}{/if}
    {#if transmitter.quelle}Quelle: {transmitter.quelle}{/if}
  </p>

  <Button href="/spektrum/?f={Math.round(transmitter.frequencyHz)}" iconEnd="arrow-right" size="sm">
    Im Spektrum öffnen
  </Button>
</div>

<style>
  .details {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr));
    gap: 0.75rem;
    margin: 0.75rem 0;
  }

  .details__item dt {
    font-size: var(--font-size-xs);
    color: var(--color-ink-subtle);
    margin-bottom: 0.125rem;
  }

  .details__item dd {
    margin: 0;
    color: var(--color-ink);
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }

  .details__secondary {
    font-size: var(--font-size-xs);
    color: var(--color-ink-subtle);
  }

  .tx {
    padding-block: 0.25rem 0.75rem;
  }

  .tx p {
    max-width: 60rem;
    margin: 0 0 0.5rem;
    color: var(--color-ink-muted);
  }

  .tx .source {
    margin-block: 0 0.75rem;
    font-size: var(--font-size-xs);
    color: var(--color-ink-subtle);
  }

  .source strong {
    color: var(--color-ink);
  }
</style>
