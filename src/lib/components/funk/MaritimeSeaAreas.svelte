<script lang="ts">
  /**
   * Die vier GMDSS-Seegebiete. Links die Küste in der Draufsicht: A1 und A2 sind
   * die Reichweiten der Küstenfunkstellen, im gemeinsamen Maßstab. Rechts die
   * Erde von der Seite: Der Satellitendienst an Bord legt fest, wo A3 endet und
   * A4 beginnt. Die Daten stehen in `data/maritimeChannels.ts`.
   */
  import { scaleLinear } from 'd3-scale';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { Axis, Dimension, INITIAL_WIDTH, Plot, SERIES, plotFrame } from '$lib/components/plot';
  import Button from '$lib/components/ui/Button.svelte';
  import MaritimeSatelliteReach from './MaritimeSatelliteReach.svelte';
  import { GMDSS_SEA_AREAS } from '$lib/data/maritimeChannels';
  import { formatNumber } from '$lib/utils/formatting';

  type Service = 'geo' | 'global';
  const SERVICES: { id: Service; label: string }[] = [
    { id: 'geo', label: 'geostationär' },
    { id: 'global', label: 'Bahnen über die Pole' }
  ];

  const HEIGHT = 320;
  /** Ab dieser Bühnenbreite stehen Küste und Erde nebeneinander. */
  const SIDE_BY_SIDE = 760;
  /** Gezeigter Abstand von der Küste in Seemeilen */
  const SPAN_NM = 220;
  /** Abstand der gezeichneten Küstenfunkstellen in Seemeilen */
  const STATION_SPACING_NM = 32;

  const [a1, a2] = GMDSS_SEA_AREAS;
  const rangeA1 = a1.typicalRangeNm ?? 0;
  const rangeA2 = a2.typicalRangeNm ?? 0;
  const COLORS: Record<string, string> = { A1: SERIES[0], A2: SERIES[1], A3: 'var(--color-rest)', A4: SERIES[2] };

  const clipId = $props.id();

  let service = $state<Service>('geo');

  // Küste in der Draufsicht
  let coastWidth = $state(INITIAL_WIDTH);
  const coast = $derived(plotFrame(coastWidth, { height: HEIGHT, left: 44, right: 12, top: 8, bottom: 46 }));
  const x = $derived(scaleLinear([0, SPAN_NM], [coast.left, coast.right]));
  const pxPerNm = $derived(x(1) - x(0));
  const middle = $derived((coast.top + coast.bottom) / 2);
  const stations = $derived.by(() => {
    const step = STATION_SPACING_NM * pxPerNm;
    const count = Math.ceil((coast.bottom - coast.top) / 2 / step);
    return Array.from({ length: 2 * count + 1 }, (_, i) => middle + (i - count) * step);
  });
  const areaLabels = $derived([
    { id: 'A1', at: x(rangeA1 / 2) },
    { id: 'A2', at: x((rangeA1 + rangeA2) / 2) },
    { id: 'A3', at: x((rangeA2 + SPAN_NM) / 2) }
  ]);
</script>

<WidgetFrame
  title="Die vier GMDSS-Seegebiete"
  description="Links die Küste von oben: A1 reicht etwa {rangeA1} Seemeilen vor die Küstenfunkstellen, A2 etwa {rangeA2} Seemeilen, dahinter liegt A3. Rechts die Erde von der Seite: Mit einem geostationären Dienst beginnt an beiden Polen das Gebiet A4, mit Satelliten auf Bahnen über die Pole gibt es A4 nicht."
  interactive
  footnote="Die Reichweiten sind typische Werte, 1 Seemeile = 1,852 km. Die wirklichen Grenzen von A1 und A2 legt jeder Küstenstaat fest. A3 und A4 richten sich seit 2024 nach dem Satellitendienst an Bord (IMO MSC.496(105)). Annahme für die Grenze: Der Satellit steht mindestens 5° über dem Horizont."
