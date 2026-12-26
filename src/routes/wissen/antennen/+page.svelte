<script lang="ts">
  /**
   * Wissensseite „Antennen“.
   *
   * Aufbau: Lernziele, Inhaltsverzeichnis, sieben Kapitel mit drei
   * eingebetteten Widgets. Texte in `$lib/content/antennen.ts`, Rechnungen in
   * `$lib/utils/antennaMath.ts`.
   */
  import ArticleLayout from '$lib/components/knowledge/ArticleLayout.svelte';
  import ArticleBands from '$lib/components/knowledge/ArticleBands.svelte';
  import ArticleHeading from '$lib/components/knowledge/ArticleHeading.svelte';
  import AntennaPolarPattern from '$lib/components/widgets/AntennaPolarPattern.svelte';
  import ParabolicGainCalculator from '$lib/components/widgets/ParabolicGainCalculator.svelte';
  import SwrWidget from '$lib/components/widgets/SwrWidget.svelte';
  import DipoleCurrentWidget from '$lib/components/widgets/DipoleCurrentWidget.svelte';
  import { callout, formula, paragraphs } from '$lib/content/blocks';
  import type { TableBlock } from '$lib/content/types';
  import { widgetAnchorId } from '$lib/data/widgets';
  import { ANTENNA_TYPES } from '$lib/data/antennas';
  import { formatNumber } from '$lib/utils/formatting';
  import {
    ANTENNA_CATEGORY_LABELS,
    ANTENNA_FORMULAS,
    ANTENNA_GOALS,
    ANTENNA_TEXT,
    ANTENNA_TOC
  } from '$lib/content/antennen';

  /** Gewinnbereich einer Bauform als Text. */
  function gainRange(minDbi: number, maxDbi: number): string {
    if (minDbi === maxDbi) return `${formatNumber(minDbi, 2)} dBi`;
    return `${formatNumber(minDbi, 1)} – ${formatNumber(maxDbi, 1)} dBi`;
  }

  const OVERVIEW: TableBlock = {
    type: 'table',
    caption: 'Bauformen mit typischen Kennwerten',
    columns: ['Bauform', 'Kategorie', 'Gewinn', 'Öffnungswinkel', 'Impedanz', 'rel. Bandbreite', 'Polarisation'],
    rows: ANTENNA_TYPES.map((antenna) => [
      antenna.nameDE,
      ANTENNA_CATEGORY_LABELS[antenna.category],
      gainRange(antenna.gainMinDbi, antenna.gainMaxDbi),
      antenna.beamwidthDeg >= 360 ? 'rundstrahlend' : `${formatNumber(antenna.beamwidthDeg, 0)}°`,
      antenna.impedanceOhm > 0 ? `${formatNumber(antenna.impedanceOhm, 0)} Ω` : '—',
      antenna.relativeBandwidthPercent > 0 ? `${formatNumber(antenna.relativeBandwidthPercent, 0)} %` : '—',
      antenna.polarization
    ])
  };
</script>

<ArticleLayout
  title="Antennen"
  icon="antenna"
  lead="Gewinn, Richtwirkung, Polarisation und Anpassung — was eine Antenne wirklich tut und wie man ihre Kennwerte selbst ausrechnet."
  meta={[
    { label: 'Lesezeit', value: 'rund 12 Minuten' },
    { label: 'Grundlage', value: 'IEEE Std 145, ITU-R F.699' }
  ]}
  goals={ANTENNA_GOALS}
  toc={ANTENNA_TOC}
  href="/wissen/antennen/"
