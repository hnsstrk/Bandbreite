<script lang="ts">
  /**
   * Drei Ausbreitungswege nebeneinander, jeder mit eigenem Maßstab, darunter
   * die Frequenzbereiche auf einer gemeinsamen Achse. Was die eingestellte
   * Frequenz nicht trägt, tritt zurück.
   */
  import { scaleLinear, scaleLog } from 'd3-scale';
  import {
    Axis,
    Cursor,
    FrequencyAxis,
    INITIAL_WIDTH,
    Plot,
    measureText,
    plotFrame,
    shortFrequency,
    shortNumber
  } from '$lib/components/plot';
  import {
    PROPAGATION_GROUND_WAVE,
    PROPAGATION_LINE_OF_SIGHT,
    PROPAGATION_SKY_WAVE,
    PROPAGATION_SPORADIC_E
  } from '$lib/data/propagation';
  import type { PropagationScene } from '$lib/components/widgets/PropagationModel';
  import { formatFixed } from '$lib/utils/formatting';
  import SkyWaveScene from './SkyWaveScene.svelte';
  import { earthDropM } from './terrain';
  import type { IonosphereState } from './skyWaveRays';

  interface Props {
    frequencyHz: number;
    range: { min: number; max: number };
    txHeightM: number;
    rxHeightM: number;
    scene: PropagationScene;
    ionosphere: IonosphereState;
  }

  let { frequencyHz = $bindable(), range, txHeightM, rxHeightM, scene, ionosphere }: Props = $props();

  const GROUND_SPAN_KM = 350;
  /** Höhe des Keils am Sender in px */
  const WEDGE = 96;
  const ROW = 26;
  const BAR = 16;
  const SOIL = 14;
  /** Schmalere Balken tragen ihren Zusatz daneben. */
  const MIN_NOTE = 44;
  /**
   * Nachts trägt die Raumwelle auch auf Mittelwelle.
   * Quelle: ITU-R P.1147-4, Geltungsbereich 150 bis 1700 kHz
   */
  const NIGHT_SKY_WAVE_HZ = { min: 150e3, max: 1.7e6 };

  const ROWS = [
    {
      name: 'Bodenwelle',
      color: 'var(--color-ground-wave)',
      main: PROPAGATION_GROUND_WAVE.frequencyRangeHz
    },
    {
      name: 'Raumwelle',
      color: 'var(--color-sky-wave)',
      main: PROPAGATION_SKY_WAVE.frequencyRangeHz,
      rare: { ...NIGHT_SKY_WAVE_HZ, note: 'nachts' }
    },
    {
      name: 'Sichtverbindung',
      color: 'var(--color-line-of-sight)',
      main: PROPAGATION_LINE_OF_SIGHT.frequencyRangeHz
    },
    {
      name: 'Sporadische E',
      color: 'var(--color-sky-wave)',
      rare: { ...PROPAGATION_SPORADIC_E.frequencyRangeHz, note: 'selten' }
    }
  ];

  let groundWidth = $state(INITIAL_WIDTH / 3);
  let sightWidth = $state(INITIAL_WIDTH / 3);
  let bandWidth = $state(INITIAL_WIDTH);

  const margin = { height: 210, top: 28, bottom: 34, left: 16, right: 16 };
  const ground = $derived(plotFrame(groundWidth, margin));
  const gx = $derived(scaleLinear([0, GROUND_SPAN_KM], [ground.left, ground.right]));
  const soil = $derived(ground.bottom - SOIL);
  /** Reichweite am Ende der Bodenwelle; reicht rechts der Platz nicht, steht sie über dem Keil. */
  const groundName = $derived.by(() => {
    const text = `Faustregel: rund ${shortNumber(scene.groundWaveRangeKm, 2)} km`;
    const tip = gx(scene.groundWaveRangeKm);
    const x = Math.min(tip + 8, ground.right - measureText(text, 12, 600));
    const wedge = WEDGE * Math.max(0, 1 - (x - gx(0)) / (tip - gx(0)));
    return { text, x, y: soil - wedge - 8 };
  });

  const sight = $derived(plotFrame(sightWidth, margin));
  const sx = $derived(scaleLinear([0, scene.losMaxKm], [sight.left, sight.right]));
  /** Höhen in m unter der Sichtlinie; die Erde berührt sie im Horizont. */
  const sy = $derived(scaleLinear([-Math.max(txHeightM, rxHeightM), 0], [sight.bottom - 24, sight.top + 40]));
  const surface = $derived((atKm: number) => sy(-earthDropM((atKm - scene.horizonTxKm) * 1000)));
  const sightEarth = $derived.by(() => {
    const top = Array.from({ length: 41 }, (_, i) => (i / 40) * scene.losMaxKm)
      .map((km) => `L${sx(km).toFixed(1)} ${surface(km).toFixed(1)}`)
      .join('');
    return `M${sx(0)} ${sight.bottom}${top}L${sx(scene.losMaxKm)} ${sight.bottom}Z`;
  });

  const band = $derived(
    plotFrame(bandWidth, {
      height: 28 + ROWS.length * ROW + 40,
      top: 28,
      bottom: 40,
      left: 112,
      right: 12
    })
  );
  const bx = $derived(scaleLog([range.min, range.max], [band.left, band.right]));
  const span = $derived((hz: { min: number; max: number }) => {
    const from = bx(Math.max(hz.min, range.min));
    return { x: from, width: bx(Math.min(hz.max, range.max)) - from };
  });
  const kilometers = (km: number) => (km === 0 ? '0' : `${shortNumber(km)} km`);
