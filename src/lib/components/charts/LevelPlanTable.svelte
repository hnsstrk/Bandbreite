<script lang="ts">
  /** Wertetabelle zum Pegelplan. */
  import { formatFixed } from '$lib/utils/formatting';
  import { signedDb, type LevelStep } from './levelPlan';

  let { steps }: { steps: LevelStep[] } = $props();
</script>

<table>
  <caption>Pegel nach jeder Stufe</caption>
  <thead>
    <tr><th scope="col">Stufe</th><th scope="col">Änderung</th><th scope="col">Pegel danach</th></tr>
  </thead>
  <tbody>
    {#each steps as step (step.id)}
      <tr>
        <th scope="row">{step.group ? `${step.group}: ` : ''}{step.name}</th>
        <td>{step.db === null ? '' : `${signedDb(step.db)} dB`}</td>
        <td>{formatFixed(step.level, 1)} dBm</td>
      </tr>
    {/each}
  </tbody>
</table>
