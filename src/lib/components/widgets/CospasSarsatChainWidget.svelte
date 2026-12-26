<script lang="ts">
  /**
   * Rettungskette Cospas-Sarsat: oben der Funkweg Bake, Satellit, Bodenstation
   * mit den drei Bahnhöhen im selben Maßstab, darunter die sechs Glieder als
   * Schrittkette. Rechnung in CospasSarsatModel.ts.
   */
  import { scaleLinear } from 'd3-scale';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { AnimationLoop } from '$lib/components/knowledge/animationLoop.svelte';
  import { Axis, INITIAL_WIDTH, Plot, plotFrame } from '$lib/components/plot';
  import Select from '$lib/components/ui/Select.svelte';
  import Slider from '$lib/components/ui/Slider.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import Callout from '$lib/components/ui/Callout.svelte';
  import { formatDistance, formatFixed, formatFrequency, formatNumber, formatPercentage } from '$lib/utils/formatting';
  import StepChain from './StepChain.svelte';
  import {
    burstsPerHour,
    rescueStepAtProgress,
    segmentDopplerHz,
    segmentPeriodS,
    segmentUplinkDelayS,
    BEACON_MAX_HZ,
    BEACON_MIN_HZ,
    HOMING_FREQUENCY_HZ,
    MEOSAR_LOCATION_CONFIDENCE,
    MEOSAR_LOCATION_RADIUS_M,
    MEOSAR_LOCATION_TIME_S,
    RESCUE_STEPS,
    SAR_SEGMENTS,
    type SarSegment
  } from './CospasSarsatModel';

  /** Ein Durchlauf der Kette in ms */
  const SWEEP_MS = 15_000;
  /** Oberes Ende der Höhenachse in m */
  const MAX_ALTITUDE_M = 40e6;
  const SHORT_NAMES: Record<SarSegment, string> = {
    leosar: 'LEOSAR',
    meosar: 'MEOSAR auf Galileo',
    geosar: 'GEOSAR'
  };

  let segmentId = $state<SarSegment>('meosar');
  let intervalS = $state<number>(50);

  const loop = new AnimationLoop();
  $effect(() => loop.attach());

  /** Angeklickter Schritt; ohne Klick führt die Animation */
  let chosen = $state<number | null>(null);
  const cursor = $derived(rescueStepAtProgress((loop.elapsedMs % SWEEP_MS) / SWEEP_MS));
  const active = $derived(chosen ?? cursor.index);
  const chain = RESCUE_STEPS.map((step) => ({
    id: step.id,
    label: step.label,
    detail: step.shortDE,
    text: `${step.fullNameDE}. ${step.detailDE}`
  }));
  const segment = $derived(SAR_SEGMENTS[segmentId]);
  const periodMin = $derived(segmentPeriodS(segmentId) / 60);
  const delayMs = $derived(segmentUplinkDelayS(segmentId) * 1000);
  const dopplerHz = $derived(segmentDopplerHz(segmentId));
  const dopplerLabel = $derived(dopplerHz === 0 ? 'nahezu 0' : `±${formatFrequency(dopplerHz, 2)}`);

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(plotFrame(width, { height: 340, left: 74, right: 8, top: 28, bottom: 44 }));
  const y = $derived(scaleLinear([0, MAX_ALTITUDE_M], [frame.bottom, frame.top]));
  const span = $derived(frame.right - frame.left);
  const beacon = $derived({ x: frame.left + span * 0.14, y: frame.bottom });
  const ground = $derived({ x: frame.left + span * 0.62, y: frame.bottom });
  const satellite = $derived({ x: frame.left + span * 0.38, y: y(segment.altitudeM) });
  /** Auf der niedrigen Bahn läuft der Weg fast flach: Die Laufzeiten stehen dann über der Bahn, der Name darüber. */
  const flat = $derived(frame.bottom - satellite.y < 40);
  const delayY = $derived(flat ? satellite.y - 11 : (frame.bottom + satellite.y) / 2);
  const delayX = $derived(
    flat
      ? { up: satellite.x - 24, down: satellite.x + 24 }
      : { up: (beacon.x + satellite.x) / 2 - 10, down: (ground.x + satellite.x) / 2 + 10 }
  );
  /** Laufende Aussendung auf dem Weg hinauf und hinunter, nur im Schritt „Satellit" */
  const pulse = $derived.by(() => {
    if (chosen !== null || cursor.index !== 1) return null;
    const up = cursor.localProgress < 0.5;
    const share = (cursor.localProgress * 2) % 1;
    const [from, to] = up ? [beacon, satellite] : [satellite, ground];
    return { x: from.x + share * (to.x - from.x), y: from.y + share * (to.y - from.y) };
  });

  function handleStepSelect(index: number) {
    chosen = index;
    if (loop.playing) loop.toggle();
  }

  function handleToggle() {
    chosen = null;
    loop.toggle();
  }

  /** Wozu die Verschiebung im jeweiligen Segment taugt. */
  const DOPPLER_NOTE: Record<SarSegment, string> = {
    leosar: 'Grundlage der Ortung im Überflug',
    meosar: 'geht als Frequenzmessung in die Mehrsatellitenortung ein',
    geosar: 'ruhender Satellit — keine Ortung daraus'
  };

  const segmentOptions = Object.values(SAR_SEGMENTS).map((entry) => ({
    value: entry.id,
    label: entry.label
  }));
