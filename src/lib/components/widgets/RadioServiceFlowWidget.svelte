<script lang="ts">
  /**
   * Von der Zuweisung zur Zuteilung: Tabelle der fünf Ebenen zwischen VO Funk
   * und Betriebserlaubnis mit dem Ergebnis im gewählten Beispiel. Die gewählte
   * Ebene ist darunter erklärt. Daten in RadioServiceFlowModel.ts.
   */
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import Callout from '$lib/components/ui/Callout.svelte';
  import { shortFrequency, shortFrequencyRange } from '$lib/components/plot';
  import {
    exampleBandwidthHz,
    findExample,
    findStage,
    FLOW_EXAMPLES,
    FLOW_STAGES,
    GRANT_LABEL
  } from './RadioServiceFlowModel';

  let stageId = $state<string>(FLOW_STAGES[0].id);
  let exampleId = $state<string>(FLOW_EXAMPLES[0].id);

  const stage = $derived(findStage(stageId));
  const example = $derived(findExample(exampleId));
  const options = FLOW_EXAMPLES.map((entry) => ({ value: entry.id, label: entry.label }));
</script>

<WidgetFrame
  title="Von der Zuweisung zur Zuteilung"
  description="Tabelle mit fünf Ebenen: Zuweisung an einen Funkdienst durch die VO Funk, europäische Harmonisierung, Frequenzverordnung, nationaler Frequenzplan und Frequenzzuteilung. Je Ebene stehen dort, wer handelt, die Rechtsgrundlage und das Ergebnis im gewählten Beispiel."
  footnote="Quellen: VO Funk Art. 1 und Art. 5; § 89 TKG und Frequenzverordnung; § 90 TKG (Frequenzplan) und § 91 TKG (Allgemein- und Einzelzuteilung); für den Amateurfunk AFuG und AFuV Anlage 1. Diese Darstellung ist Lehrmaterial und keine amtliche Auskunft."
  stacked
  interactive
>
  <table>
    <thead>
      <tr>
        <th scope="col">Ebene</th>
        <th scope="col">Wer entscheidet</th>
        <th scope="col">Rechtsgrundlage</th>
        <th scope="col">Ergebnis: {example.label}</th>
      </tr>
    </thead>
    <tbody>
      {#each FLOW_STAGES as entry, index (entry.id)}
        <tr class:active={entry.id === stageId}>
          <th scope="row">
            <button type="button" aria-pressed={entry.id === stageId} onclick={() => (stageId = entry.id)}>
              {index + 1}. {entry.label}
            </button>
          </th>
          <td>{entry.actorDE}</td>
          <td>{entry.instrumentDE}</td>
          <td class="result">{example.steps[entry.id]}</td>
        </tr>
      {/each}
    </tbody>
  </table>
  <p class="explanation"><strong>{stage.label}:</strong> {stage.explanationDE}</p>

  {#snippet controls()}
    <Select label="Beispielspur" bind:value={exampleId} {options} />
    <Select
      label="Erklärte Stufe"
      bind:value={stageId}
      options={FLOW_STAGES.map((entry, index) => ({
        value: entry.id,
        label: `${index + 1} · ${entry.label} (${entry.instrumentDE})`
      }))}
      hint="Ein Klick auf die Ebene in der Tabelle wählt sie ebenfalls aus."
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Frequenzbereich"
      value={shortFrequencyRange(example.minHz, example.maxHz, 5)}
      hint="Breite {shortFrequency(exampleBandwidthHz(example))}"
      emphasis="hero"
      copyable={false}
    />
    <ResultCard
      label="Ende der Kette"
      value={GRANT_LABEL[example.grant]}
      hint={example.status === 'primaer' ? 'primäre Zuweisung' : 'sekundäre Zuweisung'}
      copyable={false}
    />
  {/snippet}

  {#snippet note()}
    <Callout tone="tip" title="Randnotiz zum Status" source={example.source}>
      Zugewiesener Funkdienst: {example.serviceDE}. {example.statusNoteDE} Primäre Dienste stehen in der Zuweisungstabelle
      in Großbuchstaben, sekundäre in Kleinbuchstaben — ein sekundärer Dienst darf nicht stören und kann keinen Schutz verlangen.
    </Callout>
  {/snippet}
</WidgetFrame>

<style>
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--font-size-sm);
    line-height: 1.25rem;
  }

  th,
  td {
    padding: 0.5rem 1rem 0.5rem 0.5rem;
    border-bottom: 1px solid var(--color-line);
    text-align: left;
    vertical-align: top;
    color: var(--color-ink-muted);
  }

  thead th {
    border-bottom-color: var(--color-line-head);
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
  }

  button {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    font-weight: var(--font-weight-semibold);
    text-align: left;
    white-space: nowrap;
    color: var(--color-brand);
    cursor: pointer;
  }

  button:hover {
    text-decoration: underline;
  }

  .active {
    background-color: var(--color-brand-soft);
  }

  .result,
  .explanation strong {
    color: var(--color-ink);
  }

  .explanation {
    min-height: 4rem;
    margin: 0.75rem 0 0;
    padding-inline: 0.5rem;
    font-size: var(--font-size-sm);
    line-height: 1.25rem;
    color: var(--color-ink-muted);
  }

  @media (max-width: 767px) {
    thead {
      display: none;
    }

    table,
    tbody,
    tr,
    tbody :is(th, td) {
      display: block;
    }

    tbody tr {
      padding: 0.5rem;
      border-bottom: 1px solid var(--color-line);
    }

    tbody :is(th, td) {
      padding: 0;
      border: 0;
    }

    .explanation {
      min-height: 12rem;
    }
  }
</style>
