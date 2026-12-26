<script lang="ts">
  /**
   * Ionosphäre im Tagesgang: links die Elektronendichte über der Höhe für
   * Mittag, Mitternacht und die gewählte Stunde, rechts die kritische Frequenz
   * und die MUF über 24 Stunden. Gerechnet wird in IonosphereDayNightModel.ts.
   */
  import { scaleLinear, scaleLog } from 'd3-scale';
  import { line } from 'd3-shape';
  import { untrack } from 'svelte';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { AnimationLoop } from '$lib/components/knowledge/animationLoop.svelte';
  import { Axis, INITIAL_WIDTH, Plot, plotFrame, shortFrequency, shortNumber } from '$lib/components/plot';
  import Slider from '$lib/components/ui/Slider.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import { calculatePlasmaFrequency } from '$lib/data/propagation';
  import { REFERENCE_SOLAR_FLUX } from '$lib/utils/criticalFrequencyF2';
  import { formatNumber, formatPercentage } from '$lib/utils/formatting';
  import {
    DAY_NIGHT_LIMITS,
    absorptionIndex,
    densityProfile,
    isDaylight,
    layerCriticalFrequencyMHz,
    layerStates,
    mufMHz
  } from './IonosphereDayNightModel';
  import IonosphereDayCurve from './IonosphereDayCurve.svelte';
  import { clockLabel, powerOfTen } from './dayNightFormat';

  const MAX_ALTITUDE_KM = 450;
  const DENSITY_RANGE = [1e7, 1e13] as const;
  const PROFILE_SAMPLES = 180;
  /** Höhe beider Bilder in px */
  const HEIGHT = 380;
  /** Dauer eines simulierten Tages (ms) */
  const CYCLE_MS = 24_000;

  let hourOfDay = $state<number>(DAY_NIGHT_LIMITS.hourOfDay.default);
  let distanceKm = $state<number>(DAY_NIGHT_LIMITS.distanceKm.default);
  let width = $state(INITIAL_WIDTH / 2);

  const loop = new AnimationLoop();
  $effect(() => loop.attach());

  // Die Animation schiebt die Ortszeit weiter; der Regler bleibt bedienbar,
  // weil hier nur der Zuwachs seit dem letzten Bild addiert wird.
  let lastMs = 0;
  $effect(() => {
    const now = loop.elapsedMs;
    const delta = now - lastMs;
    lastMs = now;
    if (delta <= 0) return;
    untrack(() => {
      hourOfDay = (hourOfDay + (delta / CYCLE_MS) * 24) % 24;
    });
  });

  const states = $derived(layerStates(hourOfDay));
  const day = $derived(isDaylight(hourOfDay));
  const foF2 = $derived(layerCriticalFrequencyMHz('f2-layer', hourOfDay));
  const muf = $derived(mufMHz(hourOfDay, distanceKm));
  const absorption = $derived(absorptionIndex(hourOfDay));

  // Höhenprofil
  const frame = $derived(plotFrame(width, { height: HEIGHT, top: 62, bottom: 50, right: 64 }));
  const density = $derived(scaleLog(DENSITY_RANGE, [frame.left, frame.right]));
  const plasma = $derived(scaleLog(DENSITY_RANGE.map(calculatePlasmaFrequency), [frame.left, frame.right]));
  const altitude = $derived(scaleLinear([0, MAX_ALTITUDE_KM], [frame.bottom, frame.top]));
  const path = $derived.by(() => {
    const draw = line<{ altitudeKm: number; densityPerM3: number }>()
      .defined((p) => p.densityPerM3 >= DENSITY_RANGE[0])
      .x((p) => density(p.densityPerM3))
      .y((p) => altitude(p.altitudeKm));
    return (hour: number) => draw(densityProfile(hour, MAX_ALTITUDE_KM, PROFILE_SAMPLES)) ?? '';
  });
  /** Die Vergleichskurven stehen an der F2- und an der E-Schicht weit auseinander. */
  const labelAt = $derived((hour: number, layer: number) => {
    const state = layerStates(hour)[layer];
    return { x: density(state.densityPerM3), y: altitude(state.peakKm) };
  });
</script>

<WidgetFrame
  title="Ionosphäre im Tagesgang"
  description="Links das Höhenprofil der Elektronendichte von 0 bis 450 Kilometern für Mittag, Mitternacht und die gewählte Stunde. Rechts die kritische Frequenz der F2- und der E-Schicht und die höchste nutzbare Frequenz über 24 Stunden. Nachts verschwindet die D-Schicht, E wird schwach, F1 geht in F2 auf."
  playable
  playing={loop.playing}
  reducedMotion={loop.reducedMotion}
  ontoggle={() => loop.toggle()}
  stacked
  interactive
  footnote="Höhenprofil schematisch: Es verbindet die Schichtmaxima auf logarithmischer Skala. F2-Schicht nach ITU-R P.1239: Jahresmittel für Süddeutschland bei F10,7 = {REFERENCE_SOLAR_FLUX}. D, E und F1 sind Richtwerte mittlerer Breiten nach Davies, Ionospheric Radio. Annahme: Ihr Tagesgang ist sinusförmig."
