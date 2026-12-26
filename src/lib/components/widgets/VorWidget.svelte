<script lang="ts">
  /**
   * VOR: Das umlaufende Richtdiagramm streift das Luftfahrzeug später als Nord.
   * Diese Verspätung ist die Phasendifferenz und damit der Radial. Daneben die
   * Kursablageanzeige mit TO/FROM. Rechnung in VorModel.ts (ICAO Annex 10 Vol. I).
   */
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { AnimationLoop } from '$lib/components/knowledge/animationLoop.svelte';
  import Slider from '$lib/components/ui/Slider.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import { formatAngle, formatFrequency, formatNumber } from '$lib/utils/formatting';
  import VorIndicator from './VorIndicator.svelte';
  import VorRose from './VorRose.svelte';
  import VorSignals from './VorSignals.svelte';
  import {
    bearingToStation,
    vorIndication,
    VOR_DEGREES_PER_DOT,
    VOR_FULL_SCALE_DEG,
    VOR_ROTATION_HZ,
    VOR_SUBCARRIER_HZ
  } from './VorModel';

  /** Eine Umdrehung in Millisekunden — stark verlangsamt gegenüber 30 Hz */
  const TURN_MS = 6000;
  const DEFAULT_RADIAL_DEG = 60;
  /** Ab dieser Bühnenbreite stehen alle drei Bilder nebeneinander. */
  const SIDE_BY_SIDE = 900;
  /** Darunter steht alles untereinander, darüber die Rose neben der Anzeige. */
  const PAIR = 560;
  const ROSE_WIDTH = 320;
  const INDICATOR_WIDTH = 200;

  let radialDeg = $state(DEFAULT_RADIAL_DEG);
  let obsDeg = $state(60);

  const loop = new AnimationLoop();
  loop.playing = false;
  /** Startbild: Die Keule zeigt gerade auf das Luftfahrzeug. */
  loop.elapsedMs = (DEFAULT_RADIAL_DEG / 360) * TURN_MS;
  $effect(() => loop.attach());

  const indication = $derived(vorIndication(radialDeg, obsDeg));
  /** Richtung der Keule in Grad, 0 = magnetisch Nord */
  const beamDeg = $derived(((loop.elapsedMs % TURN_MS) / TURN_MS) * 360);
  function handleBeamChange(deg: number) {
    loop.playing = false;
    loop.elapsedMs = (Math.min(deg, 359.9) / 360) * TURN_MS;
  }
  const side = $derived(
    Math.abs(indication.deviationDeg) < 0.05
      ? 'auf dem Kurs'
      : `${formatAngle(Math.abs(indication.deviationDeg), 0)} ${indication.deviationDeg > 0 ? 'rechts' : 'links'} vom Kurs`
  );
</script>

<WidgetFrame
  title="VOR: Radial aus dem Phasenvergleich"
  description="Links die Kompassrose: Um das Funkfeuer dreht sich ein Richtdiagramm, das Luftfahrzeug steht auf seinem Radial. In der Mitte zwei Schwingungen: Das Referenzsignal hat sein Maximum, wenn die Keule nach Norden zeigt, das veränderliche Signal, wenn sie auf das Luftfahrzeug zeigt. Der Abstand der Maxima ist der Radial. Rechts die Kursablageanzeige mit TO oder FROM."
  playable
  playing={loop.playing}
  reducedMotion={loop.reducedMotion}
  ontoggle={() => loop.toggle()}
  interactive
  footnote="Stark verlangsamt: real {VOR_ROTATION_HZ} Umdrehungen je Sekunde. Das Referenzsignal liegt frequenzmoduliert auf einem Hilfsträger von {formatFrequency(
    VOR_SUBCARRIER_HZ,
    2
  )}. Vollausschlag der Anzeige ab {VOR_FULL_SCALE_DEG}°, ein Punkt {VOR_DEGREES_PER_DOT}°. Quellen: ICAO Annex 10 Vol. I, §3.3; FAA-H-8083-15B, S. 9-11."
>
  {#snippet children(stageWidth)}
    {@const wide = stageWidth >= SIDE_BY_SIDE}
    {@const usable = Math.max(280, stageWidth - 24)}
    <div class="stage" class:stage--pair={!wide && stageWidth >= PAIR} class:stage--split={wide}>
      <div class="rose">
        <VorRose width={wide ? ROSE_WIDTH : Math.min(usable, ROSE_WIDTH)} {radialDeg} {obsDeg} {beamDeg} />
      </div>
      <div class="signals"><VorSignals {radialDeg} {beamDeg} onchange={handleBeamChange} /></div>
      <div class="indicator"><VorIndicator width={INDICATOR_WIDTH} {indication} {obsDeg} /></div>
    </div>
  {/snippet}

  {#snippet dataTable()}
    <table>
      <caption>Aktuelle Anzeige des VOR-Empfängers</caption>
      <tbody>
        <tr><th scope="row">Radial (Standlinie vom Funkfeuer)</th><td>{formatAngle(indication.radialDeg, 0)}</td></tr>
        <tr
          ><th scope="row">Richtung zum Funkfeuer</th><td>{formatAngle(bearingToStation(indication.radialDeg), 0)}</td
          ></tr
        >
        <tr><th scope="row">Eingestellter Kurs (OBS)</th><td>{formatAngle(obsDeg, 0)}</td></tr>
        <tr><th scope="row">Kennung</th><td>{indication.flag}</td></tr>
        <tr><th scope="row">Kursablage</th><td>{formatAngle(indication.deviationDeg, 1)}</td></tr>
        <tr><th scope="row">Ausschlag in Punkten</th><td>{formatNumber(indication.dots, 1)}</td></tr>
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Slider
      label="Radial des Luftfahrzeugs"
      bind:value={radialDeg}
      min={0}
      max={359}
      step={1}
      format={(v) => formatAngle(v, 0)}
      unitSymbol="Grad"
    />
    <Slider
      label="Eingestellter Kurs (OBS)"
      bind:value={obsDeg}
      min={0}
      max={359}
      step={1}
      format={(v) => formatAngle(v, 0)}
      unitSymbol="Grad"
    />
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Radial = Phasendifferenz"
      value={formatAngle(indication.radialDeg, 0)}
      hint="zum Funkfeuer {formatAngle(bearingToStation(indication.radialDeg), 0)}"
      emphasis="hero"
      copyable={false}
    />
    <ResultCard
      label="Anzeige"
      value={indication.flag}
      secondary={side}
      hint="{formatNumber(Math.abs(indication.dots), 1)} Punkte{indication.fullScale ? ', Vollausschlag' : ''}"
      copyable={false}
    />
    <ResultCard
      label="Eingestellter Kurs"
      value={formatAngle(obsDeg, 0)}
      hint="ändert nur die Anzeige, nicht den Radial"
      copyable={false}
    />
  {/snippet}
</WidgetFrame>

<style>
  .stage {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
    align-items: center;
    gap: 1rem 2rem;
  }

  .signals {
    width: 100%;
    min-width: 0;
  }

  .stage--pair {
    grid-template-columns: 1fr 1fr;
  }

  .stage--pair .signals {
    grid-column: 1 / -1;
    order: 1;
  }

  .stage--split {
    grid-template-columns: 320px minmax(0, 1fr) 200px;
  }
</style>
