<script lang="ts">
  /**
   * Skin-Tiefe über der Frequenz, beide Achsen logarithmisch: Alle Stoffe laufen
   * als parallele Geraden. Gestrichelt, wo die Näherung für gute Leiter endet.
   */
  import { scaleLog } from 'd3-scale';
  import {
    Axis,
    Cursor,
    FrequencyAxis,
    INITIAL_WIDTH,
    MARKER,
    Marks,
    Plot,
    REST,
    SERIES,
    Series,
    measureText,
    plotFrame,
    shortFrequency,
    shortLength
  } from '$lib/components/plot';
  import {
    CHART_MEDIA,
    SKIN_FREQUENCY_MAX_HZ,
    SKIN_FREQUENCY_MIN_HZ,
    generateDepthCurve,
    goodConductorLimitHz,
    mediumForConductivity
  } from '$lib/components/calculators/skinDepth.svelte';
  import { calculateSkinDepth } from '$lib/utils/calculations';
  import { clamp } from '$lib/utils/handlers';
  import ChartFrame from './ChartFrame.svelte';

  interface Props {
    frequencyHz: number;
    conductivity: number;
    relativePermittivity: number;
    onfrequencychange: (hz: number) => void;
  }

  let { frequencyHz, conductivity, relativePermittivity, onfrequencychange }: Props = $props();

  /** VLF nach ITU-R V.431: 3 bis 30 kHz */
  const VLF_HZ = [3e3, 30e3] as const;
  const FREQUENCIES = [SKIN_FREQUENCY_MIN_HZ, SKIN_FREQUENCY_MAX_HZ] as const;
  const TABLE_HZ = [10, 1e3, 1e5, 1e7, 1e9];

  let width = $state(INITIAL_WIDTH);

  const current = $derived({
    id: 'aktuell',
    label: mediumForConductivity(conductivity)?.label ?? 'Eigener Wert',
    conductivity,
    relativePermittivity,
    color: SERIES[0]
  });
  const media = $derived([
    ...CHART_MEDIA.filter((medium) => medium.conductivity !== conductivity).map((medium) => ({
      ...medium,
      color: REST
    })),
    current
  ]);

  /** Volle Dekaden um alle Geraden */
  const depths = $derived.by((): [number, number] => {
    const all = media.flatMap((medium) => FREQUENCIES.map((hz) => calculateSkinDepth(hz, medium.conductivity)));
    return [10 ** Math.floor(Math.log10(Math.min(...all))), 10 ** Math.ceil(Math.log10(Math.max(...all)))];
  });
  /** Der linke Rand richtet sich nach dem breitesten Achsenwert. */
  const axisWidth = $derived(
    Math.max(
      ...scaleLog(depths, [0, 1])
        .ticks()
        .map((meters) => measureText(shortLength(meters), 12, 600))
    )
  );
  const frame = $derived(plotFrame(width, { left: Math.ceil(axisWidth) + 16, right: 108, top: 44, bottom: 52 }));
  const x = $derived(scaleLog([...FREQUENCIES], [frame.left, frame.right]));
  const y = $derived(scaleLog(depths, [frame.bottom, frame.top]));

  /** Je Stoff eine Gerade bis zur Gültigkeitsgrenze und gestrichelt der Rest */
  const lines = $derived(
    media.flatMap((medium) => {
      const limit = clamp(goodConductorLimitHz(medium.conductivity, medium.relativePermittivity), ...FREQUENCIES);
      const edge = { x: limit, y: calculateSkinDepth(limit, medium.conductivity) };
      const points = generateDepthCurve(medium.conductivity).map((p) => ({ x: p.frequency, y: p.depth }));
      const beyond = limit < SKIN_FREQUENCY_MAX_HZ;
      return [
        {
          id: medium.id,
          color: medium.color,
          label: beyond ? undefined : medium.label,
          points: [...points.filter((p) => p.x < limit), edge]
        },
        ...(beyond
          ? [
              {
                id: `${medium.id}-naeherung`,
                color: medium.color,
                label: medium.label,
                dashed: true,
                points: [edge, ...points.filter((p) => p.x > limit)]
              }
            ]
          : [])
      ];
    })
  );
  const depthM = $derived(calculateSkinDepth(frequencyHz, conductivity));
  /** Rechts der Fläche stehen die Namen der Stoffe; dort hat der Ablesewert nichts zu suchen. */
  const lineNames = $derived({ x0: frame.right, x1: frame.width, y0: 0, y1: frame.height });
  const vlf = $derived({ x: x(VLF_HZ[0]), width: x(VLF_HZ[1]) - x(VLF_HZ[0]) });
</script>

<ChartFrame
  interactive
  description="Skin-Tiefe über der Frequenz, beide Achsen logarithmisch. {current.label}: {shortLength(
    depthM
  )} bei {shortFrequency(frequencyHz)}. Hundertfache Frequenz verringert die Tiefe auf ein Zehntel."
  footnote="Gestrichelt: Die Näherung für gute Leiter gilt nicht mehr, das Feld reicht tiefer als gezeichnet. Hundertfache Frequenz heißt ein Zehntel der Tiefe."
>
  <Plot {frame} bind:width>
    <rect x={vlf.x} y={frame.top} width={vlf.width} height={frame.bottom - frame.top} class="vlf" />
    <text x={vlf.x + vlf.width / 2} y={frame.top - 8} text-anchor="middle">{frame.compact ? 'VLF' : 'U-Boot-Funk'}</text
    >
    <FrequencyAxis scale={x} />
    <Axis scale={y} side="left" format={shortLength} title="Tiefe" />
    <Series {x} {y} {lines} />
    <Cursor scale={x} value={frequencyHz} label="Frequenz" format={shortFrequency} onchange={onfrequencychange} />
    <Marks
      obstacles={[lineNames]}
      items={[{ id: 'punkt', x: x(frequencyHz), y: y(depthM), text: shortLength(depthM), color: MARKER, r: 5 }]}
    />
  </Plot>

  {#snippet dataTable()}
    <table>
      <caption>Skin-Tiefe nach Stoff und Frequenz</caption>
      <thead>
        <tr>
          <th scope="col">Stoff</th>
          {#each TABLE_HZ as hz (hz)}<th scope="col">{shortFrequency(hz)}</th>{/each}
        </tr>
      </thead>
      <tbody>
        {#each media as medium (medium.id)}
          <tr>
            <th scope="row">{medium.label}</th>
            {#each TABLE_HZ as hz (hz)}<td>{shortLength(calculateSkinDepth(hz, medium.conductivity))}</td>{/each}
          </tr>
        {/each}
      </tbody>
    </table>
  {/snippet}
</ChartFrame>

<style>
  .vlf {
    fill: var(--color-brand);
    fill-opacity: 0.12;
  }

  text {
    fill: var(--color-ink);
  }
</style>
