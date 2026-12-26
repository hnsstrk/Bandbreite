<script lang="ts">
  /**
   * Elektromagnetische Welle: E und H stehen senkrecht aufeinander und senkrecht
   * zur Ausbreitung, und sie sind gleichzeitig am größten. Links das räumliche
   * Bild über zwei Wellenlängen, daneben die Querebene, darunter der Platz der
   * Frequenz im Spektrum. Gerechnet wird in EmWaveModel.ts.
   */
  import { scaleLog } from 'd3-scale';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import { AnimationLoop } from '$lib/components/knowledge/animationLoop.svelte';
  import { BandRow, Cursor, FrequencyAxis, Plot, plotFrame, shortFrequency, shortLength } from '$lib/components/plot';
  import Slider from '$lib/components/ui/Slider.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import { EM_BANDS } from '$lib/data/bands';
  import { formatFrequency, formatLocaleNumber, formatNumber, formatWavelength } from '$lib/utils/formatting';
  import { frequencyToWavelength } from '$lib/utils/calculations';
  import EmWaveCrossSection from './EmWaveCrossSection.svelte';
  import EmWaveScene from './EmWaveScene.svelte';
  import {
    EM_WAVE_LIMITS,
    POLARIZATION_LABELS,
    fieldAt,
    isIonizing,
    periodS,
    photonEnergyEv,
    type Polarization
  } from './EmWaveModel';

  /** Dauer einer Schwingung in der Animation (ms) */
  const CYCLE_MS = 4000;
  /** Querebene in Wellenlängen: Dort sind E und H im Startbild am größten. */
  const SECTION = 1.25;
  /** Ab dieser Bühnenbreite steht die Querebene neben dem räumlichen Bild. */
  const SIDE_BY_SIDE = 760;
  const SECTION_SIZE = 280;
  const { min, max } = EM_WAVE_LIMITS.frequencyHz;
  /** Querfeld-Stellen der Wertetabelle in Wellenlängen */
  const TABLE = [0, 0.25, 0.5, 0.75, 1];
  const SECOND_PREFIXES = [
    { factor: 1, unit: 's' },
    { factor: 1e-3, unit: 'ms' },
    { factor: 1e-6, unit: 'µs' },
    { factor: 1e-9, unit: 'ns' },
    { factor: 1e-12, unit: 'ps' },
    { factor: 1e-15, unit: 'fs' }
  ];

  /** Grobe Bereiche; die Radiowellen enden hier, wo die Mikrowellen beginnen. */
  const microwaveStart = EM_BANDS.find((band) => band.id === 'em-microwave')?.minHz ?? max;
  const REGIONS = EM_BANDS.map((band) => ({
    id: band.id,
    name: band.nameDE ?? band.name,
    from: band.minHz,
    to: band.id === 'em-radio' ? microwaveStart : band.maxHz
  }));

  let frequencyHz = $state<number>(EM_WAVE_LIMITS.frequencyHz.default);
  /** Auswahlfeld liefert einen String; die Umsetzung auf den Typ steht hier. */
  let polarizationValue = $state<string>('linear-v');
  const polarization = $derived(polarizationValue as Polarization);

  const loop = new AnimationLoop();
  loop.playing = false;
  $effect(() => loop.attach());
  /** Zeit in Perioden, 0 … 1 */
  const time = $derived((loop.elapsedMs % CYCLE_MS) / CYCLE_MS);

  function handleTimeChange(periods: number) {
    loop.playing = false;
    loop.elapsedMs = periods * CYCLE_MS;
  }

  const wavelength = $derived(frequencyToWavelength(frequencyHz));
  const photonEv = $derived(photonEnergyEv(frequencyHz));
  const ionizing = $derived(isIonizing(frequencyHz));

  let stripWidth = $state(900);
  const narrow = $derived(stripWidth < 560);
  const strip = $derived(
    plotFrame(stripWidth, { height: narrow ? 80 : 62, left: narrow ? 4 : 74, top: 0, bottom: narrow ? 52 : 34 })
  );
  const spectrum = $derived(scaleLog([min, max], [strip.left, strip.right]));

  /** Zeitdauer mit passender Vorsilbe, z. B. „10 ns". */
  function formatSeconds(seconds: number): string {
    const last = SECOND_PREFIXES[SECOND_PREFIXES.length - 1];
    const scale = SECOND_PREFIXES.find((entry) => seconds >= entry.factor * (1 - 1e-9)) ?? last;
    return `${formatNumber(seconds / scale.factor, 2)} ${scale.unit}`;
  }
  /** Photonenenergie in eV — über viele Dekaden nur mit Zehnerpotenz lesbar. */
  const photonLabel = $derived.by(() => {
    if (photonEv >= 0.001) return `${formatNumber(photonEv, 3)} eV`;
    const exponent = Math.floor(Math.log10(photonEv));
    return `${formatNumber(photonEv / 10 ** exponent, 2)} · 10${toSuperscript(exponent)} eV`;
  });
  const toSuperscript = (value: number) =>
    String(value).replace(/[-\d]/g, (char) => (char === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(char)]));
  /** Normierter Feldwert ohne „−0" */
  const share = (value: number) => formatLocaleNumber(Math.round(value * 100) / 100 + 0, { maxFrac: 2 });
