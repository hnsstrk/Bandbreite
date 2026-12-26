<script lang="ts">
  /**
   * Spezifische Dämpfung von 1 bis 350 GHz: Summe und Anteile direkt
   * beschriftet, Resonanzen als volle, Fenster als hohle Punkte, dazu der
   * verschiebbare Ablesezeiger. Steht im Kapitel und auf der Dämpfungsseite.
   */
  import { scaleLog } from 'd3-scale';
  import {
    Axis,
    Cursor,
    FrequencyAxis,
    INITIAL_WIDTH,
    Marks,
    Plot,
    Series,
    plotFrame,
    shortFrequency,
    shortNumber
  } from '$lib/components/plot';
  import { COMPACT_BELOW } from '$lib/components/plot/frame.svelte';
  import { WINDOW_MARKERS } from '$lib/components/widgets/AttenuationWindowsModel';
  import type { AllConditions } from '$lib/stores/atmosphericParameters.svelte';
  import { calculateAllAttenuation } from '$lib/utils/atmosphericAttenuation';
  import CurveNames from './CurveNames.svelte';
  import {
    attenuationLines,
    MAX_ATTENUATION,
    MAX_FREQ,
    MIN_ATTENUATION,
    MIN_FREQ,
    visibleSeries
  } from './attenuationChartData';

  interface Props {
    conditions: AllConditions;
    /** Abgelesene Frequenz in GHz */
    frequencyGHz: number;
  }

  let { conditions, frequencyGHz = $bindable() }: Props = $props();

  const GHZ = 1e9;
  /** Rand für „Schnee“ neben dem Kurvenende */
  const END_NAME_WIDTH = 56;
  const DECADES = [0.001, 0.01, 0.1, 1, 10, 100];
  let width = $state(INITIAL_WIDTH);
  /** Schmal ist zwischen den Kurven kein Platz: Regen, Nebel und Schnee stehen dann rechts neben ihrem Ende. */
  const atEnd = $derived(
    width < COMPACT_BELOW
      ? visibleSeries(conditions).filter(({ id }) => id === 'rain' || id === 'fog' || id === 'snow')
      : []
  );
  const frame = $derived(
    plotFrame(width, {
      kind: 'curve',
      height: width < COMPACT_BELOW ? 340 : 460,
      bottom: 50,
      right: atEnd.length > 0 ? END_NAME_WIDTH : 16
    })
  );
  const x = $derived(scaleLog([MIN_FREQ * GHZ, MAX_FREQ * GHZ], [frame.left, frame.right]));
  const y = $derived(scaleLog([MIN_ATTENUATION, MAX_ATTENUATION], [frame.bottom, frame.top]));
  const lines = $derived(
    attenuationLines(conditions).map((line) => ({ ...line, label: atEnd.find(({ id }) => id === line.id)?.label }))
  );

  const names = $derived(
    visibleSeries(conditions)
      .filter((series) => !atEnd.includes(series))
      .map(({ id, label, nameAtGHz }) => ({ id, text: label, at: nameAtGHz * GHZ }))
  );

  /** Der Rand gehört den Namen am Kurvenende, keine Marke schreibt hinein. */
  const margin = $derived(
    atEnd.length > 0 ? [{ x0: frame.right + 2, x1: frame.width, y0: 0, y1: frame.height }] : undefined
  );

  /** Schmal tragen nur die Resonanzen einen Namen, und zwar die Zahl in GHz. */
  const marks = $derived(
    WINDOW_MARKERS.map((marker) => {
      const window = marker.kind === 'window';
      const dbPerKm = calculateAllAttenuation(marker.frequencyGHz, conditions).totalAll;
      return {
        id: marker.id,
        x: x(marker.frequencyGHz * GHZ),
        y: y(Math.max(dbPerKm, MIN_ATTENUATION)),
        text: frame.compact ? (window ? '' : shortNumber(marker.frequencyGHz, 3)) : marker.label,
        color: 'var(--color-ink)',
        hollow: window,
        leader: frame.compact && window ? 0 : undefined,
        priority: window ? 0 : 1
      };
    })
  );
</script>

<Plot {frame} bind:width>
  <FrequencyAxis scale={x} />
  <Axis
    scale={y}
    side="left"
    title="Dämpfung (dB/km)"
    format={shortNumber}
    values={frame.compact ? DECADES : undefined}
  />
  <Series {x} {y} {lines} />
  <Cursor
    scale={x}
    bind:value={() => frequencyGHz * GHZ, (hz) => (frequencyGHz = hz / GHZ)}
    label="Frequenz"
    format={(hz) => shortFrequency(hz)}
  />
  <CurveNames {x} {y} {lines} {names} />
  <Marks items={marks} obstacles={margin} sides={['above', 'below', 'right', 'left']} leader={24} />
</Plot>
