<script lang="ts">
  /**
   * Die Generationen 1G bis 6G: Beginn weltweit und in Deutschland auf einer
   * Zeitachse, darunter die Einordnung der gewählten Generation und alle
   * Kennwerte. Daten in `data/mobileNetworks.ts`.
   */
  import TimelineLanes, { type TimelineLane } from '$lib/components/charts/TimelineLanes.svelte';
  import StackTable from './StackTable.svelte';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { SERIES, shortFrequency } from '$lib/components/plot';
  import { MOBILE_GENERATIONS } from '$lib/data/mobileNetworks';
  import { formatDataRate } from '$lib/utils/formatting';

  const YEARS: [number, number] = [1978, 2034];
  const TICKS = [1980, 1990, 2000, 2010, 2020, 2030];

  /** Kennung der Marke: Generation und Spur */
  let selected = $state('gen-5g:germany');
  const active = $derived(MOBILE_GENERATIONS.find((gen) => gen.id === selected.split(':')[0]) ?? MOBILE_GENERATIONS[0]);

  const lanes: TimelineLane[] = [
    { id: 'world', name: 'weltweit', color: SERIES[1], year: 'yearWorldwide' as const },
    { id: 'germany', name: 'Deutschland', color: SERIES[0], year: 'yearGermany' as const }
  ].map(({ id, name, color, year }) => ({
    id,
    name,
    color,
    events: MOBILE_GENERATIONS.map((gen) => ({
      id: `${gen.id}:${id}`,
      name: `${gen.generation} ${gen[year]}`,
      from: gen[year]
    }))
  }));
</script>

<WidgetFrame
  title="Generationen 1G bis 6G"
  description="Zeitachse mit zwei Spuren: erste kommerzielle Netze jeder Mobilfunkgeneration weltweit und in Deutschland. Etwa alle zehn Jahre beginnt eine neue Generation."
  stacked
  interactive
  footnote="Jahr der ersten kommerziellen Netze. 6G ist nicht standardisiert; Jahr und Werte geben die Ziele des ITU-Rahmens IMT-2030 wieder."
>
  <TimelineLanes {lanes} domain={YEARS} ticks={TICKS} {selected} onselect={(id) => (selected = id)} />

  {#snippet controls()}
    <div class="detail" aria-live="polite">
      <h4>{active.generation}: {active.nameDE}</h4>
      <p>{active.descriptionDE}</p>
    </div>
  {/snippet}
</WidgetFrame>

<StackTable>
  <table class="data-table">
    <caption>Kennwerte der Mobilfunkgenerationen (Größenordnungen der Technikstufe)</caption>
    <thead>
      <tr>
        <th scope="col">Generation</th>
        <th scope="col">Systeme</th>
        <th scope="col">Zugriff</th>
        <th scope="col">Kanalbandbreiten</th>
        <th scope="col">Datenrate zum Gerät, typisch</th>
        <th scope="col">in der Spitze</th>
        <th scope="col">Latenz</th>
      </tr>
    </thead>
    <tbody>
      {#each MOBILE_GENERATIONS as gen (gen.id)}
        <tr class:is-current={active.id === gen.id}>
          <th scope="row">{gen.generation}</th>
          <td data-label="Systeme" class="wide">{gen.nameDE}</td>
          <td data-label="Zugriff">{gen.access.join(', ')}</td>
          <td data-label="Kanalbandbreiten" class="wide"
            >{gen.channelBandwidthsHz.map((hz) => shortFrequency(hz)).join(', ')}</td
          >
          <td data-label="Datenrate, typisch"
            >{gen.typicalDownlinkBps > 0 ? formatDataRate(gen.typicalDownlinkBps, 1) : 'nur Sprache'}</td
          >
          <td data-label="Datenrate, Spitze">{formatDataRate(gen.peakDownlinkBps, 1)}</td>
          <td data-label="Latenz">{gen.latencyMs} ms</td>
        </tr>
      {/each}
    </tbody>
  </table>
</StackTable>

<style>
  .detail {
    max-width: 60rem;
  }

  h4 {
    margin: 0 0 0.25rem;
    font-size: var(--font-size-base);
    color: var(--color-ink);
  }

  p {
    margin: 0;
    color: var(--color-ink-muted);
  }

  table {
    margin-top: 1rem;
  }

  td:nth-last-child(-n + 3) {
    white-space: nowrap;
  }
</style>