>
  {#snippet children(stageWidth)}
    <div class="stage" class:stage--split={stageWidth >= SIDE_BY_SIDE}>
      <div>
        <h4>A1 und A2: Reichweite der Küstenfunkstellen</h4>
        <Plot frame={coast} bind:width={coastWidth} aria-hidden="true">
          <clipPath id={clipId}
            ><rect x={x(0)} y={coast.top} width={x(SPAN_NM) - x(0)} height={coast.bottom - coast.top} /></clipPath
          >
          <g clip-path="url(#{clipId})">
            <g opacity="0.16" fill={COLORS.A2}>
              {#each stations as y (y)}<circle cx={x(0)} cy={y} r={rangeA2 * pxPerNm} />{/each}
            </g>
            <g opacity="0.3" fill={COLORS.A1}>
              {#each stations as y (y)}<circle cx={x(0)} cy={y} r={rangeA1 * pxPerNm} />{/each}
            </g>
          </g>
          <rect x="0" y={coast.top} width={x(0)} height={coast.bottom - coast.top} class="land" />
          <line x1={x(0)} x2={x(0)} y1={coast.top} y2={coast.bottom} class="shore" />
          <text x="6" y={coast.top + 18}>Land</text>
          {#each stations as y (y)}
            {#if y > coast.top + 4 && y < coast.bottom - 4}<circle cx={x(0)} cy={y} r="4" class="station" />{/if}
          {/each}
          {#each areaLabels as { id, at } (id)}
            <text x={at} y={middle - 28} text-anchor="middle" class="area">{id}</text>
          {/each}
          <Dimension from={x(0)} to={x(rangeA1)} at={middle + 16} label="{rangeA1} sm" />
          <Dimension from={x(0)} to={x(rangeA2)} at={middle + 56} label="{rangeA2} sm" />
          <Axis
            scale={x}
            side="bottom"
            grid={false}
            values={[0, 50, 100, 150, 200]}
            format={(nm) => formatNumber(nm, 0)}
            title="Abstand von der Küste in Seemeilen (sm)"
          />
        </Plot>
      </div>
      <div>
        <h4>A3 und A4: Reichweite des Satelliten</h4>
        <MaritimeSatelliteReach polar={service === 'global'} />
      </div>
    </div>
    <ul class="areas">
      {#each GMDSS_SEA_AREAS as area (area.id)}
        {@const absent = area.id === 'A4' && service === 'global'}
        <li style:--swatch={COLORS[area.id]}>
          <strong>{area.id}</strong>
          <span>{absent ? 'entfällt für dieses Schiff' : area.systemDE}</span>
        </li>
      {/each}
    </ul>
  {/snippet}

  {#snippet controls()}
    <div class="services" role="group" aria-label="Satellitendienst an Bord">
      <span>Satellitendienst an Bord</span>
      <div>
        {#each SERVICES as { id, label } (id)}
          <Button size="sm" pressed={service === id} onclick={() => (service = id)}>{label}</Button>
        {/each}
      </div>
    </div>
  {/snippet}

  {#snippet dataTable()}
    <table>
      <caption>Seegebiete des GMDSS mit tragendem Funksystem</caption>
      <thead>
        <tr>
          <th scope="col">Seegebiet</th>
          <th scope="col">Ausdehnung</th>
          <th scope="col">Tragendes System</th>
          <th scope="col">Zusätzliche Ausrüstung</th>
        </tr>
      </thead>
      <tbody>
        {#each GMDSS_SEA_AREAS as area (area.id)}
          <tr>
            <th scope="row">{area.nameDE}</th>
            <td>{area.extentDE}</td>
            <td>{area.systemDE}</td>
            <td>{area.equipmentDE.join('; ')}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/snippet}
</WidgetFrame>

<style>
  .stage {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem 1.5rem;
  }

  .stage--split {
    grid-template-columns: minmax(0, 1fr) 340px;
  }

  h4 {
    margin: 0 0 0.375rem;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
  }

  .land {
    fill: var(--color-band);
  }

  .shore {
    stroke: var(--color-ink);
  }

  .station {
    fill: var(--color-ink);
    stroke: var(--color-surface);
  }

  .area {
    font-size: 16px;
    font-weight: 600;
    fill: var(--color-ink);
  }

  .areas {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(13rem, 100%), 1fr));
    gap: 0.5rem 1.5rem;
    margin: 0.75rem 0 0;
    padding: 0;
    list-style: none;
    font-size: var(--font-size-sm);
    line-height: 1.125rem;
    color: var(--color-ink-muted);
  }

  .areas li {
    display: flex;
    gap: 0.5rem;
    padding-left: 0.5rem;
    border-left: 4px solid var(--swatch);
  }

  .areas strong {
    color: var(--color-ink);
  }

  .services {
    display: grid;
    gap: 0.375rem;
    font-size: var(--font-size-sm);
    color: var(--color-ink-muted);
  }

  .services div {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
  }
</style>