>
  <div class="views">
    <Plot {frame} bind:width>
      {#each states as layer (layer.id)}
        <line x1={frame.left} x2={frame.right} y1={altitude(layer.peakKm)} y2={altitude(layer.peakKm)} class="layer" />
        <text x={frame.right + 8} y={altitude(layer.peakKm) + 4} class="strong">
          {layer.nameDE.replace('-Schicht', '')}
        </text>
      {/each}
      <Axis scale={altitude} side="left" title="Höhe (km)" format={shortNumber} grid={false} />
      <Axis scale={density} side="bottom" title="Elektronen je m³" format={(n) => powerOfTen(n)} />
      <Axis
        scale={plasma}
        side="top"
        title="reflektiert senkrecht bis"
        format={(f) => shortFrequency(f, 2)}
        grid={false}
      />
      <path d={path(0)} class="profile" />
      <path d={path(12)} class="profile" />
      <path d={path(hourOfDay)} class="profile profile--now" />
      <text x={labelAt(0, 1).x - 8} y={labelAt(0, 1).y - 8} text-anchor="end" class="halo">Mitternacht</text>
      <text x={labelAt(12, 1).x + 8} y={labelAt(12, 1).y + 18} class="halo">Mittag</text>
    </Plot>

    <IonosphereDayCurve bind:hourOfDay {distanceKm} height={HEIGHT} />
  </div>

  {#snippet dataTable()}
    <table>
      <caption>Ionosphärische Schichten zur eingestellten Ortszeit</caption>
      <thead>
        <tr
          ><th scope="col">Schicht</th><th scope="col">Höhe</th><th scope="col">Elektronendichte</th><th scope="col"
            >Kritische Frequenz</th
          ></tr
        >
      </thead>
      <tbody>
        {#each states as layer (layer.id)}
          <tr>
            <th scope="row">{layer.nameDE}</th>
            <td>{layer.altitudeMinKm}–{layer.altitudeMaxKm} km</td>
            <td>{powerOfTen(layer.densityPerM3, 1)} je m³</td>
            <td>{formatNumber(layer.criticalFrequencyMHz, 2)} MHz</td>
          </tr>
        {/each}
        <tr><th scope="row">Ortszeit</th><td colspan="3">{clockLabel(hourOfDay)} ({day ? 'Tag' : 'Nacht'})</td></tr>
        <tr
          ><th scope="row">MUF über {formatNumber(distanceKm, 0)} km</th><td colspan="3">{formatNumber(muf, 2)} MHz</td
          ></tr
        >
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Slider
      label="Ortszeit"
      bind:value={hourOfDay}
      min={DAY_NIGHT_LIMITS.hourOfDay.min}
      max={DAY_NIGHT_LIMITS.hourOfDay.max}
      step={0.25}
      format={(v) => clockLabel(v)}
      unitSymbol="Uhr"
      ticks={[
        { at: 0, label: '0' },
        { at: 6, label: '6' },
        { at: 12, label: '12' },
        { at: 18, label: '18' },
        { at: 24, label: '24' }
      ]}
    />
    <Slider
      label="Sprungdistanz für die MUF"
      bind:value={distanceKm}
      min={DAY_NIGHT_LIMITS.distanceKm.min}
      max={DAY_NIGHT_LIMITS.distanceKm.max}
      step={50}
      format={(v) => `${formatNumber(v, 0)} km`}
      unitSymbol="km"
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Kritische Frequenz foF2"
      value={formatNumber(foF2, 2)}
      unit="MHz"
      emphasis="hero"
      hint="{clockLabel(hourOfDay)} bei F10,7 = {REFERENCE_SOLAR_FLUX}"
      copyable={false}
    />
    <ResultCard
      label="MUF über {formatNumber(distanceKm, 0)} km"
      value={formatNumber(muf, 2)}
      unit="MHz"
      hint="Sekantengesetz, h = 300 km"
      copyable={false}
    />
    <ResultCard
      label="D-Schicht-Absorption"
      value={formatPercentage(absorption * 100, 0)}
      hint={absorption > 0.3 ? 'untere Bänder am Tag gedämpft' : 'nachts frei — 80 m wird weit'}
      copyable={false}
    />
  {/snippet}
</WidgetFrame>

<style>
  .views {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem 1.5rem;
  }

  @media (min-width: 900px) {
    .views {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    }
  }

  .layer {
    stroke: var(--color-line-strong);
    stroke-dasharray: 2 4;
  }

  .profile {
    fill: none;
    stroke: var(--color-ink-subtle);
    stroke-width: 1.5;
  }

  .profile--now {
    stroke: var(--color-marker);
    stroke-width: 3;
  }

  text {
    font-size: 12px;
    fill: var(--color-ink-muted);
  }

  .strong {
    font-weight: 600;
    fill: var(--color-ink);
  }

  .halo {
    stroke: var(--color-surface);
    stroke-width: 4;
    paint-order: stroke;
  }
</style>