</script>

<div class="cuts">
  <figure class:off={scene.mode !== 'bodenwelle'}>
    <figcaption>
      <b>Bodenwelle</b> folgt der Erde, Reichweite nur nach Faustregel
    </figcaption>
    <Plot frame={ground} bind:width={groundWidth}>
      <rect x={gx(0)} y={soil} width={gx(GROUND_SPAN_KM) - gx(0)} height={SOIL} class="earth" />
      <path d="M{gx(0)} {soil}H{gx(scene.groundWaveRangeKm)}L{gx(0)} {soil - WEDGE}Z" class="ground-wave" />
      <line x1={gx(0)} x2={gx(0)} y1={soil} y2={soil - 106} class="mast" />
      <text x={groundName.x} y={groundName.y}>{groundName.text}</text>
      <Axis scale={gx} side="bottom" format={kilometers} values={[0, 100, 200, 300]} grid={false} />
    </Plot>
  </figure>

  <figure class:off={scene.mode !== 'raumwelle'}>
    <figcaption>
      <b>Raumwelle</b> kehrt an der Ionosphäre um und springt über Tausende km
    </figcaption>
    <SkyWaveScene frequencyMHz={frequencyHz / 1e6} elevationDeg={10} {ionosphere} small />
  </figure>

  <figure class:off={scene.mode !== 'sichtlinie'}>
    <figcaption>
      <b>Sichtverbindung</b> endet am Horizont, hier nach {formatFixed(scene.losMaxKm, 0)} km
    </figcaption>
    <Plot frame={sight} bind:width={sightWidth}>
      <path d={sightEarth} class="earth" />
      {#each [0, scene.losMaxKm] as km (km)}
        <line x1={sx(km)} x2={sx(km)} y1={surface(km)} y2={sy(0)} class="mast" />
      {/each}
      <line x1={sx(0)} x2={sx(scene.losMaxKm)} y1={sy(0)} y2={sy(0)} class="sight" />
      <text x={sx(0)} y={sy(0) - 10}>{shortNumber(txHeightM)} m hoch</text>
      <text x={sx(scene.losMaxKm)} y={sy(0) - 10} text-anchor="end">
        {shortNumber(rxHeightM)} m hoch
      </text>
      <Axis scale={sx} side="bottom" format={kilometers} grid={false} />
    </Plot>
  </figure>
</div>

<Plot frame={band} bind:width={bandWidth}>
  <FrequencyAxis scale={bx} />
  {#each ROWS as row, i (row.name)}
    {@const y = band.top + i * ROW + 5}
    <text x={band.left - 10} y={y + 12} text-anchor="end" class="strong">{row.name}</text>
    {#if row.main}<rect {...span(row.main)} {y} height={BAR} fill={row.color} />{/if}
    {#if row.rare}
      {@const box = span(row.rare)}
      <rect {...box} {y} height={BAR} class="rare" stroke={row.color} />
      {@const inside = box.width > MIN_NOTE}
      <text
        x={inside ? box.x + box.width / 2 : box.x + box.width + 6}
        y={y + 12}
        text-anchor={inside ? 'middle' : 'start'}>{row.rare.note}</text
      >
    {/if}
  {/each}
  <Cursor scale={bx} bind:value={frequencyHz} label="Frequenz" format={(hz) => shortFrequency(hz)} />
</Plot>

<style>
  .cuts {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem 1.5rem;
    margin-bottom: 1rem;
  }

  @media (min-width: 900px) {
    .cuts {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  figure {
    min-width: 0;
    margin: 0;
  }

  figcaption {
    font-size: var(--font-size-sm);
    line-height: 1.25rem;
    color: var(--color-ink-muted);
  }

  b {
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
  }

  .off :global(svg) {
    filter: grayscale(1);
    opacity: 0.65;
  }

  .earth {
    fill: var(--color-band);
    stroke: var(--color-ink);
  }

  .ground-wave {
    fill: var(--color-ground-wave);
  }

  .sight {
    stroke: var(--color-line-of-sight);
    stroke-width: 3;
  }

  .mast {
    stroke: var(--color-ink);
    stroke-width: 3;
  }

  .rare {
    fill: none;
    stroke-width: 1.5;
    stroke-dasharray: 4 3;
  }

  text {
    font-size: 12px;
    fill: var(--color-ink-muted);
  }

  .strong {
    font-weight: 600;
    fill: var(--color-ink);
  }
</style>
