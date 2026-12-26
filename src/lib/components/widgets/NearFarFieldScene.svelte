<script lang="ts">
  /**
   * Die Antenne links, davor das Abstandsband mit den Wellenfronten: pendelndes
   * Feld, gekrümmte, fast ebene Fronten. Darunter die drei Bedingungen für das
   * Fernfeld; es beginnt, wo der letzte Balken anfängt.
   */
  import { scaleLog } from 'd3-scale';
  import {
    Axis,
    Cursor,
    INITIAL_WIDTH,
    Plot,
    SERIES,
    measureText,
    plotFrame,
    shortLength,
    shortNumber
  } from '$lib/components/plot';
  import { clamp } from '$lib/utils/handlers';
  import Arrow from './Arrow.svelte';
  import SceneLabel from './SceneLabel.svelte';
  import { farFieldRequirements, type ZoneBoundaries } from './NearFarFieldModel';
  import { linePath } from './shapes';

  interface Props {
    apertureM: number;
    distanceM: number;
    bounds: ZoneBoundaries;
  }

  let { apertureM, distanceM = $bindable(), bounds }: Props = $props();

  /** Fester Bereich: umfasst jede Reglerstellung, damit nur die Grenzen wandern. */
  const FULL_RANGE = [3e-3, 1e5];
  /** Enge Fassung: vier Dekaden um die Grenzen */
  const COMPACT_DECADES = 4;
  const ZONE_HEIGHT = 144;
  const FRONT_HALF = 34;
  /** Pfeilhöhe der Fronten je Wellenlänge Wegunterschied, stark überhöht */
  const SAG_SCALE = 110;
  const MAX_SAG = 26;

  let width = $state(INITIAL_WIDTH);
  const compact = $derived(width < 700);
  const row = $derived(compact ? 44 : 32);
  const top = $derived(compact ? 58 : 0);
  const axisSpace = $derived(compact ? 54 : 34);
  const rowsTop = $derived(top + ZONE_HEIGHT);
  const frame = $derived(
    plotFrame(width, {
      height: rowsTop + 3 * row + 6 + axisSpace,
      left: compact ? 6 : 190,
      right: 14,
      top,
      bottom: axisSpace
    })
  );
  const domain = $derived.by(() => {
    if (!compact) return FULL_RANGE;
    const from = 10 ** Math.floor(Math.log10(bounds.reactiveEndM) - 0.4);
    return [from, from * 10 ** COMPACT_DECADES];
  });
  const x = $derived(scaleLog(domain, [frame.left, frame.right]));
  const at = (meters: number) => clamp(x(meters), frame.left, frame.right);

  const reactive = $derived(at(bounds.reactiveEndM));
  const far = $derived(at(bounds.farFieldStartM));
  const zones = $derived(
    [
      { id: 'reaktiv', names: ['Reaktives Nahfeld', 'reaktiv'], from: frame.left, to: reactive },
      { id: 'strahlend', names: ['Strahlendes Nahfeld', 'Übergang'], from: reactive, to: far },
      { id: 'fern', names: ['Fernfeld'], from: far, to: frame.right }
    ].map((zone) => ({
      ...zone,
      name: zone.names.find((name) => measureText(name, 13, 600) + 12 <= zone.to - zone.from)
    }))
  );
  const middle = $derived(top + 76);
  /** Wellenfronten: Die Pfeilhöhe folgt dem Wegunterschied D²/(8·d) in Wellenlängen. */
  const fronts = $derived.by(() => {
    const spacing = compact ? 20 : 28;
    const count = Math.max(0, Math.floor((frame.right - 10 - reactive - 22) / spacing));
    return Array.from({ length: count }, (_, i) => reactive + 22 + i * spacing)
      .filter((px) => Math.abs(px - far) > 5)
      .map((px) => {
        const bend = Math.min(MAX_SAG, (apertureM ** 2 / (8 * x.invert(px) * bounds.wavelengthM)) * SAG_SCALE);
        return `M${px - bend} ${middle - FRONT_HALF}Q${px + bend} ${middle} ${px - bend} ${middle + FRONT_HALF}`;
      });
  });
  const pendulum = $derived(Math.min(48, (reactive - frame.left) / 2 - 10));
  const requirements = $derived(farFieldRequirements(apertureM, bounds));
  const antenna = $derived(
    compact ? { x: 26, from: 8, to: 44 } : { x: frame.left - 34, from: middle - FRONT_HALF, to: middle + FRONT_HALF }
  );
  const hidden = $derived(distanceM < x.domain()[0] ? 'links' : distanceM > x.domain()[1] ? 'rechts' : null);
  /** Schrift links der Grenze, wenn rechts davon kein Platz ist */
  function boundText(px: number, text: string) {
    const beside = px + 6 + measureText(text, 12, 600) <= frame.right;
    return beside ? { x: px + 6, anchor: 'start' as const } : { x: px - 6, anchor: 'end' as const };
  }
  const uid = $props.id();
</script>

