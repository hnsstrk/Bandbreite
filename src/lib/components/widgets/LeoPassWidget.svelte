<script lang="ts">
  /**
   * LEO-Überflug: Elevation und Dopplerverschiebung in zwei Reihen über einer
   * gemeinsamen Zeitachse. Rechnung in LeoPassModel.ts (Bahnmechanik aus
   * $lib/utils/orbitMath).
   */
  import { scaleLinear } from 'd3-scale';
  import { untrack } from 'svelte';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { AnimationLoop } from '$lib/components/knowledge/animationLoop.svelte';
  import {
    Axis,
    Cursor,
    Dimension,
    INITIAL_WIDTH,
    MARKER,
    Marks,
    Plot,
    SERIES,
    Series,
    plotFrame
  } from '$lib/components/plot';
  import Slider from '$lib/components/ui/Slider.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import Callout from '$lib/components/ui/Callout.svelte';
  import {
    formatAngle,
    formatDistance,
    formatFrequency,
    formatLocaleNumber,
    formatNumber
  } from '$lib/utils/formatting';
  import { maxDopplerShift } from '$lib/utils/orbitMath';
  import { passProfile, sampleAt, LEO_PASS_LIMITS, LEO_USABLE_ELEVATION_DEG } from './LeoPassModel';

  /** Stützstellen des Profils */
  const SAMPLES = 121;
  /** Dauer eines Durchlaufs der Marke in ms */
  const SWEEP_MS = 9000;
  const ELEVATION_TICKS = [0, 30, 60, 90];
  const MINUTE_S = 60;
  const KHZ = 1000;
  /** Reihen in px: Kopf mit Maßlinie, Elevation, Lücke mit Titel, Doppler, Zeitachse */
  const HEAD = 50;
  const ELEVATION_ROW = 180;
  const GAP = 44;
  const DOPPLER_ROW = 150;
  const FOOT = 50;

  let altitudeKm = $state<number>(LEO_PASS_LIMITS.altitudeM.default / 1000);
  let maxElevationDeg = $state<number>(LEO_PASS_LIMITS.maxElevationDeg.default);
  let frequencyHz = $state<number>(LEO_PASS_LIMITS.frequencyHz.default);
  /** Stelle im Durchgang: −1 Aufgang, 0 Höchststand, 1 Untergang */
  let position = $state(-0.5);

  const loop = new AnimationLoop();
  $effect(() => loop.attach());

  // Nur der Zuwachs seit dem letzten Bild zählt, damit die Marke auch im Lauf ziehbar bleibt.
  let lastMs = 0;
  $effect(() => {
    const delta = loop.elapsedMs - lastMs;
    lastMs = loop.elapsedMs;
    if (delta <= 0) return;
    untrack(() => {
      position = ((position + 1 + (2 * delta) / SWEEP_MS) % 2) - 1;
    });
  });

  const profile = $derived(passProfile(altitudeKm * 1000, maxElevationDeg, frequencyHz, SAMPLES));
  const halfMin = $derived(profile.durationS / 2 / MINUTE_S);
  const usableHalfMin = $derived(profile.usableDurationS / 2 / MINUTE_S);
  const timeMin = $derived(position * halfMin);
  const current = $derived(sampleAt(profile, timeMin * MINUTE_S));

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(
    plotFrame(width, { height: HEAD + ELEVATION_ROW + GAP + DOPPLER_ROW + FOOT, top: HEAD, left: 40, bottom: FOOT })
  );
  const dopplerTop = HEAD + ELEVATION_ROW + GAP;
  const x = $derived(scaleLinear([-halfMin, halfMin], [frame.left, frame.right]));
  const minuteTicks = $derived(x.ticks().filter(Number.isInteger));
  const elevation = scaleLinear([0, 90], [HEAD + ELEVATION_ROW, HEAD]);
  const doppler = $derived.by(() => {
    const limit = profile.maxDopplerHz / KHZ;
    return scaleLinear([-limit, limit], [dopplerTop + DOPPLER_ROW, dopplerTop]).nice(4);
  });
  const dopplerTicks = $derived(doppler.ticks(4));
  const curve = $derived((value: (sample: (typeof profile.samples)[number]) => number) => [
    {
      id: 'verlauf',
      color: SERIES[0],
      points: profile.samples.map((sample) => ({ x: sample.timeS / MINUTE_S, y: value(sample) }))
    }
  ]);

  const minutes = (seconds: number) => `${formatNumber(seconds / MINUTE_S, 1)} min`;
  const khz = (hz: number) => formatFrequency(Math.abs(hz), 2);
  /** Eine Nachkommastelle; gerundet null trägt kein Vorzeichen. */
  const signedKhz = (hz: number) => {
    const rounded = Math.round((hz / KHZ) * 10) / 10;
    return `${rounded > 0 ? '+' : ''}${formatNumber(rounded || 0, 1)} kHz`;
  };
  const usableLabel = `über ${formatNumber(LEO_USABLE_ELEVATION_DEG, 0)}°`;
