<script lang="ts">
  /**
   * Sekundärradar: oben der Weg von Abfrage und Antwort über der Zeit, darunter
   * zwei maßstäbliche Lupen auf die Impulse. Modus A verschlüsselt den Squawk,
   * Modus C die Druckhöhe, Modus S sendet Bitfelder.
   * Rechnung und alle Zahlenwerte in SsrModel.ts (ICAO Annex 10 Vol. IV).
   */
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { AnimationLoop } from '$lib/components/knowledge/animationLoop.svelte';
  import Slider from '$lib/components/ui/Slider.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import { DISTANCE_FACTORS } from '$lib/data/units';
  import { formatDistance, formatLocaleNumber, formatNumber } from '$lib/utils/formatting';
  import { DF5_FIELDS } from './ModeSFrameModel';
  import ModeSFramePlot from './ModeSFramePlot.svelte';
  import SsrCodePicker from './SsrCodePicker.svelte';
  import SsrInterrogationPlot from './SsrInterrogationPlot.svelte';
  import SsrPathPlot from './SsrPathPlot.svelte';
  import SsrReplyPlot from './SsrReplyPlot.svelte';
  import {
    altitudeReplyPulses,
    computeSsrTiming,
    interrogationPulses,
    interrogationSpacingUs,
    replyPulses,
    squawkDigits,
    ALTITUDE_LIMITS_FT,
    ALTITUDE_REFERENCE_HPA,
    ALTITUDE_STEP_FT,
    DEFAULT_SQUAWK,
    MODE_S_ADDRESS_BITS,
    MODE_S_REPLY_BITS,
    SQUAWK_CODE_COUNT,
    SQUAWK_PRESETS,
    SSR_INTERROGATION_HZ,
    SSR_MODES,
    SSR_REPLY_HZ,
    type SsrMode
  } from './SsrModel';

  /** Entfernungsbereich in km */
  const RANGE_KM = { min: 5, max: 400, default: 100 };
  /** Reiseflughöhe als Startwert in Fuß */
  const DEFAULT_ALTITUDE_FT = 35_000;
  /** Dauer eines Umlaufs in ms */
  const SWEEP_MS = 5000;
  /** Startbild: Die Abfrage ist unterwegs nach oben. */
  const START_PROGRESS = 0.3;
  /** Ab dieser Bühnenbreite stehen beide Lupen nebeneinander. */
  const SIDE_BY_SIDE = 900;

  let modeId = $state<string>('a');
  let rangeKm = $state<number>(RANGE_KM.default);
  let squawk = $state<string>(DEFAULT_SQUAWK);
  let altitudeFt = $state<number>(DEFAULT_ALTITUDE_FT);

  const loop = new AnimationLoop();
  loop.playing = false;
  loop.elapsedMs = START_PROGRESS * SWEEP_MS;
  $effect(() => loop.attach());

  const mode = $derived(modeId as SsrMode);
  const timing = $derived(computeSsrTiming(rangeKm * 1000, mode));
  const txPulses = $derived(interrogationPulses(mode));
  const rxPulses = $derived(mode === 'c' ? altitudeReplyPulses(altitudeFt) : replyPulses(squawk));
  const digits = $derived(squawkDigits(squawk));
  const modeOptions = SSR_MODES.map((entry) => ({ value: entry.id, label: entry.label }));
  const modeInfo = $derived(SSR_MODES.find((entry) => entry.id === mode) ?? SSR_MODES[0]);
  /** Kennfrequenzen ohne Tausenderpunkt, wie im Flugfunk üblich */
  const uplink = `${SSR_INTERROGATION_HZ / 1e6} MHz`;
  const downlink = `${SSR_REPLY_HZ / 1e6} MHz`;
  const reference = $derived(mode === 's' ? 'Phasenumkehr' : 'P3');
  const feet = (value: number) => `${formatLocaleNumber(value)} ft`;
  const meters = (value: number) => `${formatLocaleNumber(value * DISTANCE_FACTORS.ft)} m`;
  const answer = $derived.by(() => {
    if (mode === 'c')
      return {
        label: 'Antwort: Druckhöhe',
        value: feet(altitudeFt),
        secondary: `= ${meters(altitudeFt)}`,
        hint: `bezogen auf ${formatLocaleNumber(ALTITUDE_REFERENCE_HPA, { maxFrac: 2 })} hPa`
      };
    if (mode === 's')
      return {
        label: 'Adresse des Luftfahrzeugs',
        value: `${MODE_S_ADDRESS_BITS} Bit`,
        secondary: 'weltweit eindeutig',
        hint: 'nur das angesprochene Luftfahrzeug antwortet'
      };
    return {
      label: 'Antwort: Squawk',
      value: squawk,
      secondary: SQUAWK_PRESETS.find((preset) => preset.code === squawk)?.meaningDE,
      hint: `einer von ${formatLocaleNumber(SQUAWK_CODE_COUNT)} Codes`
    };
  });
</script>

