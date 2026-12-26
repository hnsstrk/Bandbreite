<script lang="ts">
  /**
   * Wissensseite „Modulation“.
   *
   * Aufbau: Lernziele, Inhaltsverzeichnis, sieben Kapitel mit eingebetteten
   * Widgets. Die Texte liegen in `$lib/content/modulation.ts`, die Rechnungen
   * in `$lib/utils/modulationMath.ts`.
   */
  import ArticleLayout from '$lib/components/knowledge/ArticleLayout.svelte';
  import ArticleBands from '$lib/components/knowledge/ArticleBands.svelte';
  import ArticleHeading from '$lib/components/knowledge/ArticleHeading.svelte';
  import ModulationVisualizer from '$lib/components/widgets/ModulationVisualizer.svelte';
  import type { LabKind } from '$lib/components/widgets/ModulationLabModel';
  import CarsonCalculator from '$lib/components/widgets/CarsonCalculator.svelte';
  import OfdmWidget from '$lib/components/widgets/OfdmWidget.svelte';
  import { callout, formula, paragraphs } from '$lib/content/blocks';
  import type { TableBlock } from '$lib/content/types';
  import { page } from '$app/state';
  import WidgetAnchor from '$lib/components/knowledge/WidgetAnchor.svelte';
  import { WIDGET_PARAM } from '$lib/data/widgets';
  import { MODULATIONS } from '$lib/data/modulation';
  import { formatFrequency, formatNumber } from '$lib/utils/formatting';
  import {
    MODULATION_CLASS_LABELS,
    MODULATION_FORMULAS,
    MODULATION_GOALS,
    MODULATION_TEXT,
    MODULATION_TOC
  } from '$lib/content/modulation';

  const OVERVIEW: TableBlock = {
    type: 'table',
    caption: 'Modulationsverfahren mit typischen Kennwerten',
    columns: ['Verfahren', 'Klasse', 'Bit/Symbol', 'Bit/s/Hz', 'typische Bandbreite', 'Robustheit', 'Anwendung'],
    rows: MODULATIONS.map((modulation) => [
      modulation.abbr,
      MODULATION_CLASS_LABELS[modulation.class],
      modulation.bitsPerSymbol > 0 ? `${modulation.bitsPerSymbol}` : '—',
      modulation.spectralEfficiencyBpsPerHz > 0 ? formatNumber(modulation.spectralEfficiencyBpsPerHz, 2) : '—',
      formatFrequency(modulation.typicalBandwidthHz),
      modulation.robustness,
      modulation.applicationsDE[0]
    ])
  };

  /** Der frühere Verweis `?w=constellation` öffnet das Modulationslabor mit QPSK. */
  let startKind = $state<LabKind>('am');
  $effect(() => {
    if (page.url.searchParams.get(WIDGET_PARAM) === 'constellation') startKind = 'qpsk';
  });
</script>

<ArticleLayout
  title="Modulation"
  icon="wave"
  lead="Wie eine Nachricht auf einen Träger kommt — von der Amplitudenmodulation des Mittelwellenrundfunks bis zu den Konstellationen des Mobilfunks."
  meta={[
    { label: 'Lesezeit', value: 'rund 12 Minuten' },
    { label: 'Grundlage', value: 'ITU-R SM.328' }
  ]}
  goals={MODULATION_GOALS}
  toc={MODULATION_TOC}
  href="/wissen/modulation/"
