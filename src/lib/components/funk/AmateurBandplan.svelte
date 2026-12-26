<script lang="ts">
  /**
   * Bandplan des Amateurfunks: eine Zeile je Band mit Grenzen, Höchstleistung
   * und den Segmenten nach dem IARU-Region-1-Bandplan. Jedes Band hat seinen
   * eigenen linearen Maßstab. Die Betriebsart steht im Segment, wo sie Platz hat.
   * Der Klassenumschalter blendet Bänder aus und rechnet die Leistung um; ein
   * Segment öffnet die Einzelheiten unter seiner Zeile.
   */
  import { REST, SERIES, measureText } from '$lib/components/plot';
  import Button from '$lib/components/ui/Button.svelte';
  import type { AmateurBand, BandSegmentMode, LicenseClassDE } from '$lib/data/amateurBands';
  import { formatFrequencyRange } from '$lib/data/bands';
  import { formatFrequency, formatLocaleNumber, formatWavelength } from '$lib/utils/formatting';
  import {
    BAND_STATUS_LABELS,
    CLASS_LABELS,
    MODE_LABELS,
    bandWavelengthM,
    bandsForClass,
    openingHint,
    placeSegments,
    powerLimitFor,
    powerSubrangeTexts
  } from './amateurBandplanLogic.svelte';
  import Panel from './Panel.svelte';

  /** Nachkommastellen der Leistungsanzeige (6,1 W ERP, 9,14 W ERP). */
  const POWER_DECIMALS = 2;

  /** Drei Gruppen mit Farbe, der Rest grau; der Name im Segment sagt, was es ist. */
  const GROUPS = [
    { name: 'Telegrafie', color: SERIES[0] },
    { name: 'Digital', color: SERIES[1] },
    { name: 'Sprechfunk (SSB, FM)', color: SERIES[2] },
    { name: 'Übrige: alle Betriebsarten, Baken, Satellit, Fernsehen', color: REST }
  ];
  const MODES: Record<BandSegmentMode, { short: string; color: string }> = {
    cw: { short: 'CW', color: SERIES[0] },
    'digital-schmal': { short: 'Digital', color: SERIES[1] },
    'digital-breit': { short: 'Digital', color: SERIES[1] },
    ssb: { short: 'SSB', color: SERIES[2] },
    fm: { short: 'FM', color: SERIES[2] },
    allmode: { short: 'Alle', color: REST },
    bake: { short: 'Baken', color: REST },
    satellit: { short: 'Satellit', color: REST },
    atv: { short: 'ATV', color: REST }
  };

  let licenseClass = $state<LicenseClassDE | 'alle'>('alle');
  let selected = $state<{ bandId: string; index: number } | null>(null);
  /** Breite der Segmentspalte in px; alle Zeilen sind gleich breit. */
  let trackWidth = $state(0);

  const filterOptions: (LicenseClassDE | 'alle')[] = ['alle', 'A', 'E', 'N'];
  const bands = $derived(bandsForClass(licenseClass));
  const activeClass = $derived<LicenseClassDE>(licenseClass === 'alle' ? 'A' : licenseClass);

  function powerText(band: AmateurBand): string {
    const limit = powerLimitFor(band, activeClass);
    return limit ? `${formatLocaleNumber(limit.value, { maxFrac: POWER_DECIMALS })} ${limit.unit}` : '—';
  }

  function fits(mode: BandSegmentMode, widthPercent: number): boolean {
    return (widthPercent / 100) * trackWidth > measureText(MODES[mode].short, 12, 500) + 6;
  }

  const isSelected = (bandId: string, index: number) => selected?.bandId === bandId && selected.index === index;

  function handleSegmentClick(bandId: string, index: number) {
    selected = isSelected(bandId, index) ? null : { bandId, index };
  }
</script>

