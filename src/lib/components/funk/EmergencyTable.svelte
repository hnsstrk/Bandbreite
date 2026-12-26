<script lang="ts">
  /**
   * Filterbare Tabelle der Not-, Anruf- und Sicherheitsfrequenzen.
   *
   * Suchfeld, Bereichs- und Zweckfilter; die Zeilen sind nach Frequenz
   * sortiert. Ausdrücklich eine Lernhilfe, kein Betriebsdokument.
   */
  import Panel from './Panel.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import { EMERGENCY_FREQUENCIES } from '$lib/data/emergencyFrequencies';
  import type { EmergencyDomain, EmergencyPurpose } from '$lib/data/emergencyFrequencies';
  import {
    DOMAIN_LABELS,
    PURPOSE_LABELS,
    domainCounts,
    filterEmergency,
    frequencyLabel
  } from './emergencyFilter.svelte';

  let query = $state('');
  let domain = $state('alle');
  let purpose = $state('alle');

  const uid = $props.id();
  const searchId = `${uid}-suche`;

  const domainOptions = [
    { value: 'alle', label: 'Alle Bereiche' },
    ...domainCounts().map((entry) => ({
      value: entry.id,
      label: `${entry.label} (${entry.count})`
    }))
  ];

  const purposeOptions = [
    { value: 'alle', label: 'Alle Zwecke' },
    ...(Object.keys(PURPOSE_LABELS) as EmergencyPurpose[]).map((id) => ({
      value: id,
      label: PURPOSE_LABELS[id]
    }))
  ];

  const rows = $derived(
    filterEmergency({
      domain: domain as EmergencyDomain | 'alle',
      purpose: purpose as EmergencyPurpose | 'alle',
      query
    })
  );

  function reset() {
    query = '';
    domain = 'alle';
    purpose = 'alle';
  }
</script>

<Panel title="Not-, Anruf- und Sicherheitsfrequenzen" subtitle="Suchen und nach Bereich oder Zweck filtern">
  {#snippet actions()}
    <span role="status">{rows.length} von {EMERGENCY_FREQUENCIES.length} Einträgen</span>
  {/snippet}

  <div class="filters">
    <div class="field">
      <label for={searchId}>Suche</label>
      <input id={searchId} type="search" bind:value={query} placeholder="z. B. Kanal 16, DSC, 406" autocomplete="off" />
    </div>
    <Select label="Bereich" bind:value={domain} options={domainOptions} />
    <Select label="Zweck" bind:value={purpose} options={purposeOptions} />
    <div class="field field--action">
      <Button icon="reset" onclick={reset}>Filter zurücksetzen</Button>
    </div>
  </div>

  <div class="table-scroll">
    <table class="data-table">
      <caption class="sr-only">Frequenzen für Not-, Anruf- und Sicherheitsverkehr, sortiert nach Frequenz</caption>
      <thead>
        <tr>
          <th scope="col">Frequenz</th>
          <th scope="col">Bezeichnung</th>
          <th scope="col">Bereich</th>
          <th scope="col">Zweck</th>
          <th scope="col">Betriebsart</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as entry (entry.id)}
          <tr>
            <th scope="row" class="freq">{frequencyLabel(entry)}</th>
            <td class="name">
              {entry.nameDE}
              <span class="desc">{entry.descriptionDE}</span>
            </td>
            <td>{DOMAIN_LABELS[entry.domain]}</td>
            <td>
              {PURPOSE_LABELS[entry.purpose]}
            </td>
            <td>{entry.modulationDE}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  {#if rows.length === 0}
    <p class="empty">Kein Eintrag passt zu dieser Auswahl. Suchbegriff oder Filter ändern.</p>
  {/if}
</Panel>

<style>
  .filters {
    display: grid;
    gap: 0.5rem 0.75rem;
    margin-bottom: 0.25rem;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }

  .field--action {
    justify-content: flex-end;
  }

  label {
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    color: var(--color-ink);
  }

  input {
    min-height: 2.25rem;
    padding: 0.25rem 0.5rem;
    font-size: var(--font-size-sm);
    color: var(--color-ink);
    background-color: var(--color-input);
    border: 1px solid var(--color-line-strong);
    border-radius: var(--radius-control);
  }

  .freq {
    color: var(--color-ink);
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
    min-width: 9rem;
    max-width: 13rem;
  }

  .name {
    width: 50%;
    color: var(--color-ink);
  }

  .desc {
    display: block;
    font-size: var(--font-size-xs);
    color: var(--color-ink-subtle);
    max-width: 60rem;
  }

  .empty {
    margin: 0.5rem 0 0;
    font-size: var(--font-size-sm);
    color: var(--color-ink-subtle);
  }

  /* Schmal: Frequenz und Name übereinander, darunter die Angaben */
  @media (max-width: 767px) {
    thead {
      display: none;
    }

    table,
    tbody,
    tr,
    th,
    td {
      display: block;
    }

    tr {
      padding-block: 0.5rem;
      border-bottom: 1px solid var(--color-line-subtle);
    }

    th,
    td,
    .name {
      width: auto;
      max-width: none;
      padding: 0;
      border: 0;
    }

    /* Bereich und Zweck stehen nebeneinander */
    td:nth-child(3),
    td:nth-child(4) {
      display: inline-block;
      margin-right: 0.75rem;
    }
  }

  @media (min-width: 48rem) {
    .filters {
      grid-template-columns: 2fr 1fr 1fr auto;
      align-items: end;
    }
  }
</style>