</script>

<WidgetFrame
  title="LEO-Überflug: Elevation und Doppler über der Zeit"
  interactive
  description="Verlauf eines Satellitendurchgangs: Die Elevation steigt vom Horizont bis zur größten Höhe und fällt wieder; die Dopplerverschiebung wechselt dabei von positiv über null nach negativ."
  playable
  playing={loop.playing}
  reducedMotion={loop.reducedMotion}
  ontoggle={() => loop.toggle()}
  footnote="Kreisbahn, ruhende Erde, Höchststand in der Bildmitte. Umlaufzeit {minutes(
    profile.periodS
  )}, Bahngeschwindigkeit {formatNumber(
    profile.velocityMs / 1000,
    2
  )} km/s. Obere Schranke der Verschiebung f·v/c = {khz(maxDopplerShift(frequencyHz, altitudeKm * 1000))}."
>
  <Plot {frame} bind:width>
    {#if usableHalfMin > 0}
      {#each [{ y: HEAD, height: ELEVATION_ROW }, { y: dopplerTop, height: DOPPLER_ROW }] as row (row.y)}
        <rect x={x(-usableHalfMin)} {...row} width={x(usableHalfMin) - x(-usableHalfMin)} class="usable" />
      {/each}
    {/if}
    <Axis
      scale={x}
      side="bottom"
      format={(v) => formatLocaleNumber(v)}
      values={minuteTicks}
      title="Minuten ab Höchststand"
    />
    <Axis scale={elevation} side="left" format={(v) => `${formatLocaleNumber(v)}°`} values={ELEVATION_TICKS} />
    <Axis scale={doppler} side="left" format={(v) => formatLocaleNumber(v)} values={dopplerTicks} />
    <text x="0" y="12" class="title">Elevation</text>
    {#if usableHalfMin > 0}
      <Dimension
        from={x(-usableHalfMin)}
        to={x(usableHalfMin)}
        at={HEAD - 8}
        label="{usableLabel}: {minutes(profile.usableDurationS)}"
      />
    {:else}
      <text x={x(0)} y={HEAD - 14} text-anchor="middle" class="title">nie {usableLabel}</text>
    {/if}
    <Series {x} y={elevation} lines={curve((sample) => sample.elevationDeg)} />
    <Series {x} y={doppler} lines={curve((sample) => sample.dopplerHz / KHZ)} />
    <Cursor
      scale={x}
      value={timeMin}
      label="Zeit ab Höchststand"
      format={(v) => `${formatNumber(v, 1)} min`}
      onchange={(v) => (position = v / halfMin)}
    />
    <text x="0" y={dopplerTop - 12} class="title">Dopplerverschiebung in kHz</text>
    {#if current}
      <Marks
        items={[
          {
            id: 'elevation',
            x: x(timeMin),
            y: elevation(current.elevationDeg),
            text: formatAngle(current.elevationDeg, 0),
            color: MARKER,
            r: 5
          },
          {
            id: 'doppler',
            x: x(timeMin),
            y: doppler(current.dopplerHz / KHZ),
            text: signedKhz(current.dopplerHz),
            color: MARKER,
            r: 5
          }
        ]}
      />
    {/if}
  </Plot>

  {#snippet dataTable()}
    <table>
      <caption>Kennwerte des Überflugs</caption>
      <tbody>
        <tr><th>Bahnhöhe</th><td>{formatDistance(altitudeKm * 1000, 0)}</td></tr>
        <tr><th>Größte Elevation</th><td>{formatAngle(maxElevationDeg, 0)}</td></tr>
        <tr><th>Frequenz</th><td>{formatFrequency(frequencyHz, 2)}</td></tr>
        <tr><th>Umlaufzeit</th><td>{minutes(profile.periodS)}</td></tr>
        <tr><th>Dauer über dem Horizont</th><td>{minutes(profile.durationS)}</td></tr>
        <tr
          ><th>Dauer über {formatNumber(LEO_USABLE_ELEVATION_DEG, 0)}°</th><td>{minutes(profile.usableDurationS)}</td
          ></tr
        >
        <tr><th>Kleinste Entfernung</th><td>{formatDistance(profile.minRangeM, 0)}</td></tr>
        <tr><th>Größte Entfernung</th><td>{formatDistance(profile.maxRangeM, 0)}</td></tr>
        <tr><th>Größte Dopplerverschiebung</th><td>±{khz(profile.maxDopplerHz)}</td></tr>
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Slider
      label="Bahnhöhe"
      bind:value={altitudeKm}
      min={LEO_PASS_LIMITS.altitudeM.min / 1000}
      max={LEO_PASS_LIMITS.altitudeM.max / 1000}
      step={10}
      format={(v) => `${formatNumber(v, 0)} km`}
      unitSymbol="km"
    />
    <Slider
      label="Größte Elevation des Durchgangs"
      bind:value={maxElevationDeg}
      min={LEO_PASS_LIMITS.maxElevationDeg.min}
      max={LEO_PASS_LIMITS.maxElevationDeg.max}
      step={1}
      format={(v) => formatAngle(v, 0)}
      unitSymbol="Grad"
    />
    <Slider
      label="Frequenz"
      bind:value={frequencyHz}
      min={LEO_PASS_LIMITS.frequencyHz.min}
      max={LEO_PASS_LIMITS.frequencyHz.max}
      scale="log"
      format={(v) => formatFrequency(v, 2)}
      unitSymbol="Hz"
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Dauer des Überflugs"
      value={minutes(profile.durationS)}
      hint="über {formatNumber(LEO_USABLE_ELEVATION_DEG, 0)}° nur {minutes(profile.usableDurationS)}"
      emphasis="hero"
      tone="success"
      copyable={false}
    />
    <ResultCard
      label="Größte Dopplerverschiebung"
      value="±{khz(profile.maxDopplerHz)}"
      hint="wechselt im Höchststand das Vorzeichen"
      copyable={false}
    />
    <ResultCard
      label="Entfernung an der Marke"
      value={formatDistance(current?.slantRangeM, 0)}
      hint="Höchststand {formatDistance(profile.minRangeM, 0)}, Horizont {formatDistance(profile.maxRangeM, 0)}"
      copyable={false}
    />
  {/snippet}

  {#snippet note()}
    <Callout tone="info" title="Was daraus für den Betrieb folgt">
      Ein niedriger Durchgang dauert nur wenige Minuten und bleibt weit entfernt; ein hoher bringt kurze Wege und starke
      Pegel, verlangt aber ein schnelles Nachführen von Antenne und Empfangsfrequenz. Die Verschiebung durchläuft in
      wenigen Minuten den vollen Bereich von +{khz(profile.maxDopplerHz)} auf −{khz(profile.maxDopplerHz)} — bei schmalbandigen
      Betriebsarten muss der Empfänger permanent nachgestimmt werden.
    </Callout>
  {/snippet}
</WidgetFrame>

<style>
  .usable {
    fill: var(--color-band);
    opacity: 0.45;
  }

  .title {
    font-weight: 500;
    fill: var(--color-ink);
    stroke: var(--color-surface);
    stroke-width: 4;
    paint-order: stroke;
    pointer-events: none;
  }
</style>
