<script lang="ts">
  /**
   * Räumliches Bild der ebenen Welle: genau zwei Wellenlängen in echter
   * Parallelprojektion, dazu die Querebene bei x₀, in der E und H im Startbild
   * gleichzeitig am größten sind. Kamera 25° seitlich und 25° erhöht.
   */
  import { Plot, SERIES, measureText, plotFrame } from '$lib/components/plot';
  import Arrow from './Arrow.svelte';
  import SceneLabel from './SceneLabel.svelte';
  import { crestPhaseRad, fieldAt, isCircular, type Polarization } from './EmWaveModel';
  import { linePath, type Point } from './shapes';

  interface Props {
    width: number;
    /** Zeit in Perioden, 0 … 1 */
    time: number;
    polarization: Polarization;
    /** Beschriftung der Maßlinie, z. B. „λ = 3 m" */
    lengthLabel: string;
    /** Lage der Querebene in Wellenlängen */
    section: number;
  }

  let { width, time, polarization, lengthLabel, section }: Props = $props();

  /** Bildrichtungen der Achsen: nach rechts und nach unten */
  const VIEW = (25 * Math.PI) / 180;
  const EX: Point = [Math.cos(VIEW), Math.sin(VIEW) ** 2];
  const EY: Point = [0, -Math.cos(VIEW)];
  const EZ: Point = [-Math.sin(VIEW), Math.cos(VIEW) * Math.sin(VIEW)];
  const WAVES = 2;
  /** Ab λ/A = 2,9 faltet sich die H-Kurve im Bild; 4 hält Abstand. */
  const LENGTH_PER_AMPLITUDE = 4;
  const MAX_LENGTH = 470;
  const SAMPLES = 256;
  const PLANE = 1.12;
  const TAU = 2 * Math.PI;
  const FIELDS = [
    { id: 'h', color: SERIES[2], name: 'magnetisches Feld H' },
    { id: 'e', color: SERIES[1], name: 'elektrisches Feld E' }
  ] as const;

  const compact = $derived(width < 560);
  const margin = $derived(
    compact ? { left: 22, right: 24, top: 46, bottom: 32 } : { left: 50, right: 46, top: 54, bottom: 34 }
  );
  const length = $derived(
    Math.min(MAX_LENGTH, (width - margin.left - margin.right) / (WAVES * EX[0] + (2 / LENGTH_PER_AMPLITUDE) * -EZ[0]))
  );
  const amplitude = $derived(length / LENGTH_PER_AMPLITUDE);
  const height = $derived(Math.round(margin.top + margin.bottom + amplitude * (1 - EY[1]) + WAVES * length * EX[1]));
  const frame = $derived(plotFrame(width, { height, left: 0, right: 0, top: 0, bottom: 0 }));
  const origin = $derived<Point>([(width - WAVES * length * EX[0]) / 2, margin.top - amplitude * EY[1]]);

  /** Ort x in Wellenlängen, y nach oben und z zum Betrachter in Amplituden */
  const project = (x: number, y: number, z: number): Point => [
    origin[0] + x * length * EX[0] + amplitude * (y * EY[0] + z * EZ[0]),
    origin[1] + x * length * EX[1] + amplitude * (y * EY[1] + z * EZ[1])
  ];
  const vector = (x: number, id: 'e' | 'h', at = time) => {
    const field = fieldAt(TAU * (x - at), polarization);
    return id === 'e' ? { y: field.ey, z: field.ez } : { y: field.hy, z: field.hz };
  };

  /** Kurven und Feldpfeile nach Tiefe: 0 hinten, 1 in der Bildebene, 2 vorn */
  const layers = $derived.by(() => {
    const every = SAMPLES / WAVES / (compact ? 8 : 16);
    return [0, 1, 2].map((layer) =>
      FIELDS.map(({ id, color }) => {
        let curve = '';
        let stems = '';
        for (let i = 0; i <= SAMPLES; i++) {
          const x = (WAVES * i) / SAMPLES;
          const { y, z } = vector(x, id);
          if ((z < -0.02 ? 0 : z > 0.02 ? 2 : 1) !== layer) continue;
          const tip = project(x, y, z);
          if (i > 0) {
            const last = vector((WAVES * (i - 1)) / SAMPLES, id);
            curve += linePath([project((WAVES * (i - 1)) / SAMPLES, last.y, last.z), tip]);
          }
          if (i % every === 0) stems += linePath([project(x, 0, 0), tip]);
        }
        return { id, color, curve, stems };
      })
    );
  });

  const circular = $derived(isCircular(polarization));
  const planes = $derived(
    circular
      ? []
      : FIELDS.map(({ id, color }) => {
          const upright = (id === 'e') === (polarization === 'linear-v');
          const corners = upright
            ? [project(0, 1, 0), project(WAVES, 1, 0), project(WAVES, -1, 0), project(0, -1, 0)]
            : [project(0, 0, 1), project(WAVES, 0, 1), project(WAVES, 0, -1), project(0, 0, -1)];
          return { id, color, d: linePath(corners, true) };
        })
  );
  const sectionPlane = $derived(
    linePath(
      [
        [PLANE, PLANE],
        [PLANE, -PLANE],
        [-PLANE, -PLANE],
        [-PLANE, PLANE]
      ].map(([y, z]) => project(section, y, z)),
      true
    )
  );
  const axisStart = $derived(project(-0.05, 0, 0));
  const axisEnd = $derived.by((): Point => {
    const [x, y] = project(WAVES, 0, 0);
    const beyond = compact ? 14 : 26;
    return [x + beyond, y + (beyond * EX[1]) / EX[0]];
  });
  const sectionMark = $derived(project(section, -PLANE, PLANE));

  /** Erster Scheitel im Bild; Namen und Maßlinie wandern mit ihm */
  const crest = $derived((((time + crestPhaseRad(polarization) / TAU) % 1) + 1) % 1);
  const names = $derived(
    [0, 1].flatMap((wave) =>
      FIELDS.map(({ id, name }) => {
        const { y, z } = vector(crest, id);
        const [px, py] = project(crest + wave, y, z);
        const text = compact || wave ? id.toUpperCase() : name;
        const half = measureText(text, 13, 600) / 2 + 4;
        const beside = Math.abs(y) <= 0.5 && z < 0;
        return {
          key: `${id}${wave}`,
          text: beside ? id.toUpperCase() : text,
          x: beside ? px + 8 : Math.max(half, px),
          y: y > 0.5 ? py - 8 : beside ? py + 3 : py + 17,
          anchor: beside ? ('start' as const) : ('middle' as const)
        };
      })
    )
  );
  const ruler = $derived.by(() => {
    const lift = 1 + (compact ? 27 : 31) / -(amplitude * EY[1]);
    const from = project(crest, lift, 0);
    const to = project(crest + 1, lift, 0);
    const middle: Point = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
    const half = measureText(lengthLabel, 13, 600) / 2 + 7;
    const slope = EX[1] / EX[0];
    const tick = ([x, y]: Point) =>
      linePath([
        [x, y - 6],
        [x, y + 6]
      ]);
    return {
      middle,
      d:
        linePath([from, [middle[0] - half, middle[1] - half * slope]]) +
        linePath([[middle[0] + half, middle[1] + half * slope], to]) +
        tick(from) +
        tick(to)
    };
  });
