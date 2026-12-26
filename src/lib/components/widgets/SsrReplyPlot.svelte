<script lang="ts">
  /** Lupe auf den Antwortrahmen der Modi A und C, darunter die Entschlüsselung. */
  import { scaleLinear } from 'd3-scale';
  import { Axis, Dimension, INITIAL_WIDTH, Plot, SERIES, plotFrame } from '$lib/components/plot';
  import { formatLocaleNumber } from '$lib/utils/formatting';
  import SceneLabel from './SceneLabel.svelte';
  import {
    ALTITUDE_LIMITS_FT,
    ALTITUDE_STEP_FT,
    REPLY_FRAME_US,
    altitudePulseStates,
    altitudeReplyPulses,
    replyPulses,
    squawkDigits,
    type ReplySlot,
    type SsrPulse
  } from './SsrModel';

  interface Props {
    mode: 'a' | 'c';
    squawk: string;
    altitudeFt: number;
    frequency: string;
  }

  let { mode, squawk, altitudeFt, frequency }: Props = $props();

  const PULSE_HEIGHT = 54;
  const GROUPS = ['A', 'B', 'C', 'D'] as const;
  const GROUP_COLORS: Record<string, string> = {
    A: SERIES[0],
    B: SERIES[1],
    C: SERIES[2],
    D: 'var(--color-series-7)'
  };
  const ROW = 19;

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(plotFrame(width, { height: 292, left: 12, right: 16, top: 84, bottom: 154 }));
  const x = $derived(scaleLinear([-1, REPLY_FRAME_US + 2.7], [frame.left, frame.right]));
  const pulses = $derived(mode === 'a' ? replyPulses(squawk) : altitudeReplyPulses(altitudeFt));
  const digits = $derived(squawkDigits(squawk));
  const color = (pulse: SsrPulse) =>
    pulse.kind === 'frame' ? 'var(--color-ink)' : (GROUP_COLORS[pulse.label[0]] ?? '');
  const center = (pulse: SsrPulse) => x(pulse.startUs + pulse.widthUs / 2);
  /** Wo der Platz fehlt, steht nur der Name gesetzter Impulse. */
  const dense = $derived(x(1.45) - x(0) < 20);
  const matrixTop = $derived(frame.bottom + 74);

  /** Der eine Impuls, der bei der nächsthöheren Stufe wechselt */
  const neighborFt = $derived(
    altitudeFt + (altitudeFt < ALTITUDE_LIMITS_FT.max ? ALTITUDE_STEP_FT : -ALTITUDE_STEP_FT)
  );
  const changing = $derived.by(() => {
    const [now, next] = [altitudePulseStates(altitudeFt), altitudePulseStates(neighborFt)];
    return (Object.keys(now) as ReplySlot[]).find((slot) => now[slot] !== next[slot]) ?? '';
  });
</script>

<Plot {frame} bind:width aria-hidden="true">
  <SceneLabel x={0} y={14} tone="title">Antwort auf {frequency}</SceneLabel>
  <Dimension
    from={x(0)}
    to={x(REPLY_FRAME_US)}
    at={frame.top - 24}
    label={`F1 bis F2: ${formatLocaleNumber(REPLY_FRAME_US, { maxFrac: 1 })} µs`}
  />
  <Axis
    scale={x}
    side="bottom"
    values={[0, 5, 10, 15, 20]}
    format={(v) => formatLocaleNumber(v)}
    title="Zeit ab F1 (µs)"
    grid={false}
  />
  {#each pulses as pulse (pulse.id)}
    <rect
      x={x(pulse.startUs)}
      y={frame.bottom - (pulse.active ? PULSE_HEIGHT : 10)}
      width={x(pulse.widthUs) - x(0)}
      height={pulse.active ? PULSE_HEIGHT : 10}
      fill={pulse.active ? color(pulse) : 'none'}
      stroke={pulse.active ? 'none' : 'var(--color-ink-subtle)'}
    />
    {#if pulse.active || !dense}
      <SceneLabel
        x={center(pulse)}
        y={frame.bottom - (pulse.active ? PULSE_HEIGHT : 10) - 7}
        anchor="middle"
        tone={pulse.active ? 'strong' : 'quiet'}>{pulse.label}</SceneLabel
      >
    {/if}
  {/each}

  {#if mode === 'a'}
    {#each GROUPS as group, row (group)}
      {@const y = matrixTop + row * ROW}
      <line x1={x(0)} x2={x(REPLY_FRAME_US)} y1={y - 4} y2={y - 4} class="rule" />
      {#each pulses.filter((pulse) => pulse.kind === 'data' && pulse.label[0] === group) as pulse (pulse.id)}
        <SceneLabel x={center(pulse)} {y} anchor="middle" tone={pulse.active ? 'strong' : 'quiet'}>
          {pulse.active ? pulse.label[1] : '0'}
        </SceneLabel>
      {/each}
      <rect x={x(0) - 5} y={y - 9} width="10" height="10" fill={GROUP_COLORS[group]} />
      <SceneLabel x={frame.right + 12} {y} anchor="end" tone="strong">{group} = {digits[group]}</SceneLabel>
    {/each}
  {:else}
    <SceneLabel x={x(0)} y={matrixTop} tone="strong">{formatLocaleNumber(altitudeFt)} ft in Stufen zu 100 ft</SceneLabel
    >
    <SceneLabel x={x(0)} y={matrixTop + ROW}>
      {neighborFt > altitudeFt ? '100 ft höher' : '100 ft tiefer'} wechselt nur ein Impuls: {changing}
    </SceneLabel>
    <SceneLabel x={x(0)} y={matrixTop + 2 * ROW}>So entsteht beim Umschalten kein Zwischenwert.</SceneLabel>
  {/if}
</Plot>

<style>
  .rule {
    stroke: var(--color-line-subtle);
  }
</style>
