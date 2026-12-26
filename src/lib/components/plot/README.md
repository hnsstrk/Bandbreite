# Diagramme bauen

Bausteine für alle Diagramme. Alles kommt aus einem Import:

```ts
import { Axis, Plot, Series, plotFrame } from '$lib/components/plot';
```

Fertige Vorbilder: `charts/FSPLChart.svelte` (Diagramm) und
`widgets/InverseSquareWidget.svelte` (Widget).

## Regeln

- **Echte Pixel.** Kein `viewBox`. `Plot` misst seine Breite, die Skalen rechnen damit.
- **Schrift** ab 12 px, 11 px nur für graue Nebenangaben. Kein gedrehter Text.
- **Zu eng?** Weniger Marken, kleinerer Ausschnitt oder Umbruch. Nie kleinere Schrift.
- **Namen stehen am Objekt.** Eine Legende nur, wenn das nicht geht.
- **Striche:** Gitter und Achse 1 px, Kurve 2 px, Schwelle 1,5 px gestrichelt.

Farben (`colors.ts`):

| Zweck | Farbe |
| --- | --- |
| eingestellter Wert | `MARKER` (Orange), sonst nirgends |
| Kategorien | `SERIES[0]` bis `SERIES[2]`, höchstens drei |
| geordnete Reihe (Frequenz, Temperatur) | `orderedColors(n)`, Blaustufen |
| alles Übrige | `REST` (Grau) |
| Boden-, Raumwelle, Sichtlinie | `--color-ground-wave`, `--color-sky-wave`, `--color-line-of-sight` |
| gewählt, bedienbar | `--color-brand` |

`--color-series-4`, `-6`, `-7` und `-8` gelten nur für einzelne alte Fundstellen.

## Rahmen: Maße und Skalen

`plotFrame(width, optionen)` liefert `{ width, height, left, right, top, bottom, compact }`.
`left` bis `bottom` sind die **Kanten** der Zeichenfläche in px, nicht die Ränder.

| Option | Vorgabe | Bedeutung |
| --- | --- | --- |
| `kind` | `'curve'` | Höhe nach Art: `curve`, `scatter`, `scene`, `square` |
| `height` | nach Art | feste Höhe, z. B. Summe der Reihen |
| `top`, `right`, `bottom`, `left` | 28, 16, 32, 56 | Ränder in px |

