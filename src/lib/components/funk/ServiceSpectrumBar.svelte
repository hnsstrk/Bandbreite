<script lang="ts">
  /**
   * ITU-Funkdienste im Spektrum: eine Zeile je Dienst, ein Balken je Zuweisung.
   * Hohe Balken sind primär, flache sekundär zugewiesen. Blau ist jeder Dienst,
   * der die eingestellte Frequenz belegt. Die Auswahl einer Zeile öffnet die
   * Detailtafel darunter.
   */
  import { scaleLog } from 'd3-scale';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import {
    Cursor,
    FrequencyAxis,
    INITIAL_WIDTH,
    Plot,
    measureText,
    plotFrame,
    shortFrequency
  } from '$lib/components/plot';
  import NumberInput from '$lib/components/ui/NumberInput.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import { formatFrequencyRange } from '$lib/data/bands';
  import type { RadioServiceGroup } from '$lib/data/radioServices';
  import { FREQUENCY_UNITS } from '$lib/data/units';
  import { formatFrequency } from '$lib/utils/formatting';
  import ServiceDetailPanel from './ServiceDetailPanel.svelte';
  import {
    ALLOCATION_STATUS_LABELS,
    SERVICE_SCALE_MAX_HZ,
    SERVICE_SCALE_MIN_HZ,
    allocationsAtFrequency,
    buildServiceRows,
    filterServices,
    serviceGroups
  } from './serviceSpectrum.svelte';

  /** Unter dieser Breite steht der Name über dem Balken statt links daneben. */
  const NAMES_BESIDE = 1000;
  const MIN_BAR = 3;
  /** Name in enger Fassung, wo der volle nicht in die Zeile passt */
  const SHORT_NAMES: Record<string, string> = { 'bos-funk': 'Behörden und Sicherheit (BOS)' };
  /** Balkenhöhe in px je Status, Schlüssel aus `ALLOCATION_STATUS_LABELS` */
  const BAR_HEIGHT: Record<string, number> = { primär: 14, 'primär und sekundär': 9, sekundär: 4 };

  let groupValue = $state('alle');
  let markerHz = $state(145e6);
  let markerUnit = $state('MHz');
  let selectedId = $state<string | null>(null);

  const groupOptions = [
    { value: 'alle', label: 'Alle Kategorien' },
    ...serviceGroups().map((entry) => ({ value: entry.id, label: `${entry.label} (${entry.count})` }))
  ];

  const rows = $derived(
    buildServiceRows(filterServices(groupValue as RadioServiceGroup | 'alle')).map((row) => ({
      ...row,
      hits: allocationsAtFrequency(row.service, markerHz)
    }))
  );
  const hits = $derived(rows.filter((row) => row.hits.length > 0));
  const selected = $derived(rows.find((row) => row.service.id === selectedId) ?? null);

  let width = $state(INITIAL_WIDTH);
  const beside = $derived(width >= NAMES_BESIDE);
  const rowHeight = $derived(beside ? 24 : 40);
  const left = $derived(beside ? Math.max(...rows.map((row) => measureText(row.service.nameDE, 12, 600))) + 24 : 8);
  const frame = $derived(
    plotFrame(width, { height: rows.length * rowHeight + 46, left, right: 12, top: 4, bottom: 42 })
  );
  const x = $derived(scaleLog([SERVICE_SCALE_MIN_HZ, SERVICE_SCALE_MAX_HZ], [frame.left, frame.right]));

  function handleRowClick(id: string) {
    selectedId = selectedId === id ? null : id;
  }

  function handleRowKeydown(event: KeyboardEvent, id: string) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    handleRowClick(id);
  }
</script>

<WidgetFrame
  title="Funkdienste im Spektrum"
  description="Eine Zeile je Funkdienst über einer logarithmischen Frequenzachse von 9 kHz bis 100 GHz. Balken zeigen die Zuweisungen in ITU-Region 1; blau sind die Dienste, die die eingestellte Frequenz belegen."
  stacked
  interactive
  footnote="Hoher Balken: primär zugewiesen. Flacher Balken: sekundär. Mittlere Höhe: je nach Teilbereich beides. Ein Klick auf eine Zeile zeigt alle Zuweisungen und Beispiele."
