<script lang="ts">
  /**
   * UKW-Seefunk: Einfrequenz- und Zweifrequenzbetrieb. Oben die Lage von
   * Schiffs- und Küstenfrequenz auf der Bandachse, unten das Zeitbild eines
   * Gesprächs. Daten aus $lib/data/maritimeChannels, Logik in
   * MaritimeDuplexModel.ts.
   */
  import { scaleLinear } from 'd3-scale';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import Callout from '$lib/components/ui/Callout.svelte';
  import { Axis, Dimension, INITIAL_WIDTH, Plot, SERIES, measureText, plotFrame } from '$lib/components/plot';
  import { formatFrequency, formatLocaleNumber } from '$lib/utils/formatting';
  import { clamp } from '$lib/utils/handlers';
  import { MARITIME_VHF_CHANNELS, MARITIME_VHF_MAX_HZ, MARITIME_VHF_MIN_HZ } from '$lib/data/maritimeChannels';
  import {
    channelInfo,
    coastBandHz,
    isSimultaneous,
    shipBandHz,
    talkSlots,
    MARITIME_MODE_LABELS,
    MARITIME_MODE_NOTES,
    MARITIME_OFFSET_HZ,
    type MaritimeMode
  } from './MaritimeDuplexModel';

  /** Senkrechte Aufteilung in px: Marken, Bandblöcke, Achse, Gesprächsablauf */
  const BAND_TOP = 92;
  const BAND_HEIGHT = 30;
  const AXIS_BOTTOM = 160;
  const TALK_TOP = 226;
  const ROW_HEIGHT = 34;
  const HEIGHT = TALK_TOP + 2 * ROW_HEIGHT + 22;
  const TICKS = [156e6, 157e6, 158e6, 159e6, 160e6, 161e6, 162e6];
  /** Diese Einfrequenzkanäle sind immer beschriftet. */
  const DISTRESS_CHANNELS = ['16', '70'];

  let channelId = $state('26');
  let mode = $state<MaritimeMode>('duplex');

  const info = $derived(channelInfo(channelId));
  const activeMode = $derived<MaritimeMode>(info && info.modes.includes(mode) ? mode : (info?.modes[0] ?? 'simplex'));
  const slots = $derived(info ? talkSlots(info.channel, activeMode) : []);
  const ship = shipBandHz();
  const coast = coastBandHz();

  const channelOptions = MARITIME_VHF_CHANNELS.map((entry) => ({
    value: entry.channel,
    label: `Kanal ${entry.channel} — ${entry.duplex ? 'Zweifrequenz' : 'Einfrequenz'}`
  }));
  const modeOptions = $derived((info?.modes ?? []).map((id) => ({ value: id, label: MARITIME_MODE_LABELS[id] })));

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(
    plotFrame(width, { height: HEIGHT, left: 48, right: 16, top: 0, bottom: HEIGHT - AXIS_BOTTOM })
  );
  const x = $derived(scaleLinear([MARITIME_VHF_MIN_HZ, MARITIME_VHF_MAX_HZ], [frame.left, frame.right]));
  const time = $derived(scaleLinear([0, 1], [frame.left, frame.right]));

  const blocks = [
    { id: 'schiff', name: 'Schiff sendet', short: 'Schiff', ...ship, color: SERIES[0] },
    { id: 'kueste', name: 'Küste sendet', short: 'Küste', ...coast, color: SERIES[1] }
  ];
  const ais = MARITIME_VHF_CHANNELS.filter((entry) => entry.channel.startsWith('AIS'));
  /** Einfrequenzkanäle unter der Achse: Not, Selektivruf, Schiffsortung */
  const fixed = [
    ...DISTRESS_CHANNELS.map((id) => ({ id, hz: channelInfo(id)?.channel.shipTxHz ?? 0, text: `K ${id}` })),
    { id: 'ais', hz: ais.reduce((sum, entry) => sum + entry.shipTxHz, 0) / ais.length, text: 'AIS' }
  ];

  const megahertz = (hz: number) => formatLocaleNumber(hz / 1e6, { minFrac: 3, maxFrac: 3 });
  /** Marken des gewählten Kanals; am Rand bleibt der Text im Bild. */
  const chosen = $derived.by(() => {
    if (!info) return [];
    const { shipTxHz, coastTxHz, duplex } = info.channel;
    const items = duplex
      ? [
          { id: 'schiff', hz: shipTxHz, text: `Schiff ${megahertz(shipTxHz)}` },
          { id: 'kueste', hz: coastTxHz, text: `Küste ${megahertz(coastTxHz)}` }
        ]
      : [{ id: 'beide', hz: shipTxHz, text: `Schiff und Küste ${megahertz(shipTxHz)}` }];
    return items.map((item) => {
      const half = measureText(item.text, 12, 600) / 2 + 6;
      return { ...item, at: x(item.hz), textX: clamp(x(item.hz), half, frame.width - half) };
    });
  });