>
  <section aria-labelledby="isotropstrahler">
    <ArticleHeading title="Der isotrope Strahler, dBi und dBd" id="isotropstrahler" />
    <ArticleBands
      blocks={[
        ...paragraphs(ANTENNA_TEXT.isotrop),
        formula(ANTENNA_FORMULAS.dbd),
        callout(
          'warning',
          'Häufige Verwechslung',
          `Herstellerangaben nennen den Gewinn mal in dBi, mal in dBd — und gelegentlich ohne Kennzeichnung. Fehlt die Einheit, ist meist der größere Wert in dBi gemeint. Für eine ehrliche Leistungsbilanz gehört die Bezugsgröße immer dazu.`
        )
      ]}
    />
  </section>

  <section aria-labelledby="gewinn-und-richtwirkung">
    <ArticleHeading title="Gewinn, Richtwirkung, Wirkungsgrad" id="gewinn-und-richtwirkung" />
    <ArticleBands blocks={[...paragraphs(ANTENNA_TEXT.gewinn), formula(ANTENNA_FORMULAS.beamwidth)]} />

    <ArticleHeading title="Reziprozität: senden gleich empfangen" id="reziprozitaet" level={3} />
    <ArticleBands blocks={[...paragraphs(ANTENNA_TEXT.reziprozitaet)]} />
  </section>

  <section aria-labelledby="richtdiagramm">
    <ArticleHeading title="Das Richtdiagramm lesen" id="richtdiagramm" />
    <ArticleBands blocks={[...paragraphs(ANTENNA_TEXT.richtdiagramm)]} />

    <!-- Sprungziel des Widget-Deep-Links `?w=antenna-pattern` (siehe data/widgets.ts). -->
    <div id={widgetAnchorId('antenna-pattern')} data-widget="antenna-pattern" tabindex="-1" class="widget-anchor">
      <h3 class="widget-title">Polardiagramm-Generator</h3>
      <p class="card-intro">
        Bauform wählen und die Kennwerte mitlesen. Bei der linearen Gruppe zeigen die Regler, wie Elementzahl, Abstand
        und Phasenschub die Keule formen und schwenken.
      </p>
      <AntennaPolarPattern initialType="dipol" />
    </div>

    <ArticleBands
      blocks={[
        callout(
          'tip',
          'Was der Phasenschub bewirkt',
          `Ohne Phasenschub steht die Keule quer zur Gruppenachse. Werden die Elemente fortlaufend verzögert gespeist, kippt die Keule zur verzögerten Seite — ganz ohne bewegte Teile. Ist der Elementabstand zu groß, tauchen zusätzliche Hauptkeulen auf, die Gitterkeulen. Quer zur Gruppe geschieht das ab einer Wellenlänge, beim Schwenk bis in die Gruppenachse schon ab λ/2. Dazwischen gilt d = λ/(1 + |cos θ₀|), mit θ₀ gegen die Gruppenachse.`
        )
      ]}
    />
  </section>

  <section aria-labelledby="polarisation">
    <ArticleHeading title="Polarisation" id="polarisation" />
    <ArticleBands blocks={[...paragraphs(ANTENNA_TEXT.polarisation)]} />
  </section>

  <section aria-labelledby="impedanz-und-anpassung">
    <ArticleHeading title="Impedanz, Anpassung und SWR" id="impedanz-und-anpassung" />
    <ArticleBands blocks={[...paragraphs(ANTENNA_TEXT.impedanz), formula(ANTENNA_FORMULAS.swr)]} />

    <!-- Sprungziel des Widget-Deep-Links `?w=dipole-current` (siehe data/widgets.ts). -->
    <div id={widgetAnchorId('dipole-current')} data-widget="dipole-current" tabindex="-1" class="widget-anchor">
      <p class="card-intro">
        Woher die 73 Ω des Halbwellendipols kommen, zeigt die stehende Welle auf dem Draht: Der Regler ändert die
        Drahtlänge, und mit ihr wandert der Strombauch vom Speisepunkt weg.
      </p>
      <DipoleCurrentWidget />
    </div>

    <!-- Sprungziel des Widget-Deep-Links `?w=swr` (siehe data/widgets.ts). -->
    <div id={widgetAnchorId('swr')} data-widget="swr" tabindex="-1" class="widget-anchor">
      <h3 class="widget-title">Anpassung im Zusammenhang</h3>
      <SwrWidget />
    </div>
  </section>

  <section aria-labelledby="apertur-und-fernfeld">
    <ArticleHeading title="Apertur, Wirkfläche und Fernfeld" id="apertur-und-fernfeld" />
    <ArticleBands
      blocks={[
        ...paragraphs(ANTENNA_TEXT.apertur),
        formula(ANTENNA_FORMULAS.parabolic),
        formula(ANTENNA_FORMULAS.aperture)
      ]}
    />

    <!-- Sprungziel des Widget-Deep-Links `?w=parabolic-gain` (siehe data/widgets.ts). -->
    <div id={widgetAnchorId('parabolic-gain')} data-widget="parabolic-gain" tabindex="-1" class="widget-anchor">
      <h3 class="widget-title">Parabolantennen-Rechner</h3>
      <p class="card-intro">
        Durchmesser, Frequenz und Wirkungsgrad eingeben — Gewinn, Öffnungswinkel, Wirkfläche und Fernfeldbeginn folgen
        daraus.
      </p>
      <ParabolicGainCalculator />
    </div>

    <ArticleBands
      blocks={[
        callout(
          'info',
          'Weiterrechnen',
          `Den ermittelten Gewinn übernimmt man direkt in die <a href="/rechner/link-budget/">Leistungsbilanz</a>; wie viel der Weg selbst kostet, zeigt der <a href="/rechner/fspl/">Freiraumdämpfungs-Rechner</a>.`
        )
      ]}
    />
  </section>

  <section aria-labelledby="bauformen">
    <ArticleHeading title="Bauformen im Überblick" id="bauformen" />
    <ArticleBands blocks={[...paragraphs(ANTENNA_TEXT.bauformen), OVERVIEW]} />
  </section>
</ArticleLayout>

<style>
  /* Sprungziel der Widget-Deep-Links, mit mehr Abstand als die Textstreifen. */
  .widget-anchor.widget-anchor {
    margin-top: 2rem;
  }

  .card-intro {
    margin: 0 0 0.5rem;
    font-size: var(--font-size-sm);
    color: var(--color-ink-muted);
  }

  .widget-title {
    margin: 0 0 0.5rem;
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-semibold);
    color: var(--color-ink);
  }
</style>