- Namen rechts an Kurven: `right` auf etwa 80 setzen.
- Reihennamen links (`BandRow`, `LaneRow`, `Overview`): `left` auf etwa 74 setzen.
- Lange Achsenwerte („100 µW"): `left` auf etwa 74 setzen.
- `compact` ist unter 700 px wahr. Damit Zweitangaben weglassen.

Skalen sind `scaleLog` und `scaleLinear` aus `d3-scale`. Beide enden an den Kanten:

```ts
const x = $derived(scaleLog([1, 1e5], [frame.left, frame.right]));
const y = $derived(scaleLinear([0, 100], [frame.bottom, frame.top]));
```

## Bausteine

Reihenfolge im `Plot`, von hinten nach vorn: `Overview`, Achsen, `BandRow`,
`LaneRow`, `Threshold`, `Series`, `Cursor`, `Dimension`, `Marks`, `Tooltip`.
`Marks` muss nach `Cursor` stehen, sonst sind die Punkte nicht anklickbar.

### Plot

Das SVG. Nimmt auch jedes SVG-Attribut an.

| Eigenschaft | Bedeutung |
| --- | --- |
| `frame` | Ergebnis von `plotFrame()` |
| `bind:width` | gemessene Breite; Startwert `INITIAL_WIDTH` |
| `onhover?` | Zeiger als `{ x, y }` in px, `null` beim Verlassen |

### Axis

| Eigenschaft | Bedeutung |
| --- | --- |
| `scale`, `side` | Skala; `bottom`, `top`, `left` oder `right` |
| `format` | Zahl → Text, z. B. `shortLength` |
| `title?` | Größe und Einheit, z. B. „Dämpfung in dB" |
| `grid?` | Gitterlinien, Vorgabe `true` |
| `values?` | eigene Marken statt der automatischen |
| `at?` | Lage der Achslinie in px, wenn sie nicht am Rand der Zeichenfläche liegt |
| `cuts?` | senkrechte Linien in px, denen die Werte ausweichen |

Logarithmische Achsen richten sich nach dem Platz: unter 60 px je Dekade trägt jede dritte
Dekade einen Text, unter 0,8 Dekaden stehen runde Werte in gleichen Schritten.

### FrequencyAxis

Frequenzachse unten. Skala logarithmisch in Hz.

| Eigenschaft | Bedeutung |
| --- | --- |
| `scale` | Skala in Hz |
| `wavelength?` | zweite Achse mit Wellenlängen an der Oberkante |
| `grid?` | Vorgabe `true` |
| `at?` | Lage beider Achslinien `{ top, bottom }` in px |
| `cuts?` | wie bei `Axis` |

### Series

Alle Kurven in **einen** Aufruf geben, sonst weichen sich die Namen nicht aus.

| Eigenschaft | Bedeutung |
| --- | --- |
| `x`, `y` | Skalen |
| `lines` | `{ id, points: { x, y }[], color, label?, dashed? }[]`, Punkte in Einheiten der Skalen |

### Marks

Punkte mit Namen. Namen weichen Punkten, Kurven, Schwellen und der Marke aus.

| Eigenschaft | Bedeutung |
| --- | --- |
| `items` | `{ id, x, y, text, detail?, color?, r?, hollow?, priority? }[]`, `x` und `y` in **px** |
| `active?`, `onselect?` | gewählter Punkt; Rückruf macht die Punkte anklickbar |
| `onhidden?` | Zahl der Namen ohne Platz; dann als Satz unter das Diagramm |
| `sides?` | erlaubte Seiten in dieser Reihenfolge |
| `leader?` | längste Führungslinie in px, 0 = keine |
| `obstacles?` | eigene Hindernisse als `{ x0, y0, x1, y1 }[]` |

`r: 0` zeigt nur den Namen. Höhere `priority` bekommt zuerst Platz.

Balken statt Punkte zeichnet der Aufrufer selbst und ruft `placeLabels()` aus `labels.ts` auf:
`halfWidth` ist die halbe Balkenbreite, `r` die halbe Höhe, `leader` begrenzt die
Führungslinie je Name. Vorbild: `applications/applicationScene.svelte.ts`.

### Cursor

Der eingestellte Wert: orange Linie mit Fahne unter der Achse.
Ziehen, Klicken und Pfeiltasten (mit Umschalt größere Schritte).

| Eigenschaft | Bedeutung |
| --- | --- |
| `scale` | waagerechte Skala |
| `bind:value` | Wert in Einheiten der Skala |
| `label` | Name für Screenreader |
| `format` | Text der Fahne |
| `onchange?` | Rückruf statt `bind` |
| `readonly?` | nur anzeigen |
| `snap?` | Rundung, Vorgabe drei gültige Ziffern |
| `top?` | oberes Ende der Linie in px |

Bedienbar nur, wenn der Rahmen `interactive` trägt (siehe unten).

### Threshold

Gestrichelte Schwelle über die ganze Fläche. Der Name einer senkrechten Schwelle weicht
der Linie des `Cursor` auf die andere Seite aus. Geht das nicht, setzt die Linie am Namen aus.

| Eigenschaft | Bedeutung |
| --- | --- |
| `scale`, `value` | Skala und Wert |
| `label` | Name mit Wert, z. B. „Empfindlichkeit −90 dBm" |
| `axis?` | `'y'` waagerecht (Vorgabe), `'x'` senkrecht |
| `flip?` | bevorzugte Seite des Texts: unter statt über, links statt rechts der Linie |
| `color?` | Vorgabe Schriftfarbe |

### Dimension

Maßlinie, alles in px.

| Eigenschaft | Bedeutung |
| --- | --- |
| `from`, `to` | Anfang und Ende |
| `at` | Lage quer dazu |
| `label` | Maßzahl |
| `axis?` | `'x'` waagerecht (Vorgabe), `'y'` senkrecht |
| `color?` | Vorgabe graue Schriftfarbe |

### Tooltip

Letztes Kind im `Plot`. Zeigt nie die einzige Angabe: Die Werte stehen auch in der Wertetabelle.

| Eigenschaft | Bedeutung |
| --- | --- |
| `x`, `y` | Bezugspunkt in px |
| `title`, `lines?` | Kopfzeile und weitere Zeilen |
| `guide?` | graue Hilfslinie |

### BandRow

Eine Reihe Bandzellen (ITU, IEEE, NATO).

| Eigenschaft | Bedeutung |
| --- | --- |
| `bands` | `{ id, name, from, to, extent?, detail?, fill? }[]`; `extent` nennt den ganzen Bereich, wenn die Zelle nur einen Teil zeigt; `detail` als Liste: bei Enge entfällt das letzte zuerst; `fill` ist eine eigene Füllung (Verlauf, Muster) |
| `scale`, `y` | Skala; Oberkante in px |
| `label` | Reihenname links |
| `active?` | eingestellter Wert; die Zelle wird hellblau |
| `height?` | Vorgabe 28 |
| `overview?` | Zeile einer Übersicht: Die Marke läuft dahinter durch, das Band am eingestellten Wert behält seinen Namen immer |
| `range?` | Text des Bereichs im Hinweis, Vorgabe Frequenzbereich |
| `cuts?` | senkrechte Linien in px, denen die Namen ausweichen |

### LaneRow

Balken in Spuren (Dienste, Belegungen). Die Spuren rechnet der Aufrufer, weil ihre Höhe
in den Rahmen eingeht:

```ts
const layout = $derived(laneLayout(items, x)); // items: { id, name, from, to, detail? }[]
```

| Eigenschaft | Bedeutung |
| --- | --- |
| `layout` | Ergebnis von `laneLayout(items, skala, maxSpuren = 5)` |
| `y`, `label?`, `active?`, `range?` | wie bei `BandRow` |

`layout.height` ist die Höhe in px. `layout.dropped` und `layout.unlabelled` nennen,
was keinen Platz hatte: als Satz unter das Diagramm.

Die Skala braucht nur `left` und `right`. Beide hängen nicht von der Höhe ab. Deshalb zuerst
einen Rahmen für die Skala rechnen, dann `layout`, dann den endgültigen Rahmen mit `height`.

### Overview

Übersicht über den ganzen Bereich mit verschiebbarem Ausschnitt.

| Eigenschaft | Bedeutung |
| --- | --- |
| `scale` | Skala über den ganzen Bereich |
| `bind:window` | Ausschnitt `[von, bis]` |
| `regions` | Bereiche wie `bands` |
| `y`, `height?`, `label` | Lage, Höhe (32), Reihenname |
| `active?` | eingestellter Wert |
| `openTo?` | y, bis zu dem sich der Ausschnitt öffnet; `frame.top - 24`, wenn oben Wellenlängen stehen |
| `onchange?`, `range?` | Rückruf; Text des Bereichs |

`WindowHandle` ist nur der Rahmen mit Öffnung und Bedienung, ohne eigene Zellen
(`scale`, `bind:window`, `top`, `bottom`, `openTo?`, `range?`, `onchange?`). Damit liegt
der Ausschnitt über einer eigenen Zeichnung, siehe `spectrum/SpectrumFigure.svelte`.

Den Ausschnitt immer durch `fitWindow` lesen. So bleiben 110 px je Dekade:

```ts
let range = $state<Domain>([1e6, 1e11]);
let anchor = $state(100e6);
const shown = $derived(fitWindow(range, frame.right - frame.left, anchor));
```

`anchor` ist **nicht** der Wert des `Cursor`: Sonst wandert der Ausschnitt beim Ziehen unter
dem Zeiger weg. Neu setzen nur, wenn der Wert das Bild verlässt, siehe
`spectrum/spectrumView.svelte.ts`.

```svelte
<Overview scale={full} bind:window={() => shown, (next) => (range = next)} … />
```

Dazu `centerWindow(fenster, mitte, ganz)` und `zoomWindow(fenster, faktor, ganz)`.

## Texte

`shortFrequency`, `shortLength`, `shortPower`, `shortNumber` und `shortFrequencyRange`:
kurze Achsenwerte mit Vorsatz und Dezimalkomma. Für Fließtext und Tabellen weiter
`utils/formatting.ts`.

`measureText(text, größe = 12, strichstärke = 400)` gibt die Textbreite in px, falls ein
eigener Text Platz sucht. `freeSpans(von, bis, linien, abstand)` nennt die Stücke zwischen
senkrechten Linien.

Formelzeichen wie „P_r" setzen alle Texte dieser Bausteine tiefgestellt. In eigenem SVG:
`<text><Label text="P_r in dBm" /></text>`.

## Die beiden Rahmen

`ChartFrame` für Diagramme, `WidgetFrame` für Widgets. Der Aufbau ist gleich:
Titel, Ablesung, Bühne, Regler, Erklärkasten, Fußnote, Wertetabelle zum Aufklappen.
Die Regler stehen ab 1184 px Rahmenbreite neben der Bühne, sonst darunter.

| Aufgabe | `ChartFrame` | `WidgetFrame` |
| --- | --- | --- |
| Pflicht | `description` | `title`, `description` |
| Ablesung (`ResultCard`, wichtigste zuerst) | `readout` | `results` |
| Regler | `controls` | `controls` |
| Erklärkasten (`Callout`) | – | `note` |
| Regler immer unten | `stacked` | `stacked` |
| Wertetabelle `<table>` | `dataTable` | `dataTable` |
| Animation | – | `playable`, `playing`, `reducedMotion`, `ontoggle` |
| Diagramm selbst bedienbar | `interactive` | `interactive` |
| Kopf rechts | `actions` | – (Link kopieren ist fest) |

- **`interactive` setzen**, sobald `Cursor`, `Overview` oder `Marks` mit `onselect` darin
  stehen. Ohne die Angabe ist die Bühne für Screenreader ein Bild und die Bedienung unsichtbar.
- `children` bekommt die gemessene Bühnenbreite, 0 vor der Messung. Damit mehrere `Plot`s
  neben- oder untereinander stellen.
- Alte Diagramme mit `viewBox` laufen in beiden Rahmen weiter. Nach dem Umbau `minWidth` weglassen.

## Beispiel: Diagramm

```svelte
<script lang="ts">
  import { scaleLinear, scaleLog } from 'd3-scale';
  import ChartFrame from '$lib/components/charts/ChartFrame.svelte';
  import {
    Axis,
    INITIAL_WIDTH,
    Plot,
    Series,
    Threshold,
    Tooltip,
    orderedColors,
    plotFrame,
    shortFrequency,
    shortLength
  } from '$lib/components/plot';
  import { calculateFSPL } from '$lib/utils/calculations';
  import { formatLocaleNumber, formatPowerDb } from '$lib/utils/formatting';

  const FREQUENCIES = [433e6, 2.4e9, 28e9];
  const DISTANCES = [1, 10, 100, 1000, 10000];
  const COLORS = orderedColors(FREQUENCIES.length);

  let width = $state(INITIAL_WIDTH);
  const frame = $derived(plotFrame(width, { right: 80 }));
  const x = $derived(scaleLog([1, 1e4], [frame.left, frame.right]));
  const y = $derived(scaleLinear([20, 160], [frame.top, frame.bottom]));

  const lines = FREQUENCIES.map((hz, i) => ({
    id: String(hz),
    label: shortFrequency(hz),
    color: COLORS[i],
    points: DISTANCES.map((meters) => ({ x: meters, y: calculateFSPL(meters, hz) }))
  }));

  let hovered = $state<{ x: number; y: number } | null>(null);
</script>

<ChartFrame title="Freiraumdämpfung" description="Dämpfung in Dezibel über der Distanz für drei Frequenzen">
  <Plot {frame} bind:width onhover={(point) => (hovered = point)}>
    <Axis scale={x} side="bottom" format={shortLength} title="Distanz" />
    <Axis scale={y} side="left" format={(db) => formatLocaleNumber(db)} title="Dämpfung in dB" />
    <Threshold scale={y} value={120} label="Grenze 120 dB" />
    <Series {x} {y} {lines} />
    {#if hovered}
      {@const meters = x.invert(hovered.x)}
      <Tooltip
        {...hovered}
        guide
        title={shortLength(meters)}
        lines={FREQUENCIES.map((hz) => `${shortFrequency(hz)}: ${formatPowerDb(calculateFSPL(meters, hz))}`)}
      />
    {/if}
  </Plot>

  {#snippet dataTable()}
    <table>
      <caption>Freiraumdämpfung in dB</caption>
      <thead>
        <tr>
          <th scope="col">Distanz</th>
          {#each FREQUENCIES as hz (hz)}<th scope="col">{shortFrequency(hz)}</th>{/each}
        </tr>
      </thead>
      <tbody>
        {#each DISTANCES as meters (meters)}
          <tr>
            <th scope="row">{shortLength(meters)}</th>
            {#each FREQUENCIES as hz (hz)}<td>{formatPowerDb(calculateFSPL(meters, hz))}</td>{/each}
          </tr>
        {/each}
      </tbody>
    </table>
  {/snippet}
</ChartFrame>
```

## Beispiel: Widget

Rechnung in `XyzModel.ts` mit Test, hier nur Regler und Bühne.

```svelte
<script lang="ts">
  import { scaleLog } from 'd3-scale';
  import WidgetFrame from '$lib/components/knowledge/WidgetFrame.svelte';
  import {
    Axis,
    Cursor,
    INITIAL_WIDTH,
    MARKER,
    Marks,
    Plot,
    SERIES,
    Series,
    plotFrame,
    shortLength,
    shortPower
  } from '$lib/components/plot';
  import ResultCard from '$lib/components/ui/ResultCard.svelte';
  import Slider from '$lib/components/ui/Slider.svelte';
  import { SPREADING_LIMITS, densityCurve, spreadingAt } from '$lib/components/widgets/InverseSquareModel';

  const { min, max } = SPREADING_LIMITS.distanceM;
  const POWER_W = 1;
  const TABLE = [1, 10, 100, 1000, 10000];

  let distanceM = $state<number>(SPREADING_LIMITS.distanceM.default);
  let width = $state(INITIAL_WIDTH);
  const frame = $derived(plotFrame(width, { left: 74 }));
  const x = $derived(scaleLog([min, max], [frame.left, frame.right]));
  const y = $derived(scaleLog([1e-10, 1], [frame.bottom, frame.top]));

  const density = (meters: number) => spreadingAt(POWER_W, 0, meters).densityWPerM2;
  const lines = [
    {
      id: 'dichte',
      color: SERIES[0],
      points: densityCurve(POWER_W, 0, min, max).map((p) => ({ x: p.distanceM, y: p.densityWPerM2 }))
    }
  ];
</script>

<WidgetFrame title="Abstandsgesetz" description="Leistungsdichte über dem Abstand, doppelt logarithmisch" interactive>
  {#snippet results()}
    <ResultCard label="Leistungsdichte" value="{shortPower(density(distanceM))}/m²" emphasis="hero" />
  {/snippet}

  {#snippet controls()}
    <Slider label="Abstand" bind:value={distanceM} {min} {max} scale="log" format={(d) => shortLength(d)} />
  {/snippet}

  <Plot {frame} bind:width>
    <Axis scale={x} side="bottom" format={shortLength} title="Abstand" />
    <Axis scale={y} side="left" format={shortPower} title="Leistungsdichte je m²" />
    <Series {x} {y} {lines} />
    <Cursor scale={x} bind:value={distanceM} label="Abstand" format={shortLength} />
    <Marks
      items={[
        {
          id: 'aktuell',
          x: x(distanceM),
          y: y(density(distanceM)),
          text: `${shortPower(density(distanceM))}/m²`,
          color: MARKER,
          r: 5
        }
      ]}
    />
  </Plot>

  {#snippet dataTable()}
    <table>
      <caption>Leistungsdichte bei 1 W</caption>
      <thead>
        <tr><th scope="col">Abstand</th><th scope="col">Leistungsdichte</th></tr>
      </thead>
      <tbody>
        {#each TABLE as meters (meters)}
          <tr><th scope="row">{shortLength(meters)}</th><td>{shortPower(density(meters))}/m²</td></tr>
        {/each}
      </tbody>
    </table>
  {/snippet}
</WidgetFrame>
```

## Eigene Formen

Szenen, Richtdiagramme und Balken sind normales SVG im `Plot`: `<circle>`, `<path>`, `<rect>` mit
Koordinaten aus den Skalen. `<text>` erbt 12 px und die graue Schriftfarbe. Farben nur als
`var(--color-…)`.

## Prüfen

- 390 und 1440 px, hell und dunkel, Bild ansehen.
- Kleinste Schrift 12 px, keine Überschneidung, nichts abgeschnitten.
- Regler ganz links und ganz rechts: Bleibt der Punkt im Bild?
- Seite ohne JavaScript: Diagramm muss auch vorgerendert erscheinen, also kein
  `window` oder `document` außerhalb von `$effect`.
- Tests der Bausteine: `src/tests/plot.test.ts`.