</script>

<WidgetFrame
  title="Seefunk: eine Frequenz oder zwei?"
  description="Oben die Lage von Schiffs- und Küstenfrequenz im UKW-Seefunkband, unten das Zeitbild eines Gesprächs: im Wechselsprechen nacheinander, im Gegensprechen gleichzeitig."
  footnote="Kanalraster 25 kHz, Duplexabstand {formatFrequency(
    MARITIME_OFFSET_HZ,
    1
  )} nach VO Funk Appendix 18. Das Zeitbild ist schematisch — die Sprechdauern sind frei gewählt."
>
  <Plot {frame} bind:width aria-hidden="true">
    <text x="0" y="14">Sendefrequenz in MHz, Kanal {info?.channel.channel}</text>
    {#each blocks as block (block.id)}
      <rect
        x={x(block.minHz)}
        y={BAND_TOP}
        width={x(block.maxHz) - x(block.minHz)}
        height={BAND_HEIGHT}
        fill={block.color}
        opacity="0.22"
      />
      <!-- Name in der Lücke neben dem Block: Dort steht nie eine Marke. -->
      <text
        x={block.id === 'schiff' ? x(block.maxHz) + 8 : x(block.minHz) - 8}
        y={BAND_TOP + 19}
        text-anchor={block.id === 'schiff' ? 'start' : 'end'}
        class="name">{frame.compact ? block.short : block.name}</text
      >
    {/each}
    {#each fixed as mark (mark.id)}
      <line
        x1={x(mark.hz)}
        x2={x(mark.hz)}
        y1={BAND_TOP + BAND_HEIGHT}
        y2={BAND_TOP + BAND_HEIGHT + 8}
        class="simplex"
      />
      <text
        x={mark.id === 'ais' ? frame.width : x(mark.hz)}
        y={BAND_TOP + BAND_HEIGHT + 21}
        text-anchor={mark.id === 'ais' ? 'end' : mark.id === '70' ? 'end' : 'start'}>{mark.text}</text
      >
    {/each}
    <Axis scale={x} side="bottom" values={TICKS} grid={false} format={(hz) => formatLocaleNumber(hz / 1e6)} />

    {#each chosen as mark (mark.id)}
      <line x1={mark.at} x2={mark.at} y1={BAND_TOP - 26} y2={BAND_TOP + BAND_HEIGHT} class="halo" />
      <line x1={mark.at} x2={mark.at} y1={BAND_TOP - 26} y2={BAND_TOP + BAND_HEIGHT} class="chosen" />
      <text x={mark.textX} y={BAND_TOP - 32} text-anchor="middle" class="value">{mark.text}</text>
    {/each}
    {#if info?.channel.duplex}
      <Dimension
        from={x(info.channel.shipTxHz)}
        to={x(info.channel.coastTxHz)}
        at={BAND_TOP - 10}
        label="{formatFrequency(info.offsetHz, 1)} Abstand"
      />
    {/if}

    <text x="0" y={TALK_TOP - 14}>Gesprächsablauf: {MARITIME_MODE_LABELS[activeMode]}</text>
    {#each blocks as block, row (block.id)}
      <text x="0" y={TALK_TOP + row * ROW_HEIGHT + 18} class="name">{block.short}</text>
      <line
        x1={frame.left}
        x2={frame.right}
        y1={TALK_TOP + row * ROW_HEIGHT + ROW_HEIGHT - 6}
        y2={TALK_TOP + row * ROW_HEIGHT + ROW_HEIGHT - 6}
        class="ground"
      />
    {/each}
    {#each slots as slot, index (index)}
      {@const row = slot.who === 'schiff' ? 0 : 1}
      <rect
        x={time(slot.startFraction)}
        y={TALK_TOP + row * ROW_HEIGHT}
        width={time(slot.endFraction) - time(slot.startFraction)}
        height={ROW_HEIGHT - 6}
        fill={blocks[row].color}
        opacity="0.22"
      />
      <text
        x={(time(slot.startFraction) + time(slot.endFraction)) / 2}
        y={TALK_TOP + row * ROW_HEIGHT + 18}
        text-anchor="middle"
        class="name"
      >
        {frame.compact ? '' : 'sendet auf '}{megahertz(slot.frequencyHz)} MHz
      </text>
    {/each}
    <text x={frame.right} y={HEIGHT - 6} text-anchor="end">Zeit →</text>
  </Plot>

  {#snippet dataTable()}
    <table>
      <caption>Kanaldaten und Betriebsart</caption>
      <tbody>
        <tr><th>Kanal</th><td>{info?.channel.channel ?? '—'}</td></tr>
        <tr><th>Nutzung</th><td>{info?.usageLabel ?? '—'}</td></tr>
        <tr><th>Sendefrequenz Schiff</th><td>{formatFrequency(info?.channel.shipTxHz ?? 0, 3)}</td></tr>
        <tr><th>Sendefrequenz Küste</th><td>{formatFrequency(info?.channel.coastTxHz ?? 0, 3)}</td></tr>
        <tr><th>Duplexabstand</th><td>{formatFrequency(info?.offsetHz ?? 0, 1)}</td></tr>
        <tr><th>Betriebsart</th><td>{MARITIME_MODE_LABELS[activeMode]}</td></tr>
        <tr><th>Gleichzeitig sprechen</th><td>{isSimultaneous(activeMode) ? 'ja' : 'nein'}</td></tr>
      </tbody>
    </table>
  {/snippet}

  {#snippet controls()}
    <Select label="Kanal" bind:value={channelId} options={channelOptions} />
    {#if modeOptions.length > 1}
      <Select
        label="Betriebsart"
        value={activeMode}
        options={modeOptions}
        onchange={(value) => (mode = value as MaritimeMode)}
      />
    {/if}
  {/snippet}

  {#snippet results()}
    <ResultCard
      label="Kanal {info?.channel.channel ?? '—'}"
      value={info?.channel.duplex ? 'zwei Frequenzen' : 'eine Frequenz'}
      hint={info?.usageLabel}
      emphasis="hero"
      copyable={false}
    />
    <ResultCard
      label="Schiff sendet auf"
      value={formatFrequency(info?.channel.shipTxHz ?? 0, 3)}
      hint="Küste {formatFrequency(info?.channel.coastTxHz ?? 0, 3)}"
      copyable={false}
    />
    <ResultCard
      label="Duplexabstand"
      value={info?.channel.duplex ? formatFrequency(info.offsetHz, 1) : 'keiner'}
      hint={info?.channel.duplex ? 'Küstenfrequenz liegt höher' : 'beide Seiten auf derselben Frequenz'}
      copyable={false}
    />
  {/snippet}

  {#snippet note()}
    <Callout tone="info" title={MARITIME_MODE_LABELS[activeMode]}>
      {MARITIME_MODE_NOTES[activeMode]}
      {#if info?.channel.usage === 'not-sicherheit'}
        Deshalb ist gerade der Not- und Anrufkanal ein Einfrequenzkanal: Wer mithört, bekommt beide Seiten mit und weiß,
        ob schon geholfen wird.
      {/if}
    </Callout>
  {/snippet}
</WidgetFrame>

<style>
  .name {
    font-weight: 500;
    fill: var(--color-ink);
  }

  .value {
    font-weight: 600;
    fill: var(--color-ink);
  }

  .halo {
    stroke: var(--color-surface);
    stroke-width: 6;
  }

  .chosen {
    stroke: var(--color-marker);
    stroke-width: 2;
  }

  .simplex {
    stroke: var(--color-ink);
    stroke-width: 2;
  }

  .ground {
    stroke: var(--color-line-subtle);
  }
</style>
