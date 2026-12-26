<script lang="ts">
  /** Funkanwendungen eines Bands; vorn und blau die, die auch die eingestellte Frequenz belegen. */
  import { shortFrequencyRange } from '$lib/components/plot/format';
  import { ALL_APPLICATIONS, CATEGORY_NAMES } from '$lib/data/applications';
  import type { SpectrumBand } from './spectrumData';

  interface Props {
    band: SpectrumBand;
    frequencyHz: number;
  }

  let { band, frequencyHz }: Props = $props();

  const SHOWN = 8;

  const entries = $derived(
    ALL_APPLICATIONS.filter((app) => app.maxHz > band.from && app.minHz < band.to)
      .map((app) => ({ app, hit: frequencyHz >= app.minHz && frequencyHz <= app.maxHz }))
      .sort((a, b) => Number(b.hit) - Number(a.hit) || a.app.minHz - b.app.minHz)
  );
  const shown = $derived(entries.slice(0, SHOWN));
  const allHref = $derived(`/datenbanken/funkdienste/?von=${band.from}&bis=${band.to}`);
</script>

{#if entries.length === 0}
  <p>In diesem Band führt die Datenbank keine Funkanwendung.</p>
{:else}
  <div class="table-scroll">
    <table class="data-table">
      <thead>
        <tr><th scope="col">Name</th><th scope="col">Frequenz</th><th scope="col">Kategorie</th></tr>
      </thead>
      <tbody>
        {#each shown as { app, hit } (app.id)}
          <tr class:is-current={hit}>
            <th scope="row"><a href="/datenbanken/funkdienste/?id={app.id}">{app.nameDE}</a></th>
            <td>{shortFrequencyRange(app.minHz, app.maxHz)}</td>
            <td>{CATEGORY_NAMES[app.category].nameDE}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <p>
    {#if shown.some(({ hit }) => hit)}Blau hinterlegt: belegt auch die eingestellte Frequenz.{/if}
    {#if entries.length > SHOWN}{SHOWN} von {entries.length} gezeigt.{/if}
    <a href={allHref}>{entries.length === 1 ? 'Mit' : `Alle ${entries.length} mit`} Sendeleistung in Funkanwendungen</a>
  </p>
{/if}

<style>
  p {
    margin: 0.5rem 0 0;
    font-size: var(--font-size-sm);
    color: var(--color-ink-muted);
  }

  p a {
    color: var(--color-brand);
    text-decoration: underline;
    text-underline-offset: 0.15em;
  }

  @media (max-width: 47.99rem) {
    .data-table {
      font-size: var(--font-size-sm);
    }
  }
</style>