<Plot {frame} bind:width>
  <linearGradient id="{uid}-soft">
    <stop offset="0" stop-color="var(--color-elevated)" />
    <stop offset="1" stop-color="var(--color-elevated)" stop-opacity="0" />
  </linearGradient>
  <rect x={frame.left} y={top} width={reactive - frame.left} height={ZONE_HEIGHT} class="reactive" />
  <rect
    x={reactive}
    y={top}
    width={Math.max(0, far - reactive)}
    height={ZONE_HEIGHT}
    fill={bounds.farFieldCondition === 'phase' ? 'var(--color-elevated)' : `url(#${uid}-soft)`}
  />
  <Axis scale={x} side="bottom" format={(m) => shortLength(m)} title="Abstand" grid={false} />

  {#each requirements as { id, distanceM: start, decisive }, i (id)}
    {@const y = rowsTop + i * row}
    <line x1={compact ? 0 : frame.left} x2={frame.right} y1={y + 0.5} y2={y + 0.5} class="divider" />
    <rect
      x={at(start)}
      y={y + row - 14}
      width={frame.right - at(start)}
      height="8"
      class={decisive ? 'decisive' : 'fulfilled'}
    />
  {/each}

  {#if pendulum > 14}
    {@const center = (frame.left + reactive) / 2}
    <Arrow from={[center, middle]} to={[center - pendulum, middle]} color="var(--color-axis)" />
    <Arrow from={[center, middle]} to={[center + pendulum, middle]} color="var(--color-axis)" />
    {#if reactive - frame.left > 110}
      <SceneLabel x={center} y={middle + 22} anchor="middle" tone="quiet">Energie pendelt</SceneLabel>
    {/if}
  {/if}
  {#each fronts as d, i (i)}<path {d} fill="none" stroke={SERIES[0]} stroke-width="1.5" />{/each}

  <path
    d={linePath([
      [Math.round(reactive) + 0.5, top],
      [Math.round(reactive) + 0.5, rowsTop]
    ]) +
      linePath([
        [Math.round(far) + 0.5, top],
        [Math.round(far) + 0.5, frame.bottom]
      ])}
    class="bound"
  />
  <line x1={antenna.x} x2={antenna.x} y1={antenna.from} y2={antenna.to} class="antenna" />
  <path
    d="M{antenna.x - 13} {antenna.from + 0.5}h8m-4 0V{antenna.to - 0.5}m-4 0h8"
    fill="none"
    stroke="var(--color-axis)"
  />

  <Cursor
    scale={x}
    bind:value={distanceM}
    label="Beobachtungsabstand d"
    format={(m) => `d = ${shortLength(m)}`}
    {top}
  />

  {#each zones as { id, name, from } (id)}
    {#if name}<SceneLabel x={from + 7} y={top + 20} tone="title">{name}</SceneLabel>{/if}
  {/each}
  {#if reactive > frame.left}
    <SceneLabel x={reactive - 6} y={rowsTop - 10} anchor="end" tone="strong"
      >{shortLength(bounds.reactiveEndM)}</SceneLabel
    >
  {/if}
  {#if far < frame.right}
    {@const text = `ab ${shortLength(bounds.farFieldStartM)}`}
    <SceneLabel {...boundText(far, text)} y={rowsTop - 10} tone="strong">{text}</SceneLabel>
  {/if}
  {#each requirements as { id, name, formula, distanceM: start, decisive }, i (id)}
    {@const y = rowsTop + i * row}
    {@const text = `${formula} = ${shortLength(start)}`}
    {@const tone = decisive ? 'strong' : 'plain'}
    {#if compact}
      <SceneLabel x={frame.left} y={y + 19} {tone}>{name}</SceneLabel>
      <SceneLabel x={frame.right} y={y + 19} anchor="end" {tone}>{text}</SceneLabel>
    {:else}
      <SceneLabel x={frame.left - 12} y={y + 26} anchor="end" {tone}>{name}</SceneLabel>
      {@const before = at(start) - 8 - measureText(text, 12, 600) >= frame.left}
      <SceneLabel
        x={before ? at(start) - 8 : at(start) + 8}
        y={before ? y + 26 : y + 14}
        anchor={before ? 'end' : 'start'}
        {tone}
      >
        {text}
      </SceneLabel>
    {/if}
  {/each}

  {#if compact}
    <SceneLabel x={antenna.x + 14} y={23} tone="title">Antenne D = {shortLength(apertureM)}</SceneLabel>
    <SceneLabel x={antenna.x + 14} y={40} tone="quiet"
      >das sind {shortNumber(bounds.apertureInWavelengths)} λ</SceneLabel
    >
  {:else}
    <SceneLabel x={antenna.x - 22} y={middle - 13} anchor="end" tone="title">Antenne</SceneLabel>
    <SceneLabel x={antenna.x - 22} y={middle + 5} anchor="end">D = {shortLength(apertureM)}</SceneLabel>
    <SceneLabel x={antenna.x - 22} y={middle + 22} anchor="end" tone="quiet">
      = {shortNumber(bounds.apertureInWavelengths)} λ
    </SceneLabel>
  {/if}
  {#if hidden}
    <SceneLabel
      x={hidden === 'links' ? frame.left : frame.right}
      y={frame.height - 4}
      anchor={hidden === 'links' ? 'start' : 'end'}
    >
      {hidden === 'links' ? '← ' : ''}d = {shortLength(distanceM)}{hidden === 'rechts' ? ' →' : ''}
    </SceneLabel>
  {/if}
</Plot>

<style>
  .reactive {
    fill: var(--color-band);
  }

  .divider {
    stroke: var(--color-line-subtle);
  }

  .bound {
    fill: none;
    stroke: var(--color-ink);
  }

  .decisive {
    fill: var(--color-ink);
  }

  .fulfilled {
    fill: var(--color-rest);
  }

  .antenna {
    stroke: var(--color-ink);
    stroke-width: 4;
  }
</style>
