<script lang="ts">
  /**
   * Bandtabelle des Mobilfunks mit Filtern. Der Balken zeigt Uplink und Downlink
   * innerhalb des Bandes: getrennt bei FDD, im Wechsel bei TDD.
   */
  import Panel from './Panel.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import { REST, SERIES, shortFrequency } from '$lib/components/plot';
  import { MOBILE_BANDS, type MobileBand } from '$lib/data/mobileNetworks';
  import { formatFrequencyRange } from '$lib/data/bands';
  import { bandSpan, bandwidthHz, barGeometry, filterBands, technologyOptions } from './mobileBands.svelte';

  let technology = $state('alle');
  let duplex = $state('alle');

  const technologyChoices = [
    { value: 'alle', label: 'Alle Technologien' },
    ...technologyOptions().map((tech) => ({ value: tech, label: tech }))
  ];

  const duplexChoices = [
    { value: 'alle', label: 'FDD und TDD' },
    { value: 'FDD', label: 'Nur FDD (gepaart)' },
    { value: 'TDD', label: 'Nur TDD (ungepaart)' }
  ];

  const bands = $derived(filterBands({ technology, duplex }));

  /** Balkenstücke eines Bandes; bei TDD teilen sich beide Richtungen eines. */
  function directions(band: MobileBand) {
    const { downlinkMinHz: from, downlinkMaxHz: to } = band;
    const whole = { leftPercent: 0, widthPercent: 100 };
    if (band.uplinkMaxHz === 0) return [{ name: 'Down', color: SERIES[1], ...whole }];
    if (band.duplex === 'TDD') return [{ name: 'Up und Down im Wechsel', color: REST, ...whole }];
    const span = bandSpan(band);
    return [
      { name: 'Up', color: SERIES[0], ...barGeometry(band.uplinkMinHz, band.uplinkMaxHz, span) },
      { name: 'Down', color: SERIES[1], ...barGeometry(from, to, span) }
    ];
  }
</script>

<Panel title="Bänder in Deutschland und der EU" subtitle="3GPP-Bandnummern mit Uplink und Downlink">
  {#snippet actions()}
    <span role="status">{bands.length} von {MOBILE_BANDS.length} Bändern</span>
  {/snippet}

  <div class="filters">
    <Select label="Technologie" bind:value={technology} options={technologyChoices} />
    <Select label="Duplexverfahren" bind:value={duplex} options={duplexChoices} />
  </div>

  <div class="table-scroll">
    <table class="data-table">
      <caption>
        Uplink: Das Endgerät sendet. Downlink: Die Basisstation sendet. Jeder Balken zeigt das ganze Band im eigenen
        Maßstab, die Lücke ist der Duplexabstand.
      </caption>
      <thead>
        <tr>
          <th scope="col">Band</th>
          <th scope="col">Bezeichnung</th>
          <th scope="col">Uplink</th>
          <th scope="col">Downlink</th>
          <th scope="col">Duplex</th>
          <th scope="col">Breite je Richtung</th>
          <th scope="col">Lage im Band</th>
        </tr>
      </thead>
      <tbody>
        {#each bands as band (band.id)}
          {@const parts = directions(band)}
          <tr>
            <th scope="row">{band.band}</th>
            <td>
              {band.nameDE}
              <span class="tech">{band.technologiesDE.join(' · ')}</span>
            </td>
            <td data-label="Uplink"
              >{band.uplinkMaxHz > 0 ? formatFrequencyRange(band.uplinkMinHz, band.uplinkMaxHz) : 'keiner'}</td
            >
            <td data-label="Downlink">{formatFrequencyRange(band.downlinkMinHz, band.downlinkMaxHz)}</td>
            <td data-label="Duplex">{band.duplex}</td>
            <td data-label="Breite je Richtung">{shortFrequency(bandwidthHz(band))}</td>
            <td class="cell-bar">
              <span class="mini" aria-hidden="true">
                {#each parts as part (part.name)}
                  <span
                    class="part"
                    style="left: {part.leftPercent}%; width: {part.widthPercent}%; --part: {part.color}"
                  >
                    {part.name}
                  </span>
                {/each}
              </span>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  {#if bands.length === 0}
    <p class="empty">Keine Bänder passen zu dieser Kombination aus Technologie und Duplexverfahren.</p>
  {/if}
</Panel>

<style>
  .filters {
    display: grid;
    gap: 0.5rem 0.75rem;
    margin-bottom: 0.25rem;
  }

  caption {
    text-align: left;
    padding-bottom: 0.5rem;
    font-size: var(--font-size-xs);
    color: var(--color-ink-subtle);
  }

  .tech {
    display: block;
    font-size: var(--font-size-xs);
    color: var(--color-ink-subtle);
  }

  .cell-bar {
    width: 32%;
    min-width: 14rem;
  }

  .mini {
    position: relative;
    display: block;
    height: 1.25rem;
    border-bottom: 1px solid var(--color-line-strong);
  }

  .part {
    position: absolute;
    inset-block: 0;
    border: 1px solid var(--part);
    border-bottom: 0;
    background-color: color-mix(in srgb, var(--part) 22%, transparent);
    font-size: var(--font-size-xs);
    line-height: 1.125rem;
    text-align: center;
    color: var(--color-ink);
  }

  .empty {
    margin: 0.5rem 0 0;
    font-size: var(--font-size-sm);
    color: var(--color-ink-subtle);
  }

  /* Schmal: je Band ein Block, Balken über die ganze Breite */
  @media (max-width: 1023px) {
    thead {
      display: none;
    }

    table,
    caption,
    tbody {
      display: block;
    }

    tbody tr {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr));
      gap: 0.25rem 0.75rem;
      padding-block: 0.5rem;
      border-bottom: 1px solid var(--color-line-subtle);
    }

    tbody :is(th, td) {
      padding: 0;
      border: 0;
      white-space: normal;
    }

    [data-label]::before {
      content: attr(data-label);
      display: block;
      font-size: var(--font-size-xs);
      color: var(--color-ink-subtle);
    }

    .cell-bar {
      grid-column: 1 / -1;
      width: auto;
    }
  }

  @media (min-width: 48rem) {
    .filters {
      grid-template-columns: 1fr 1fr;
    }
  }
</style>