>
  <section aria-labelledby="warum-modulieren">
    <ArticleHeading title="Warum überhaupt modulieren?" id="warum-modulieren" />
    <ArticleBands
      blocks={[
        ...paragraphs(MODULATION_TEXT.warum),
        callout(
          'tip',
          'Merksatz',
          `Modulation ist immer ein Handel: Bandbreite gegen Sendeleistung gegen Aufwand. Kein Verfahren gewinnt in allen drei Punkten.`
        )
      ]}
    />
  </section>

  <section aria-labelledby="traeger-und-basisband">
    <ArticleHeading title="Träger, Basisband, Seitenbänder" id="traeger-und-basisband" />
    <ArticleBands blocks={[...paragraphs(MODULATION_TEXT.traeger)]} />
  </section>

  <section aria-labelledby="analoge-verfahren">
    <ArticleHeading title="Analoge Verfahren" id="analoge-verfahren" />
    <ArticleBands blocks={[...paragraphs(MODULATION_TEXT.analog)]} />

    <WidgetAnchor id="modulation-visualizer">
      <ModulationVisualizer initialKind={startKind} />
    </WidgetAnchor>

    <ArticleHeading title="Amplitudenmodulation, DSB und SSB" id="amplitudenmodulation" level={3} />
    <ArticleBands
      blocks={[
        ...paragraphs(MODULATION_TEXT.am),
        formula(MODULATION_FORMULAS.am),
        formula(MODULATION_FORMULAS.amBandwidth),
        callout(
          'warning',
          'Übermodulation',
          `Ab einem Modulationsgrad über 100 % klappt die Hüllkurve um. Ein echter Sender setzt an diesen Stellen aus: Das Signal wird verzerrt und belegt weit mehr Bandbreite als zugewiesen. Das Umklappen zeigt das Modulationslabor, wenn der Modulationsgrad über 100 % steht.`
        )
      ]}
    />

    <ArticleHeading title="Frequenz- und Phasenmodulation" id="frequenz-und-phasenmodulation" level={3} />
    <ArticleBands blocks={[...paragraphs(MODULATION_TEXT.fm), formula(MODULATION_FORMULAS.carson)]} />

    <WidgetAnchor id="carson">
      <CarsonCalculator />
    </WidgetAnchor>
  </section>

  <section aria-labelledby="digitale-verfahren">
    <ArticleHeading title="Digitale Verfahren" id="digitale-verfahren" />
    <ArticleBands blocks={[...paragraphs(MODULATION_TEXT.digital)]} />

    <ArticleHeading title="Das Konstellationsdiagramm" id="konstellation" level={3} />
    <ArticleBands
      blocks={[
        ...paragraphs(MODULATION_TEXT.konstellation),
        callout(
          'tip',
          'Selbst ausprobieren',
          `Im <a href="/wissen/modulation/?w=constellation">Modulationslabor</a> von QPSK bis 64-QAM umschalten und den Störabstand senken: Bei welchem Wert berühren sich die Wolken benachbarter Symbole?`
        )
      ]}
    />

    <ArticleHeading title="Symbolrate, Bitrate, spektrale Effizienz" id="symbolrate-und-bitrate" level={3} />
    <ArticleBands
      blocks={[
        ...paragraphs(MODULATION_TEXT.raten),
        formula(MODULATION_FORMULAS.bitrate),
        callout(
          'info',
          'Zusammenhang mit der Kanalkapazität',
          `Wie viel spektrale Effizienz bei gegebenem Störabstand überhaupt möglich ist, beantwortet die Shannon-Hartley-Gleichung. Der <a href="/rechner/kanalkapazitaet/">Kanalkapazitäts-Rechner</a> zeigt die Grenze für eigene Werte.`
        )
      ]}
    />
  </section>

  <section aria-labelledby="mehrtraeger-und-spreizung">
    <ArticleHeading title="Mehrträger- und Spreizverfahren" id="mehrtraeger-und-spreizung" />
    <ArticleBands blocks={[...paragraphs(MODULATION_TEXT.mehrtraeger)]} />
    <WidgetAnchor id="ofdm">
      <OfdmWidget />
    </WidgetAnchor>

    <ArticleBands
      blocks={[
        formula(MODULATION_FORMULAS.spreading),
        callout(
          'info',
          'Beispiel GPS',
          `Der C/A-Code läuft mit 1,023 Mchip/s, die Navigationsdaten mit 50 Bit/s. Daraus folgt ein Prozessgewinn von rund 43 dB — der Grund, warum ein Satellitensignal weit unterhalb des Rauschpegels noch auswertbar ist.`,
          'IS-GPS-200'
        )
      ]}
    />
  </section>

  <section aria-labelledby="vergleich">
    <ArticleHeading title="Verfahren im Vergleich" id="vergleich" />
    <ArticleBands blocks={[...paragraphs(MODULATION_TEXT.vergleich), OVERVIEW]} />
  </section>
</ArticleLayout>