</script>

<WidgetFrame
  title="E-Feld, H-Feld und Polarisation"
  description="Räumliches Bild einer ebenen Welle über zwei Wellenlängen. Elektrisches und magnetisches Feld stehen senkrecht aufeinander, sind an denselben Orten am größten und laufen gemeinsam in Ausbreitungsrichtung. Die Querebene zeigt beide Feldvektoren von der Antenne aus gesehen; rechtsdrehend heißt dort im Uhrzeigersinn."
  playable
  playing={loop.playing}
  reducedMotion={loop.reducedMotion}
  ontoggle={() => loop.toggle()}
  interactive
  footnote="Beide Felder sind auf gleiche Länge gezeichnet; H ist um den Feldwellenwiderstand Z₀ ≈ 377 Ω kleiner als E. Das Bild gilt weit weg von der Antenne. Drehsinn nach IEEE Std 145."
>
  {#snippet children(stageWidth)}
    {@const wide = stageWidth >= SIDE_BY_SIDE}
    {@const sceneWidth = wide ? stageWidth - 24 - SECTION_SIZE : Math.max(280, stageWidth - 16)}
    <div class="stage" class:stage--split={wide}>
      <EmWaveScene
        width={sceneWidth}
        {time}
        {polarization}
        section={SECTION}
        lengthLabel="λ = {shortLength(wavelength)}"
      />
      <EmWaveCrossSection
        width={wide ? SECTION_SIZE : sceneWidth}
        height={wide ? SECTION_SIZE + 40 : 270}
        thetaRad={2 * Math.PI * (SECTION - time)}
        {polarization}
      />
    </div>
    <Plot frame={strip} bind:width={stripWidth}>
      <BandRow bands={REGIONS} scale={spectrum} y={0} label={narrow ? '' : 'Spektrum'} active={frequencyHz} />
      <FrequencyAxis scale={spectrum} grid={false} />
      <Cursor scale={spectrum} bind:value={frequencyHz} label="Frequenz" format={shortFrequency} top={0} />
    </Plot>
  {/snippet}

  {#snippet dataTable()}
    <table>
      <caption>Felder entlang der Ausbreitung zum Zeitpunkt 0, auf den Scheitelwert bezogen</caption>
      <thead>
        <tr>
          <th scope="col">Ort x</th>
          <th scope="col">E senkrecht</th>
          <th scope="col">E waagerecht</th>
          <th scope="col">H senkrecht</th>
          <th scope="col">H waagerecht</th>
        </tr>
      </thead>
      <tbody>
        {#each TABLE as x (x)}
          {@const field = fieldAt(2 * Math.PI * x, polarization)}
          <tr>
            <th scope="row"
              >{x === 0 ? '0' : `${formatLocaleNumber(x, { maxFrac: 2 })} λ = ${shortLength(x * wavelength)}`}</th
            >
            <td>{share(field.ey)}</td>
            <td>{share(field.ez)}</td>
            <td>{share(field.hy)}</td>
            <td>{share(field.hz)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Slider
      label="Frequenz f"
      bind:value={frequencyHz}
      {min}
      {max}
      scale="log"
      format={(v) => formatFrequency(v, 2)}
      unitSymbol="Hz"
    />
    <Slider
      label="Zeitpunkt"
      value={time}
      min={0}
      max={1}
      step={0.01}
      format={(v) => `${formatNumber(v, 2)} T`}
      onchange={handleTimeChange}
    />
    <Select
      label="Polarisation"
      bind:value={polarizationValue}
      options={Object.entries(POLARIZATION_LABELS).map(([value, label]) => ({ value, label }))}
    />
  {/snippet}

  {#snippet results()}
    <ResultCard label="Wellenlänge λ = c/f" value={formatWavelength(wavelength, 3)} emphasis="hero" copyable={false} />
    <ResultCard label="Periodendauer T = 1/f" value={formatSeconds(periodS(frequencyHz))} copyable={false} />
    <ResultCard
      label="Photonenenergie E = h·f"
      value={photonLabel}
      hint={ionizing ? 'ionisierend (λ < 100 nm)' : 'nicht ionisierend'}
      copyable={false}
    />
  {/snippet}
</WidgetFrame>

<style>
  .stage {
    display: grid;
    gap: 0.5rem 1.5rem;
    align-items: center;
    margin-bottom: 0.75rem;
  }

  .stage--split {
    grid-template-columns: minmax(0, 1fr) 280px;
  }
</style>