<Panel title="Bandplan Region 1" subtitle="Bänder, Segmente und Leistungsgrenzen nach Zeugnisklasse">
  <div class="toolbar">
    <div class="classes" role="group" aria-label="Zeugnisklasse wählen">
      {#each filterOptions as option (option)}
        <Button size="sm" pressed={licenseClass === option} onclick={() => (licenseClass = option)}>
          {option === 'alle' ? 'Alle Klassen' : CLASS_LABELS[option]}
        </Button>
      {/each}
    </div>
    <ul class="legend">
      {#each GROUPS as group (group.name)}
        <li><span class="swatch" style="--mode: {group.color}" aria-hidden="true"></span>{group.name}</li>
      {/each}
    </ul>
  </div>

  <p class="note">
    {#if licenseClass === 'N'}
      Klasse N: Einstiegsklasse seit Juni 2024, 10 W ERP auf 10 m, 6,1 W ERP (10 W EIRP) auf 2 m und 70 cm.
    {:else if licenseClass === 'E'}
      Klasse E: 100 W PEP auf 160 m, 80 m, 15 m und 10 m, 75 W PEP auf 2 m bis 23 cm, 5 W PEP ab 13 cm.
    {:else if licenseClass === 'A'}
      Klasse A: 750 W PEP bis 23 cm, 75 W PEP ab 13 cm, in einzelnen Bändern abweichend begrenzt.
    {:else}
      {bands.length} Bänder mit der Leistungsgrenze der Klasse A. Ein Segment anklicken zeigt Grenzen und Hinweise.
    {/if}
  </p>

  <ul class="bands">
    {#each bands as band (band.id)}
      {@const segment = selected?.bandId === band.id ? band.segments[selected.index] : undefined}
      <li>
        <div class="band">
          <h3>{band.nameDE}</h3>
          <span class="range">{formatFrequencyRange(band.minHz, band.maxHz)}</span>
          <span class="power">{powerText(band)}</span>
          <div class="track" bind:clientWidth={trackWidth}>
            {#each placeSegments(band) as entry, index (entry.segment.minHz)}
              <button
                type="button"
                class="segment"
                style="left: {entry.leftPercent}%; width: {entry.widthPercent}%; --mode: {MODES[entry.segment.mode]
                  .color}"
                aria-pressed={isSelected(band.id, index)}
                aria-label="{band.nameDE}, {entry.modeLabel}, {formatFrequencyRange(
                  entry.segment.minHz,
                  entry.segment.maxHz
                )}: {entry.segment.labelDE}"
                onclick={() => handleSegmentClick(band.id, index)}
              >
                {fits(entry.segment.mode, entry.widthPercent) ? MODES[entry.segment.mode].short : ''}
              </button>
            {/each}
          </div>
        </div>

        {#if segment}
          <div class="detail" role="status">
            <p>
              <strong>{formatFrequencyRange(segment.minHz, segment.maxHz)}, {MODE_LABELS[segment.mode]}:</strong>
              {segment.labelDE}
            </p>
            <p>{openingHint(band)}</p>
            {#if band.licenseNote}<p>{band.licenseNote}</p>{/if}
            {#each powerSubrangeTexts(band, activeClass) as text (text)}<p>{text}</p>{/each}
            <p class="source">
              Status: {BAND_STATUS_LABELS[band.status]} · Bandmitte {formatFrequency((band.minHz + band.maxHz) / 2)}
              (λ ≈ {formatWavelength(bandWavelengthM(band))}) · Quelle: {band.sourceRef ?? band.source}
            </p>
          </div>
        {/if}
      </li>
    {/each}
  </ul>
</Panel>

<style>
  .toolbar,
  .classes,
  .legend {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem;
  }

  .toolbar {
    gap: 0.5rem 1.5rem;
  }

  .legend {
    gap: 0.25rem 1rem;
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: var(--font-size-sm);
    color: var(--color-ink-muted);
  }

  .legend li {
    display: flex;
    align-items: center;
    gap: 0.375rem;
  }

  .swatch,
  .segment {
    border: 1px solid var(--mode);
    background-color: color-mix(in srgb, var(--mode) 22%, var(--color-surface));
  }

  .swatch {
    flex: none;
    width: 0.875rem;
    height: 0.875rem;
  }

  .note {
    margin: 0;
    font-size: var(--font-size-sm);
    color: var(--color-ink-muted);
  }

  .bands {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .band {
    display: grid;
    grid-template-columns: 3.75rem 10.5rem 6rem minmax(0, 1fr);
    align-items: center;
    gap: 0.125rem 0.75rem;
    padding-block: 0.1875rem;
    border-bottom: 1px solid var(--color-line-subtle);
    font-size: var(--font-size-sm);
    font-variant-numeric: tabular-nums;
    color: var(--color-ink-muted);
  }

  .band h3 {
    margin: 0;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
  }

  .track {
    position: relative;
    height: 1.5rem;
    background-color: var(--color-elevated);
  }

  .segment {
    position: absolute;
    inset-block: 0;
    padding: 0;
    border-radius: 0;
    overflow: hidden;
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-medium);
    white-space: nowrap;
    color: var(--color-ink);
    cursor: pointer;
  }

  .segment:hover {
    background-color: color-mix(in srgb, var(--mode) 40%, var(--color-surface));
  }

  .segment[aria-pressed='true'] {
    z-index: 1;
    outline: 2px solid var(--color-brand);
  }

  .detail {
    padding-block: 0.5rem;
    border-bottom: 1px solid var(--color-line-subtle);
    font-size: var(--font-size-sm);
    color: var(--color-ink-muted);
  }

  .detail p {
    margin: 0 0 0.25rem;
  }

  .detail strong {
    color: var(--color-ink);
  }

  .detail .source {
    font-size: var(--font-size-xs);
    color: var(--color-ink-subtle);
  }

  @media (max-width: 767px) {
    .band {
      grid-template-columns: 3.75rem 1fr auto;
      padding-block: 0.375rem;
    }

    .track {
      grid-column: 1 / -1;
    }
  }
</style>