>
  {#snippet results()}
    <p class="hits" role="status">
      <strong>{formatFrequency(markerHz)}:</strong>
      {hits.length > 0 ? hits.map((row) => row.service.nameDE).join(', ') : 'keinem dieser Dienste zugewiesen'}
    </p>
  {/snippet}

  {#snippet controls()}
    <NumberInput
      label="Frequenz"
      bind:value={markerHz}
      bind:unit={markerUnit}
      units={FREQUENCY_UNITS}
      min={SERVICE_SCALE_MIN_HZ}
      max={SERVICE_SCALE_MAX_HZ}
    />
    <Select label="Dienstkategorie" bind:value={groupValue} options={groupOptions} />
  {/snippet}

  <Plot {frame} bind:width>
    <FrequencyAxis scale={x} />
    <Cursor scale={x} bind:value={markerHz} label="Frequenz" format={shortFrequency} />
    {#each rows as { service, hits: covered }, index (service.id)}
      {@const top = frame.top + index * rowHeight}
      {@const middle = top + (beside ? rowHeight / 2 : rowHeight - 12)}
      <g
        role="button"
        tabindex="0"
        aria-label={service.nameDE}
        aria-pressed={selectedId === service.id}
        class="row"
        class:row--covered={covered.length > 0}
        class:row--selected={selectedId === service.id}
        onclick={() => handleRowClick(service.id)}
        onkeydown={(event) => handleRowKeydown(event, service.id)}
      >
        <!-- Im Diagrammteil bleibt die Fläche frei, damit der Zeiger dort ziehbar ist. -->
        <rect x="0" y={top} width={beside ? frame.left - 8 : width} height={beside ? rowHeight : 22} class="hit" />
        <line x1="0" x2={width} y1={top + rowHeight} y2={top + rowHeight} class="rule" />
        <text x="4" y={beside ? middle + 4 : top + 15}>
          {(frame.compact && SHORT_NAMES[service.id]) || service.nameDE}
        </text>
        {#each service.allocations as allocation (allocation.label + allocation.minHz)}
          {@const x0 = x(allocation.minHz)}
          {@const height = BAR_HEIGHT[ALLOCATION_STATUS_LABELS[allocation.status]]}
          <rect
            x={x0}
            y={middle - height / 2}
            width={Math.max(MIN_BAR, x(allocation.maxHz) - x0)}
            {height}
            class="bar"
            class:bar--hit={covered.includes(allocation)}
          />
        {/each}
      </g>
    {/each}
  </Plot>

  {#snippet dataTable()}
    <table>
      <caption>Zuweisungen je Funkdienst in ITU-Region 1</caption>
      <thead><tr><th scope="col">Dienst</th><th scope="col">Bereiche</th></tr></thead>
      <tbody>
        {#each rows as { service } (service.id)}
          <tr>
            <th scope="row">{service.nameDE}</th>
            <td>
              {service.allocations
                .map((a) => `${formatFrequencyRange(a.minHz, a.maxHz)} (${ALLOCATION_STATUS_LABELS[a.status]})`)
                .join('; ')}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/snippet}
</WidgetFrame>

{#if selected}<ServiceDetailPanel service={selected.service} groupLabel={selected.groupLabel} />{/if}

<style>
  .hits {
    margin: 0;
    color: var(--color-ink-muted);
  }

  .hits strong {
    color: var(--color-ink);
  }

  .row {
    cursor: pointer;
  }

  .hit {
    fill: transparent;
  }

  .row:hover .hit {
    fill: var(--color-elevated);
  }

  .row--selected .hit {
    fill: var(--color-brand-soft);
  }

  .rule {
    stroke: var(--color-line-subtle);
  }

  .row text {
    stroke: var(--color-surface);
    stroke-width: 3;
    paint-order: stroke;
  }

  .row--covered text {
    font-weight: 600;
    fill: var(--color-ink);
  }

  .bar {
    fill: var(--color-rest);
    pointer-events: none;
  }

  .bar--hit {
    fill: var(--color-brand);
  }
</style>
