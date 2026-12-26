<script lang="ts">
  /**
   * Zeitstrahl vom analogen BOS-Funk zum Digitalfunk: je eine Spur für
   * Analogfunk, Digitalfunk und Notruf. Die Balken zeigen, dass beide Netze
   * jahrelang nebeneinander liefen. Daten in `BosTimelineModel.ts`.
   */
  import TimelineLanes, { type TimelineLane } from '$lib/components/charts/TimelineLanes.svelte';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { SERIES } from '$lib/components/plot';
  import { BOS_LANES, BOS_MILESTONES, BOS_YEARS, type BosLaneId } from './BosTimelineModel';

  const COLORS: Record<BosLaneId, string> = { analog: 'var(--color-rest)', digital: SERIES[0], notruf: SERIES[1] };
  const TICKS = [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020];

  let selected = $state('2016');
  const active = $derived(BOS_MILESTONES.find((entry) => entry.labelDE === selected) ?? BOS_MILESTONES[0]);

  const lanes: TimelineLane[] = BOS_LANES.map(({ id, name, phases }) => ({
    id,
    name,
    color: COLORS[id],
    phases: phases.length > 0 ? phases : undefined,
    events: BOS_MILESTONES.filter((entry) => entry.lane === id).map((entry) => ({
      id: entry.labelDE,
      name: `${entry.labelDE} ${entry.shortDE}`,
      from: entry.year
    }))
  }));
</script>

<WidgetFrame
  title="Vom analogen Funk zum Digitalfunk"
  description="Zeitstrahl von 1950 bis heute mit drei Spuren. Der Analogfunk trägt Sprache und Alarmierung bis 2016, danach vielerorts noch die Alarmierung. Der Digitalfunk wird ab 2007 aufgebaut und ist seit 2016 bundesweit in Betrieb. Der Notruf 112 erhält 2018 eCall und 2019 die automatische Standortmeldung."
  stacked
  interactive
  footnote="Jahreszahlen nach Angaben der BDBOS sowie den Verordnungen zu eCall und zur Notrufortung. Die Jahrzehnt-Angaben fassen eine schrittweise Entwicklung zusammen. Annahme: Der analoge Sprechfunk endet im Bild 2016; die Länder stellten zu verschiedenen Zeiten um."
>
  <TimelineLanes {lanes} domain={BOS_YEARS} ticks={TICKS} {selected} onselect={(id) => (selected = id)} />

  {#snippet controls()}
    <div class="detail" aria-live="polite">
      <h4>{active.labelDE}: {active.titleDE}</h4>
      <p>{active.textDE}</p>
    </div>
  {/snippet}

  {#snippet dataTable()}
    <table>
      <caption>Meilensteine des BOS-Funks in Deutschland</caption>
      <thead>
        <tr>
          <th scope="col">Zeitpunkt</th>
          <th scope="col">Spur</th>
          <th scope="col">Ereignis</th>
          <th scope="col">Bedeutung</th>
        </tr>
      </thead>
      <tbody>
        {#each BOS_MILESTONES as milestone (milestone.labelDE)}
          <tr>
            <th scope="row">{milestone.labelDE}</th>
            <td>{BOS_LANES.find((lane) => lane.id === milestone.lane)?.name}</td>
            <td>{milestone.titleDE}</td>
            <td>{milestone.textDE}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/snippet}
</WidgetFrame>

<style>
  .detail h4 {
    margin: 0 0 0.25rem;
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
  }

  .detail p {
    max-width: 60rem;
    margin: 0;
    color: var(--color-ink-muted);
  }
</style>
