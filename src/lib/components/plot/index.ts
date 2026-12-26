/** Bausteine für Diagramme. Anleitung und Beispiele: README.md in diesem Ordner. */
export { default as Plot } from './Plot.svelte';
export { default as Axis } from './Axis.svelte';
export { default as FrequencyAxis } from './FrequencyAxis.svelte';
export { default as BandRow, type Band } from './BandRow.svelte';
export { default as LaneRow } from './LaneRow.svelte';
export { default as Overview } from './Overview.svelte';
export { default as WindowHandle } from './WindowHandle.svelte';
export { default as Series, type SeriesLine } from './Series.svelte';
export { default as Marks, type Mark } from './Marks.svelte';
export { default as Cursor } from './Cursor.svelte';
export { default as Threshold } from './Threshold.svelte';
export { default as Dimension } from './Dimension.svelte';
export { default as Tooltip } from './Tooltip.svelte';
export {
  getPlotContext,
  plotFrame,
  INITIAL_WIDTH,
  type PlotFrame,
  type PlotKind
} from './frame.svelte';
export { laneLayout, type LaneItem, type LaneLayout } from './lanes';
export { centerWindow, fitWindow, zoomWindow, type Domain } from './domainWindow';
export {
  shortFrequency,
  shortFrequencyRange,
  shortLength,
  shortNumber,
  shortPower
} from './format';
export { MARKER, REST, SERIES, orderedColors } from './colors';
export { measureText } from './measureText.svelte';
export type { PlotScale } from './ticks';
export { default as Label } from './Label.svelte';
export { freeSpans, type Box } from './labels';
