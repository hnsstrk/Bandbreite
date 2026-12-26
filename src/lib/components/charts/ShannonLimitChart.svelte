<script lang="ts">
  /**
   * Shannon-Grenze über dem Störabstand. Jede Modulation ist ein Punkt: so viel
   * Bit je Symbol bei so viel Störabstand. Der waagerechte Abstand zur Kurve
   * zeigt, wie viel die gewählte Modulation verschenkt.
   */
  import { scaleLinear } from 'd3-scale';
  import {
    Axis,
    Cursor,
    Dimension,
    INITIAL_WIDTH,
    MARKER,
    Marks,
    Plot,
    REST,
    SERIES,
    Series,
    measureText,
    plotFrame,
    shortNumber,
    type Mark
  } from '$lib/components/plot';
  import {
    CHART_EFFICIENCY_MAX,
    SHANNON_CURVE,
    SNR_MAX_DB,
    SNR_MIN_DB,
    achievableModulation,
    shannonLimitDb
  } from '$lib/components/calculators/channelCapacity.svelte';
  import { MODULATION_SCHEMES, type ModulationScheme } from '$lib/data/constants';
  import { formatFixed, formatPowerDb } from '$lib/utils/formatting';
  import { roundToStep } from '$lib/components/ui/numberInputLogic.svelte';
  import ChartFrame from './ChartFrame.svelte';

  interface Props {
    snrDb: number;
    /** Spektrale Effizienz an der Grenze in bit/s/Hz */
    spectralEfficiency: number;
    onsnrchange: (snrDb: number) => void;
  }

  let { snrDb, spectralEfficiency, onsnrchange }: Props = $props();

  const SNR_STEP_DB = 0.5;

  let width = $state(INITIAL_WIDTH);
  /** Punkte, deren Name keinen Platz fand */
  let unnamed = $state(0);
  const frame = $derived(plotFrame(width, { left: 40, bottom: 52 }));
  const x = $derived(scaleLinear([SNR_MIN_DB, SNR_MAX_DB], [frame.left, frame.right]));
  const y = $derived(scaleLinear([0, CHART_EFFICIENCY_MAX], [frame.bottom, frame.top]));
  const curve = SHANNON_CURVE.map((point) => ({ x: point.snr, y: point.capacity }));

  const possible = $derived(
    `M${curve.map((point) => `${x(point.x).toFixed(1)},${y(point.y).toFixed(1)}`).join('L')}V${frame.bottom}H${frame.left}Z`
  );

  /** Beste Modulation, die der Störabstand trägt; darunter die einfachste */
  const chosen = $derived(achievableModulation(snrDb) ?? MODULATION_SCHEMES[0]);
  const gapDb = $derived(chosen.requiredSnrDb - shannonLimitDb(chosen.bitsPerSymbol));
  const isReached = (scheme: ModulationScheme) => snrDb >= scheme.requiredSnrDb;

  /** Name und Abstand stehen in der freien Fläche links der Kurve, bei Enge nur die Zahl. */
  const gap = $derived.by(() => {
    const end = x(shannonLimitDb(chosen.bitsPerSymbol)) - 8;
    const baseline = y(chosen.bitsPerSymbol) + 4;
    const short = `${chosen.name}: ${formatPowerDb(gapDb)}`;
    const fitting = [`${short} bis zur Grenze`, short].find(
      (text) => measureText(text, 12, 500) <= end - frame.left - 4
    );
    const text = fitting ?? formatPowerDb(gapDb);
    const box = { x0: end - measureText(text, 12, 500), x1: end, y0: baseline - 12, y1: baseline + 4 };
    return { end, baseline, text, box, named: fitting !== undefined };
  });

  const marks = $derived<Mark[]>([
    {
      id: 'grenze',
      x: x(snrDb),
      y: y(spectralEfficiency),
      text: `höchstens ${formatFixed(spectralEfficiency, 2)}`,
      color: MARKER,
      r: 5,
      priority: 2
    },
    ...MODULATION_SCHEMES.filter((scheme) => scheme !== chosen || !gap.named).map((scheme) => ({
      id: scheme.name,
      x: x(scheme.requiredSnrDb),
      y: y(scheme.bitsPerSymbol),
      text: scheme.name,
      color: isReached(scheme) ? SERIES[0] : REST,
      hollow: !isReached(scheme),
      priority: scheme === chosen ? 1 : 0
    }))
  ]);
