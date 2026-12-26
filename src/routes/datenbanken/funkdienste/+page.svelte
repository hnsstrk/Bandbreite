<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import { page } from '$app/state';
  import ApplicationExplorer from '$lib/components/applications/ApplicationExplorer.svelte';
  import { ApplicationView } from '$lib/components/applications/applicationView.svelte';
  import Callout from '$lib/components/ui/Callout.svelte';
  import RelatedTopics from '$lib/components/ui/RelatedTopics.svelte';
  import SectionHeader from '$lib/components/ui/SectionHeader.svelte';

  const view = new ApplicationView();

  // Beim ersten Laden und bei jedem Link auf dieselbe Seite, z. B. aus der Befehlspalette.
  afterNavigate(() => view.readUrl(page.url.searchParams));
</script>

<div class="page-content">
  <header>
    <h1 class="text-heading-1">Funkanwendungen</h1>
    <p class="lead">
      Wer funkt wo, und wie stark? Jeder Balken reicht über den belegten Frequenzbereich und liegt auf der Höhe der
      typischen Leistung.
    </p>
  </header>

  <ApplicationExplorer {view} />

  <section>
    <SectionHeader title="So liest sich die Leistung" id="leistung-lesen" />
    <div class="reading">
      <section>
        <h3>Abgestrahlt</h3>
        <p>
          Leistung mal Antennengewinn. EIRP bezieht sich auf einen Kugelstrahler, ERP auf den Halbwellendipol. ERP ist
          für die gemeinsame Achse mit +2,15 dB in EIRP umgerechnet. Für Lang-, Mittel- und Kurzwelle steht hier die
          Trägerleistung am Sender.
        </p>
      </section>
      <section>
        <h3>Am Sender</h3>
        <p>
          Leistung ohne Antenne. Bei Funkgeräten ist es oft die Spitze der Hüllkurve (PEP), bei Radar die Leistung im
          Puls. In EIRP lässt sie sich nur mit bekanntem Antennengewinn umrechnen.
        </p>
      </section>
      <section>
        <h3>Kein typischer Wert</h3>
        <p>
          Diese Einträge stehen unter dem Diagramm. Für sie ist keine typische Leistung hinterlegt, meist aber ein
          Höchstwert. NFC und RFID bei 13,56 MHz arbeiten im Nahfeld. Dort zählt die Feldstärke, nicht die abgestrahlte
          Leistung.
        </p>
      </section>
    </div>
  </section>

  <Callout tone="warning" title="Stand und Verbindlichkeit">
    Orientierungswerte für Europa und Deutschland. Verbindlich sind der Frequenzplan der Bundesnetzagentur und die
    Vollzugsordnung für den Funkdienst. Bänder überlappen, weil sie mehrfach zugewiesen sind oder je nach Region anders
    genutzt werden. Die Systematik erklärt das Kapitel
    <a href="/wissen/funktechnik/funkdienste/">Funkdienste &amp; Frequenzplan</a>, Herkunft und Stand stehen unter
    <a href="/service/quellen/">Quellen &amp; Stand</a>.
  </Callout>

  <RelatedTopics href="/datenbanken/funkdienste/" />
</div>

<style>
  .page-content {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .lead {
    margin: 0.25rem 0 0;
    color: var(--color-ink-muted);
  }

  .reading {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
    gap: 1rem 1.5rem;
  }

  h3 {
    margin: 0 0 0.25rem;
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
  }

  .reading p {
    margin: 0;
    color: var(--color-ink-muted);
  }
</style>