<WidgetFrame
  title="Sekundärradar: Abfrage und Antwort"
  description="Oben das Weg-Zeit-Bild: Die Abfrage läuft auf 1030 Megahertz zum Luftfahrzeug, der Transponder wartet, die Antwort läuft auf 1090 Megahertz zurück. Darunter zwei Ausschnitte im Maßstab von Mikrosekunden: die Impulse der Abfrage und die Impulse der Antwort mit ihrer Entschlüsselung."
  playable
  playing={loop.playing}
  reducedMotion={loop.reducedMotion}
  ontoggle={() => loop.toggle()}
  stacked
  footnote="Die Antwort ist eine eigene Aussendung und kein Echo. Deshalb sinkt die Leistung je Richtung nur mit 1/R² statt mit 1/R⁴ wie beim Primärradar. Quelle: ICAO Annex 10 Vol. IV, Kap. 3."
>
  {#snippet children(stageWidth)}
    <div class="stage" class:stage--split={stageWidth >= SIDE_BY_SIDE}>
      <div class="path">
        <SsrPathPlot
          {rangeKm}
          {timing}
          {uplink}
          {downlink}
          {reference}
          progress={(loop.elapsedMs % SWEEP_MS) / SWEEP_MS}
        />
      </div>
      <SsrInterrogationPlot {mode} frequency={uplink} />
      {#if mode === 's'}
        <ModeSFramePlot fields={DF5_FIELDS} title="Antwort auf {downlink}: Beispiel DF5, Kennung" />
      {:else}
        <SsrReplyPlot {mode} {squawk} {altitudeFt} frequency={downlink} />
      {/if}
    </div>
  {/snippet}

  {#snippet dataTable()}
    <table>
      <caption>Aktuelle Werte des Sekundärradar-Widgets</caption>
      <tbody>
        <tr><th scope="row">Modus</th><td>{modeInfo.label} — {modeInfo.purposeDE}</td></tr>
        <tr><th scope="row">Abfrage</th><td>{uplink}, Impulse {txPulses.map((p) => p.label).join(', ')}</td></tr>
        <tr><th scope="row">Antwort</th><td>{downlink}</td></tr>
        <tr><th scope="row">Entfernung</th><td>{formatDistance(rangeKm * 1000, 0)}</td></tr>
        <tr><th scope="row">Laufzeit hin und zurück</th><td>{formatNumber(timing.roundTripUs, 1)} µs</td></tr>
        <tr><th scope="row">Abfrage bis Antwortbeginn</th><td>{formatNumber(timing.totalUs, 1)} µs</td></tr>
        <tr><th scope="row">Pause im Transponder</th><td>{formatNumber(timing.transponderDelayUs, 0)} µs</td></tr>
        {#if mode !== 's'}
          {#if mode === 'a'}
            <tr>
              <th scope="row">Squawk</th>
              <td>{squawk} (A={digits.A}, B={digits.B}, C={digits.C}, D={digits.D})</td>
            </tr>
          {:else}
            <tr><th scope="row">Druckhöhe</th><td>{feet(altitudeFt)} ({meters(altitudeFt)})</td></tr>
          {/if}
          <tr>
            <th scope="row">Gesetzte Informationsimpulse</th>
            <td
              >{rxPulses
                .filter((p) => p.kind === 'data' && p.active)
                .map((p) => p.label)
                .join(', ') || 'keine'}</td
            >
          </tr>
        {:else}
          <tr><th scope="row">Adressierung</th><td>{MODE_S_ADDRESS_BITS}-Bit-Adresse, selektive Abfrage</td></tr>
        {/if}
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Select label="Abfragemodus" bind:value={modeId} options={modeOptions} />
    <Slider
      label="Entfernung zum Luftfahrzeug"
      bind:value={rangeKm}
      min={RANGE_KM.min}
      max={RANGE_KM.max}
      step={1}
      format={(v) => formatDistance(v * 1000, 0)}
      unitSymbol="km"
    />
    {#if mode === 'a'}
      <SsrCodePicker bind:code={squawk} />
    {:else if mode === 'c'}
      <Slider
        label="Druckhöhe"
        bind:value={altitudeFt}
        min={ALTITUDE_LIMITS_FT.min}
        max={ALTITUDE_LIMITS_FT.max}
        step={ALTITUDE_STEP_FT}
        format={feet}
        unitSymbol="ft"
      />
    {/if}
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Abfrage bis Antwort"
      value={formatNumber(timing.totalUs, 1)}
      unit="µs"
      secondary="{formatNumber(timing.roundTripUs, 1)} µs Weg + {timing.transponderDelayUs} µs Pause"
      hint="gezählt ab {mode === 's' ? 'der Phasenumkehr in P6' : 'der Vorderflanke von P3'}"
      emphasis="hero"
      copyable={false}
    />
    <ResultCard
      label="Frage: {modeInfo.label}"
      value={mode === 's' ? `${MODE_S_REPLY_BITS.kurz} Bit` : `${interrogationSpacingUs(mode)} µs`}
      hint={mode === 's' ? 'stehen im Datenimpuls P6' : 'Abstand von P1 zu P3 nennt die Frage'}
      copyable={false}
    />
    <ResultCard {...answer} copyable={false} />
    <ResultCard
      label="Höchste Abfragerate"
      value={formatLocaleNumber(timing.maxInterrogationRateHz)}
      unit="je Sekunde"
      hint="bis sich Antworten überlappen"
      copyable={false}
    />
  {/snippet}
</WidgetFrame>

<style>
  .stage {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.5rem 2rem;
    align-items: start;
  }

  .stage--split {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }

  .stage--split .path {
    grid-column: 1 / -1;
  }
</style>