</script>

<ChartFrame
  interactive
  description="Spektrale Effizienz über dem Störabstand. Bei {formatPowerDb(snrDb)} sind höchstens {formatFixed(
    spectralEfficiency,
    2
  )} bit/s/Hz möglich. {chosen.name} braucht {formatPowerDb(chosen.requiredSnrDb)}, das sind {formatPowerDb(
    gapDb
  )} mehr als die Grenze."
  footnote="Punkte: Störabstand je Symbol für eine Bitfehlerrate von 10⁻³ ohne Fehlerschutz. Gefüllt heißt erreichbar. Die Maßlinie zeigt, wie weit die beste erreichbare Modulation von der Grenze entfernt ist. Fehlerschutz verkürzt den Abstand.{unnamed >
  0
    ? ` Ohne Namen: ${unnamed}, siehe Tabelle unten.`
    : ''}"
>
  <Plot {frame} bind:width>
    <path d={possible} class="possible" />
    <Axis scale={y} side="left" format={shortNumber} title="bit/s je Hz" />
    <Axis scale={x} side="bottom" format={(db) => formatPowerDb(db, 0)} title="Störabstand" grid={false} />
    <Series {x} {y} lines={[{ id: 'shannon', points: curve, color: 'var(--color-ink)' }]} />
    <text x={x(0)} y={y(CHART_EFFICIENCY_MAX * 0.78)} text-anchor="middle" class="impossible">nicht möglich</text>
    <Cursor
      scale={x}
      value={snrDb}
      label="Störabstand"
      format={(db) => formatPowerDb(db)}
      snap={(db) => roundToStep(db, SNR_STEP_DB, SNR_MIN_DB)}
      onchange={onsnrchange}
    />
    <Dimension
      from={x(shannonLimitDb(chosen.bitsPerSymbol))}
      to={x(chosen.requiredSnrDb)}
      at={y(chosen.bitsPerSymbol)}
      label=""
    />
    <text x={gap.end} y={gap.baseline} text-anchor="end" class="gap">{gap.text}</text>
    {#if gap.named}
      <circle
        cx={x(chosen.requiredSnrDb)}
        cy={y(chosen.bitsPerSymbol)}
        r="4"
        fill={isReached(chosen) ? SERIES[0] : 'var(--color-surface)'}
        stroke={isReached(chosen) ? 'var(--color-surface)' : REST}
        stroke-width={isReached(chosen) ? 1 : 2}
      />
    {/if}
    <Marks
      items={marks}
      sides={['right', 'above', 'below']}
      obstacles={[gap.box]}
      onhidden={(count) => (unnamed = count)}
    />
  </Plot>

  {#snippet dataTable()}
    <table>
      <caption>Shannon-Grenze</caption>
      <thead>
        <tr><th scope="col">Störabstand</th><th scope="col">Spektrale Effizienz</th></tr>
      </thead>
      <tbody>
        {#each SHANNON_CURVE.filter((point) => point.snr % 10 === 0) as point (point.snr)}
          <tr>
            <th scope="row">{formatPowerDb(point.snr, 0)}</th>
            <td>{formatFixed(point.capacity, 2)} bit/s/Hz</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/snippet}
</ChartFrame>

<style>
  .possible {
    fill: var(--color-series-1);
    fill-opacity: 0.08;
  }

  .gap {
    font-size: 12px;
    font-weight: 500;
    fill: var(--color-ink);
    stroke: var(--color-surface);
    stroke-width: 3;
    paint-order: stroke;
  }

  .impossible {
    font-size: 14px;
    fill: var(--color-ink-muted);
  }
</style>