</script>

<WidgetFrame
  title="Rettungskette Cospas-Sarsat"
  description="Höhenschnitt mit den drei Satellitenbahnen in 850, 23.222 und 35.786 Kilometern. Die Bake sendet zum gewählten Satelliten, dieser weiter zur Bodenstation, jeweils mit Laufzeit. Darunter die sechs Glieder der Kette von der Bake bis zum Einsatzmittel."
  playable
  playing={loop.playing}
  reducedMotion={loop.reducedMotion}
  ontoggle={handleToggle}
  footnote="Die Höhen sind maßstäblich, die waagerechten Abstände nicht; die Laufzeiten gelten für einen Satelliten im Zenit. Bakenwerte nach Cospas-Sarsat C/S T.001 ({formatFrequency(
    BEACON_MIN_HZ,
    1
  )} bis {formatFrequency(BEACON_MAX_HZ, 1)}, Aussendung rund 0,44 s). Peilfrequenz {formatFrequency(
    HOMING_FREQUENCY_HZ,
    1
  )} nach ITU RR Appendix 15."
  stacked
  interactive
>
  <Plot {frame} bind:width>
    <Axis
      scale={y}
      side="left"
      title="Höhe"
      values={[0, 10e6, 20e6, 30e6]}
      format={(m) => (m === 0 ? '0' : formatDistance(m, 0))}
      grid={false}
    />
    {#each Object.values(SAR_SEGMENTS) as entry (entry.id)}
      {@const at = y(entry.altitudeM)}
      {@const on = entry.id === segmentId}
      <line x1={frame.left} x2={frame.right} y1={at} y2={at} class="orbit" class:orbit--on={on} />
      <text x={frame.right} y={at - (!on ? 6 : flat ? 28 : 11)} text-anchor="end" class="halo" class:on>
        {SHORT_NAMES[entry.id]}, {formatDistance(entry.altitudeM, 0)}
      </text>
    {/each}

    <rect x={frame.left} y={frame.bottom} width={span} height="8" class="ground" />
    <path d="M{beacon.x} {beacon.y}L{satellite.x} {satellite.y}L{ground.x} {ground.y}" class="path" />
    <text x={delayX.up} y={delayY} text-anchor="end" class="halo on">
      {formatFixed(delayMs, 1)} ms
    </text>
    <text x={delayX.down} y={delayY} class="halo on">
      {formatFixed(delayMs, 1)} ms
    </text>
    {#each [{ ...beacon, name: 'Bake', step: 0 }, { ...ground, name: 'Bodenstation', step: 2 }] as site (site.name)}
      <circle cx={site.x} cy={site.y} r="6" class="site" class:site--on={active === site.step} />
      <text x={site.x} y={site.y + 28} text-anchor="middle" class="on">{site.name}</text>
    {/each}
    <g transform="translate({satellite.x} {satellite.y})" class="satellite" class:satellite--on={active === 1}>
      <rect x="-6" y="-5" width="12" height="10" />
      <rect x="-18" y="-3" width="9" height="6" />
      <rect x="9" y="-3" width="9" height="6" />
    </g>
    {#if pulse}<circle cx={pulse.x} cy={pulse.y} r="6" class="pulse" />{/if}
  </Plot>

  <StepChain items={chain} {active} label="Rettungskette" onselect={handleStepSelect} />

  {#snippet dataTable()}
    <table>
      <caption>Glieder der Rettungskette und Kennwerte des Segments {segment.label}</caption>
      <thead><tr><th>Glied</th><th>Bedeutung</th></tr></thead>
      <tbody>
        {#each RESCUE_STEPS as step (step.id)}
          <tr><td>{step.label}</td><td>{step.fullNameDE}</td></tr>
        {/each}
        <tr><th>Bahnhöhe</th><td>{formatDistance(segment.altitudeM, 0)}</td></tr>
        <tr><th>Umlaufzeit</th><td>{formatFixed(periodMin, 1)} min</td></tr>
        <tr><th>Signallaufzeit im Zenit</th><td>{formatFixed(delayMs, 2)} ms</td></tr>
        <tr><th>Dopplerverschiebung auf 406 MHz</th><td>{dopplerLabel}</td></tr>
        <tr><th>Aussendungen je Stunde</th><td>{formatNumber(burstsPerHour(intervalS), 0)}</td></tr>
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Select
      label="Satellitensegment"
      value={segmentId}
      options={segmentOptions}
      onchange={(value) => (segmentId = value as SarSegment)}
    />
    <Slider
      label="Sendeabstand der Bake"
      bind:value={intervalS}
      min={40}
      max={60}
      step={1}
      format={(v) => `${formatNumber(v, 0)} s`}
      unitSymbol="s"
      hint="Nennwert 50 s mit Zufallsanteil, damit sich zwei Baken nicht dauerhaft überdecken."
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Dopplerverschiebung auf 406 MHz"
      value={dopplerLabel}
      hint={DOPPLER_NOTE[segmentId]}
      emphasis="hero"
      copyable={false}
    />
    <ResultCard
      label="Signallaufzeit Bake → Satellit"
      value="{formatFixed(delayMs, 2)} ms"
      hint="im Zenit, {formatDistance(segment.altitudeM, 0)}"
      copyable={false}
    />
  {/snippet}

  {#snippet note()}
    <Callout tone="info" title="Wie hier eine Position entsteht" source={segment.source}>
      {segment.locationDE}
      {segment.latencyDE}
    </Callout>
    <Callout tone="tip" title="Die letzten Kilometer">
      Die Systemanforderung an MEOSAR nennt eine unabhängige Ortung auf {formatDistance(MEOSAR_LOCATION_RADIUS_M, 0)} genau,
      in
      {formatPercentage(MEOSAR_LOCATION_CONFIDENCE * 100, 0)} der Fälle binnen {formatNumber(
        MEOSAR_LOCATION_TIME_S / 60,
        0
      )} Minuten. Für die Suche vor Ort reicht das nicht: Dort peilt die Einsatzeinheit die Bake auf {formatFrequency(
        HOMING_FREQUENCY_HZ,
        1
      )} an — seit 2009 werden Satellitenalarme nur noch auf 406 MHz ausgewertet, die alte Notfrequenz ist zur reinen Peilhilfe
      geworden.
    </Callout>
  {/snippet}
</WidgetFrame>

<style>
  .orbit {
    stroke: var(--color-line-strong);
  }

  .orbit--on {
    stroke: var(--color-brand);
    stroke-width: 2;
  }

  .on {
    font-weight: 600;
    fill: var(--color-ink);
  }

  .halo {
    stroke: var(--color-surface);
    stroke-width: 4;
    paint-order: stroke;
  }

  .ground {
    fill: var(--color-band);
    stroke: var(--color-ink);
  }

  .path {
    fill: none;
    stroke: var(--color-ink-muted);
    stroke-width: 1.5;
  }

  .site {
    fill: var(--color-surface);
    stroke: var(--color-ink);
    stroke-width: 2;
  }

  .satellite rect {
    fill: var(--color-ink);
  }

  .site--on,
  .satellite--on rect {
    fill: var(--color-brand);
  }

  .pulse {
    fill: var(--color-marker);
  }
</style>
