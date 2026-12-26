<script lang="ts">
  /**
   * Lupe auf den Sendeimpuls, dasselbe Weg-Zeit-Bild wie nebenan: Ein Echo aus
   * der Entfernung c·τ/2 kommt genau dann an, wenn der Impuls zu Ende gesendet ist.
   */
  import { scaleLinear } from 'd3-scale';
  import { Dimension, Plot, SERIES, plotFrame } from '$lib/components/plot';
  import { formatDistance, formatNumber } from '$lib/utils/formatting';
  import SceneLabel from './SceneLabel.svelte';
  import { linePath } from './shapes';

  interface Props {
    width: number;
    pulseWidthS: number;
    /** c·τ/2 in m */
    resolutionM: number;
  }

  let { width, pulseWidthS, resolutionM }: Props = $props();

  const frame = $derived(plotFrame(width, { height: 270, left: 0, right: 88, top: 50, bottom: 70 }));
  /** Zeit in Vielfachen von τ, Weg in Vielfachen von c·τ/2 */
  const x = $derived(scaleLinear([0, 2.1], [frame.left, frame.right]));
  const y = $derived(scaleLinear([0, 1], [frame.bottom, frame.top]));
  const at = (t: number, r: number) => [x(t), y(r)] as const;
</script>

<Plot {frame} aria-hidden="true">
  <SceneLabel x={0} y={13} tone="title">Lupe: ein Impuls</SceneLabel>
  <path d={linePath([at(0, 0), at(0.5, 1), at(1.5, 1), at(1, 0)], true)} fill={SERIES[0]} opacity="0.3" />
  <path d={linePath([at(0.5, 1), at(1.5, 1), at(2, 0), at(1, 0)], true)} fill={SERIES[1]} opacity="0.3" />
  <path d={linePath([at(0, 0), at(0.5, 1)])} stroke={SERIES[0]} stroke-width="2" />
  <path d={linePath([at(0.5, 1), at(1, 0)])} stroke={SERIES[1]} stroke-width="2" />
  <line x1={frame.left} y1={y(0)} x2={frame.right} y2={y(0)} class="axis" />
  <line x1={frame.left} y1={y(1)} x2={frame.right} y2={y(1)} class="axis" />
  <rect x={x(0)} y={y(0)} width={x(1) - x(0)} height="8" fill={SERIES[0]} />
  <rect x={x(1)} y={y(0)} width={x(1) - x(0)} height="8" fill={SERIES[1]} />
  <SceneLabel x={x(0.5)} y={y(0) + 24} anchor="middle">senden</SceneLabel>
  <SceneLabel x={x(1.5)} y={y(0) + 24} anchor="middle">Echo</SceneLabel>
  <Dimension from={x(0)} to={x(1)} at={y(0) + 48} label={`τ = ${formatNumber(pulseWidthS * 1e6, 1)} µs`} />
  <Dimension from={y(0)} to={y(1)} at={frame.right + 8} axis="y" label={formatDistance(resolutionM, 0)} />
  <SceneLabel x={frame.left} y={y(1) - 8}>nächstes messbares Ziel</SceneLabel>
</Plot>

<style>
  .axis {
    stroke: var(--color-line-strong);
  }
</style>