</script>

<Plot {frame} aria-hidden="true">
  {#each planes as { id, color, d } (id)}<path {d} fill={color} opacity="0.07" />{/each}
  <path d={sectionPlane} class="section" />
  {#each layers as layer, i (i)}
    {#if i === 2}<Arrow from={axisStart} to={axisEnd} />{/if}
    {#each layer as { id, color, curve, stems } (id)}
      <path d={stems} stroke={color} opacity="0.55" fill="none" />
      <path d={curve} stroke={color} stroke-width="2" stroke-linecap="round" fill="none" />
    {/each}
  {/each}
  {#each FIELDS as { id, color } (id)}
    {@const { y, z } = vector(section, id)}
    <Arrow from={project(section, 0, 0)} to={project(section, y, z)} {color} width={3.5} head={10} />
  {/each}
  {#each names as { key, text, x, y, anchor } (key)}<SceneLabel {x} {y} {anchor} tone="title">{text}</SceneLabel>{/each}
  <path d={ruler.d} class="ruler" />
  <SceneLabel x={ruler.middle[0]} y={ruler.middle[1] + 4.5} anchor="middle" tone="title">{lengthLabel}</SceneLabel>
  <SceneLabel x={sectionMark[0] - 2} y={sectionMark[1] + 16} anchor="middle" tone="strong">x₀</SceneLabel>
  <SceneLabel x={Math.min(axisEnd[0] + 4, width - 4)} y={height - 9} anchor="end">
    {compact ? 'Ausbreitung' : 'Ausbreitung mit c, Richtung E × H'}
  </SceneLabel>
</Plot>

<style>
  .section {
    fill: var(--color-ink);
    fill-opacity: 0.04;
    stroke: var(--color-line-strong);
  }

  .ruler {
    fill: none;
    stroke: var(--color-ink);
  }
</style>
