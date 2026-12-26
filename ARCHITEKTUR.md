# Bandbreite — Architektur & Elementreferenz

Gemeinsame Referenz zur eindeutigen Identifikation aller Elemente. Jedes Element hat eine **ID** in eckigen Klammern (z. B. `[C-FSPL]`), die wir zur Kommunikation verwenden. Bestehende IDs bleiben stabil, auch wenn eine Datei umgebaut oder aufgeteilt wurde.

**Stand:** Dezember 2026, nach dem Umbau aller Seiten und Diagramme. Anlass und Entscheidungen stehen in `docs/NEUBAU-2026-12.md`, die Vorgeschichte in `docs/REWORK-2026-09.md`.

**Keine Zeilen- und Dateizahlen je Ordner.** Sie veralten mit jeder Änderung. Stattdessen gilt „**max. 300 Zeilen je Komponente**". `[T-CONV-RULES]` (`src/tests/conventions.test.ts`) prüft das maschinell, zusammen mit „nur Tokens, keine Hex-Farben" und „Trailing Slash in der Navigations-Registry".

---

## Geschützte Kernelemente

Die folgenden fünf Komponenten sind die **Kernidee der Anwendung**. Sie dürfen **niemals** entfernt, ersetzt oder in ihrer Funktion verändert werden, ohne vorher explizit beim Benutzer nachzufragen.

- **`[C-SPECTRUM]`** — EM-Spektrum-Visualisierung (das Hauptdiagramm)
- **`[C-FREQCONV]`** — Frequenz ↔ Wellenlänge Konverter
- **`[C-POWCONV]`** — Leistungskonverter (W ↔ dBm)
- **`[C-RANGE]`** — Reichweitenrechner (TX/RX)
- **`[C-BANDINFO]`** — Bandzuordnung für Frequenzen

Diese Kombination — Spektrum oben, darunter die Werkzeuge — ist das Herzstück. Erweiterungen sind willkommen, aber der Kern bleibt unangetastet.

> **Der Schutz gilt dem Verhalten und dem Erscheinungsbild, nicht der Dateigrenze.** Er umfasst auch die Bausteine, aus denen die fünf bestehen:
>
> - Spektrum: alle Dateien in `spectrum/` und `spectrumBands.ts`
> - Konverter: `[C-FIELDPAIR]` und `[C-UNITFIELD]`

> **Umbau Dezember 2026:** Die fünf Kernelemente wurden nach freigegebenen Entwürfen neu gezeichnet. Ihre Funktionen blieben erhalten. `[C-BANDINFO]` steht jetzt auf `[R-SPEK]` und auf `[R-KONV-FREQ]`; die frühere Seitenleiste auf `[R-SPEK]` ist entfallen.

---

## Sitemap

Quelle der Wahrheit ist `NAV_TREE` in `[D-NAV]` (`src/lib/data/navigation.ts`). Alle Routen enden auf `/` (`trailingSlash: 'always'`), alle Seiten sind prerendered (`adapter-static`, `strict: true`).

| Bestand | Anzahl |
|---|---|
| Navigationsknoten, davon einer `hidden` | 48 |
| Detailseiten der Lernpfade | 4 |
| **Seiten insgesamt** | **52** |
| Weiterleitungen (308) | 8 |

**Der Baum bestimmt, wohin eine Seite gehört, nicht ihre Adresse.** Vier Seiten stehen deshalb in einem anderen Bereich, als ihr Pfad vermuten lässt. Sie sind mit ⤷ markiert. Die Adressen blieben, damit alte Links gelten.

```
bandbreite.online-resources.de
│
├── /                                       Startseite                              [R-HOME]
│
├── Spektrum
│   └── /spektrum/                          Spektrum mit Werkzeugen (Kernseite)     [R-SPEK]
│
├── Nachschlagen
│   └── /datenbanken/                       Bereichsseite mit Schnellreferenz       [R-DB]
│       ├── /datenbanken/frequenzbaender/   Frequenzbänder                          [R-DB-FREQ]
│       ├── /datenbanken/funkdienste/       Funkanwendungen                         [R-DB-DIENST]
│       ├── /datenbanken/sender/            Senderdatenbank                         [R-DB-SEND]
│       ├── ⤷ /wissen/funktechnik/notfrequenzen/   Notfrequenzen                    [R-WISS-FUNK-NOT]
│       ├── ⤷ /wissen/mathematik/           Formelsammlung                          [R-WISS-MATH]
│       ├── ⤷ /wissen/glossar/              Glossar, 92 Begriffe                    [R-WISS-GLOS]
│       └── /datenbanken/historie/          Fernmeldegeschichte                     [R-DB-HIST]
│
├── Rechnen
│   └── /rechner/                           Bereichsseite                           [R-RECH]
│       ├── Umrechnen
│       │   ├── ⤷ /konverter/frequenz/      Frequenz und Wellenlänge                [R-KONV-FREQ]
│       │   └── /rechner/dezibel/           Dezibel und Pegel                       [R-DEZ]
│       ├── Funkstrecke
│       │   ├── /rechner/fspl/              Freiraumdämpfung                        [R-FSPL]
│       │   ├── /rechner/link-budget/       Link-Budget                             [R-LINK]
│       │   ├── /rechner/fresnel/           Fresnel-Zone                            [R-FRESN]
│       │   └── /rechner/radiohorizont/     Radiohorizont                           [R-HORIZ]
│       ├── Antenne und Radar
│       │   ├── /rechner/antennengewinn/    Antennengewinn                          [R-ANTGAIN]
│       │   └── /rechner/radar/             Radar-Reichweite                        [R-RADAR]
│       └── Signal und Material
│           ├── /rechner/kanalkapazitaet/   Kanalkapazität                          [R-KANAL]
│           └── /rechner/skin-tiefe/        Skin-Tiefe                              [R-SKIN]
│
├── Verstehen
│   └── /wissen/                            Bereichsseite                           [R-WISS]
│       ├── /wissen/lernpfade/              Vier Lernpfade                          [R-WISS-LERN]
│       │   └── /wissen/lernpfade/[slug]/   Detailseite je Pfad (4 Seiten)          [R-WISS-LERN-DET]
│       ├── /wissen/grundlagen/             Kapitelübersicht Grundlagen             [R-WISS-GRUND]
│       │   ├── …/em-wellen/                Elektromagnetische Wellen               [R-WISS-GRUND-EMW]
│       │   ├── …/dezibel/                  Dezibel und Pegel                       [R-WISS-GRUND-DB]
│       │   └── …/leistung-und-pegel/       Leistung, EIRP und Feldstärke           [R-WISS-GRUND-PEG]
│       ├── /wissen/wellenausbreitung/      Wellenausbreitung                       [R-WISS-WELL]
│       │   ├── …/ionosphaere/              Ionosphärische Ausbreitung              [R-WISS-WELL-ION]
│       │   └── …/daempfung/                Atmosphärische Dämpfung                 [R-WISS-WELL-DAEMPF]
│       ├── /wissen/antennen/               Antennen                                [R-WISS-ANT]
│       ├── /wissen/modulation/             Modulation                              [R-WISS-MOD]
│       ├── /wissen/radar/                  Kapitelübersicht Radartechnik           [R-WISS-RAD]
│       │   ├── …/grundlagen/               Radar-Grundlagen                        [R-WISS-RAD-GRUND]
│       │   ├── …/verfahren/                Radarverfahren                          [R-WISS-RAD-VERF]
│       │   └── …/sekundaerradar/           Sekundärradar                           [R-WISS-RAD-SSR]
│       └── /wissen/funktechnik/            Kapitelübersicht Funkdienste            [R-WISS-FUNK]
│           ├── …/funkdienste/              Frequenzplan und Zuweisung              [R-WISS-FUNK-DIENST]
│           ├── …/rundfunk/                 Rundfunk                                [R-WISS-FUNK-RUND]
│           ├── …/mobilfunk/                Mobilfunk                               [R-WISS-FUNK-MOBIL]
│           ├── …/amateurfunk/              Amateurfunk                             [R-WISS-FUNK-AFU]
│           ├── …/seefunk/                  Seefunk                                 [R-WISS-FUNK-SEE]
│           ├── …/flugfunk/                 Flugfunk                                [R-WISS-FUNK-FLUG]
│           ├── …/satellitenfunk/           Satellitenfunk                          [R-WISS-FUNK-SAT]
│           └── …/bos/                      BOS-Funk                                [R-WISS-FUNK-BOS]
│
├── Fußzeile
│   ├── /service/quellen/                   Quellen & Stand                         [R-SERV-QUELL]
│   └── /service/sitemap/                   Sitemap                                 [R-SERV-MAP]
│
└── /suche/                                 Ergebnisseite (hidden)                  [R-SUCHE]
```

`[R-SUCHE]` trägt im Knoten das Flag `hidden: true`. Die Seite ist verlinkbar und prerendert, fehlt aber in Menü, Bereichsseiten, Kapitelblättern und Suchindex. Nur `[R-SERV-MAP]` führt sie auf.

`[R-WISS-LERN-DET]` sind bewusst **keine** Navigationsknoten. Die vier Detailseiten entstehen über `entries()` aus `LEARNING_PATHS` (`[D-LEARN]`); Menü und Sitemap holen sie sich über `entriesOf()` aus `[C-NAVROWS]`.

### Weiterleitungen

Alle acht antworten mit `redirect(308)` in `+page.ts`. Die ID links steht für die alte Adresse.

| ID | alt | neu | Grund |
|---|---|---|---|
| `[R-SPEK-ION]` | `/spektrum/ionosphaere/` | `/wissen/wellenausbreitung/ionosphaere/` | Umzug, September 2026 |
| `[R-SPEK-DAEMPF]` | `/spektrum/daempfung/` | `/wissen/wellenausbreitung/daempfung/` | Umzug, September 2026 |
| `[R-SPEK-EXP]` | `/spektrum/explorer/` | `/spektrum/` | im Spektrum aufgegangen |
| `[R-WISS-FREQ]` | `/wissen/frequenzbaender/` | `/datenbanken/frequenzbaender/` | Umzug in die Datenbanken |
| `[R-SPEK-APP]` | `/spektrum/anwendungen/` | `/datenbanken/funkdienste/` | zusammengeführt, Dezember 2026 |
| `[R-SPEK-POW]` | `/spektrum/sendeleistungen/` | `/datenbanken/funkdienste/` | zusammengeführt, Dezember 2026 |
| `[R-KONV]` | `/konverter/` | `/rechner/` | Bereichsseite mit nur einem Eintrag entfallen |
| `[R-SERV]` | `/service/` | `/service/quellen/` | Bereichsseite entfallen, Ziele stehen in der Fußzeile |

### Was zeigen die Seiten?

**`[R-SPEK]` Spektrum** — die Kernseite, von oben nach unten:

1. `[C-SPECTRUM]` über die volle Breite
2. „Umrechnen": `[C-FREQCONV]`, `[C-POWCONV]` und `[C-RANGE]` nebeneinander
3. „Bandtafel": `[C-BANDINFO]` mit allen Namen der Frequenz, daneben Kennwerte `[C-BANDFACTS]` und Anwendungen `[C-BANDAPPS]` des gewählten Bandes
4. `[C-RELTOP]`

Alle Werkzeuge teilen sich eine Frequenz. `?f=<Hertz>` setzt den Startwert, sonst gelten 100 MHz.

**`[R-HOME]` Startseite** — `h1` mit einem Satz und dem Suchfeld `[C-PORTSEARCH]`, darunter der Spektrumstreifen `[C-PORTSPEC]`, die Bereiche `[C-PORTAREAS]` und die Lernpfade `[C-PORTPATHS]`. Jede Seite steht genau einmal.

**`[R-DB-DIENST]` Funkanwendungen** — ersetzt drei frühere Seiten: die Datenbank der Anwendungen, „Anwendungen im Spektrum" und „Sendeleistungen". Ein Diagramm zeigt jede Anwendung als Balken über ihrem Frequenzbereich, auf der Höhe ihrer Leistung. Die Liste darunter folgt demselben Filter. Bausteine: `[C-APPDB]`.

**Bereichsseiten** (`[R-RECH]`, `[R-WISS]`, `[R-WISS-FUNK]`, `[R-DB]`) — `[C-HUBPAGE]` mit den Einträgen aus `getHubChildren()`. `[R-DB]` ergänzt die Schnellreferenz `[C-QUICKREF]`. `[R-WISS-GRUND]` und `[R-WISS-RAD]` sind Kapitelübersichten mit eigenem Text aus `src/lib/content`.

**Rechnerseiten** — eine Komponente auf dem Gerüst `[C-CALCSHELL]` und `[C-RELTOP]`. Der Rechner hält seinen Zustand in der URL (`?f=…`), siehe `[U-URL]`.

**Wissen-Kapitel** — der Inhalt liegt als Daten in `src/lib/content`, `[C-ARTLAY]` rendert ihn im Artikelraster. Zwei Betriebsarten:

- **Datenbetrieb:** Die Routendatei übergibt nur den Artikel.
- **Markup-Betrieb:** `[R-WISS-MOD]`, `[R-WISS-ANT]` und die Funktechnik-Kapitel setzen ihre Fachbausteine selbst zwischen die Abschnitte.

**Datenbank-Seiten** — Tabelle plus Filter; die Daten kommen unverändert aus `src/lib/data`.

**`[R-SUCHE]` Ergebnisseite** — liest `?q=` clientseitig, gruppiert alle Treffer nach Typ und bietet Filter mit Zählern, den Frequenz-Modus und Vorschläge für den Nulltrefferfall.

---

## Komponenten

Alle Komponenten liegen unter `src/lib/components/`. Pfadangaben sind relativ dazu.
Regel: **max. 300 Zeilen** je Komponente; Logik wandert in eine `.svelte.ts` bzw. `.ts` daneben.

### Spektrum (`spectrum/`)

Die Bausteine der Kernseite, mitgeschützt mit `[C-SPECTRUM]`.

- **`[C-SPECTRUM]`** — `spectrum/SpectrumOverview.svelte` — **geschützt**
  Vollständiges Spektrum von 3 Hz bis 30 ZHz: Ablesung, Bedienleiste, Diagramm. Die Frequenz lässt sich im Diagramm ziehen.
  Props: `frequencyHz` (`$bindable`), `onchoose?`
- **`[C-SPECFIG]`** — `spectrum/SpectrumFigure.svelte` — das Diagramm mit den Reihen ITU, IEEE, NATO, Funkdienste und Ausbreitung. Props: `frequencyHz` (`$bindable`), `view`, `onchoose?`
- **`[C-SPECCTRL]`** — `spectrum/SpectrumControls.svelte` — Reihen ein- und ausblenden, Ausschnitt wählen, zoomen.
- **`[C-SPECREAD]`** — `spectrum/SpectrumReadout.svelte` — Ablesung über dem Diagramm: Frequenz, Wellenlänge, Band.
- **`[C-SPECSTRIP]`** — `spectrum/SpectrumStrip.svelte` · `stripLayout.ts` — Übersichtsstreifen des ganzen Spektrums. Derselbe Streifen steht auf Startseite, Spektrum und Frequenzrechner.
- **`[C-IEEEROW]`** — `spectrum/IeeeRow.svelte` — Reihe der IEEE-Bänder mit Hinweis unter 3 MHz. Verwendet im Übersichtsstreifen und im Diagramm der Funkanwendungen.
- **`[C-SPECPLACE]`** — `spectrum/SpectrumPlace.svelte` — Lage einer Frequenz auf dem Streifen, ohne Bedienung. Props: `frequencyHz`
- **`[C-SPECPROP]`** — `spectrum/PropagationRow.svelte` — Reihe der Ausbreitungsarten.
- **`[C-BANDFACTS]`** — `spectrum/BandFacts.svelte` — Kennwerte des gewählten Bandes. Props: `frequencyHz`, `band`
- **`[C-BANDAPPS]`** — `spectrum/BandApplications.svelte` — Anwendungen im gewählten Band. Props: `band`, `frequencyHz`
- **`[C-SPECSTATE]`** — `spectrum/spectrumView.svelte.ts` — `SpectrumView`: Ausschnitt, sichtbare Reihen, Zoom (`zoomAround()`).
- **`[C-SPECDATA]`** — `spectrum/spectrumData.ts` — Reihen, Vorgaben für den Ausschnitt und Nachschlagen: `bandsAt()`, `mainBand()`, `bandHeading()`.
- **`[C-SPECLAYOUT]`** — `spectrum/figureLayout.ts` — Höhen der Reihen, Treffer unter dem Zeiger, Hinweistexte.
- **`[C-SPECBANDS]`** — `spectrumBands.ts` — `EXTENDED_EM_BANDS` und der Farbverlauf des sichtbaren Lichts.

### Funkanwendungen (`applications/`)

- **`[C-APPDB]`** — `applications/ApplicationExplorer.svelte` — Bedienung, Diagramm und Liste von `[R-DB-DIENST]`. Props: `view`
- **`[C-APPCTRL]`** — `applications/ApplicationControls.svelte` — Suche, Kategorie, Ausschnitt.
- **`[C-APPFIG]`** — `applications/ApplicationFigure.svelte` — Balken über Frequenz und Leistung; Zustand `applicationScene.svelte.ts`, Lage der Balken `applicationLayout.ts`.
- **`[C-APPLIST]`** — `applications/ApplicationList.svelte` — sortierbare Liste. Props: `view`, `onshow`
- **`[C-APPPANEL]`** — `applications/ApplicationFacts.svelte` — Angaben zu einem Eintrag; Texte aus `applicationText.ts`. Props: `entry`, `onshow`, `onclose`, `onlist`
- **`[C-APPKEY]`** — `applications/PowerKey.svelte` · `applications/PowerShape.svelte` — Zeichenerklärung der drei Balkenformen.
- **`[C-APPLOGIC]`** — `applications/applicationView.svelte.ts` (`ApplicationView`, liest und schreibt die URL) · `applications/applicationModel.ts` (Leistung lesen, suchen, sortieren)

Die Form des Balkens sagt, was die Leistung bedeutet:

- **gefüllt:** abgestrahlte Leistung
- **offen:** Leistung am Sender, ohne Antenne
- **schraffiert oder gestrichelt:** Wert wird noch geprüft (Feld `pruefung`)

### Zeichenbausteine (`plot/`)

Gemeinsame Bausteine aller Diagramme und Szenen. Import über `$lib/components/plot`. Regeln, Props und Beispiele stehen in **`src/lib/components/plot/README.md`**.

| ID | Datei | Zweck |
|---|---|---|
| `[C-PLOT]` | `plot/Plot.svelte` · `frame.svelte.ts` | SVG in echten CSS-Pixeln; `plotFrame()` rechnet Breite, Höhe und Ränder |
| `[C-STAGE]` | `plot/Stage.svelte` | gemeinsamer Aufbau von `[C-CHARTFRAME]` und `[C-WIDGFRAME]`; nicht direkt verwenden |
| `[C-AXIS]` | `plot/Axis.svelte` · `plot/FrequencyAxis.svelte` · `ticks.ts` | Achsen mit Gitter; Frequenzachse mit Wellenlänge |
| `[C-SERIES]` | `plot/Series.svelte` · `plot/Marks.svelte` | Kurven und benannte Punkte |
| `[C-CURSOR]` | `plot/Cursor.svelte` · `plot/Threshold.svelte` · `plot/Dimension.svelte` · `pointerValue.ts` | eingestellter Wert, Schwelle, Maßlinie |
| `[C-BANDROW]` | `plot/BandRow.svelte` · `plot/LaneRow.svelte` · `lanes.ts` | Bänder in einer Reihe oder in Spuren |
| `[C-OVERVIEW]` | `plot/Overview.svelte` · `plot/WindowHandle.svelte` · `domainWindow.ts` | Übersicht mit verschiebbarem Ausschnitt |
| `[C-LABEL]` | `plot/Label.svelte` · `plot/Tooltip.svelte` · `labels.ts` · `measureText.svelte.ts` | Beschriftung ohne Überlappung, Formelzeichen mit Tiefstellung |
| `[C-PLOTFMT]` | `plot/format.ts` | Kurzformate: `shortFrequency()`, `shortLength()`, `shortPower()`, `shortNumber()` |
| `[C-PLOTCOL]` | `plot/colors.ts` | `MARKER`, `SERIES`, `REST`, `orderedColors()` |

### Layout (`layout/`)

Der Kopf besteht aus zwei flachen Zeilen von zusammen 80 px und bleibt beim Rollen stehen. Zeile 1 zeigt die vier Bereiche, Zeile 2 die Seiten des aktuellen Bereichs.

- **`[C-HEADER]`** — `layout/Header.svelte` — setzt die Zeilen zusammen. Props: `onsearch`
- **`[C-HEADERROW]`** — `layout/HeaderRow.svelte` — Zeile 1: Name, Bereiche aus `NAV_AREAS`, „Alle Seiten", `[C-SEARCHTRIG]`, `[C-THEME]`.
- **`[C-SECTIONROW]`** — `layout/SectionRow.svelte` — Zeile 2: Seiten des Bereichs, in einem Kapitel dessen Unterseiten, dazu `[C-SECTIONSMENU]`.
- **`[C-SECTIONSMENU]`** — `layout/SectionsMenu.svelte` · `pageSections.svelte.ts` — „Auf dieser Seite": Abschnitte der Seite, der aktuelle ist markiert.
- **`[C-PATHROW]`** — `layout/PathRow.svelte` — ersetzt Zeile 2, solange ein Lernpfad aktiv ist **und** die Seite zu ihm gehört: Schritt, Lernziel, Zurück, Weiter, Erledigt, Verlassen.
- **`[C-ALLPAGES]`** — `layout/AllPages.svelte` — Tafel „Alle Seiten", auf schmalen Schirmen das ganze Menü. Props: `open`, `pathname`
- **`[C-NAVROWS]`** — `layout/navRows.ts` — `entriesOf()`, `sectionRow()`, `areaCurrent()`: welche Einträge in welcher Zeile stehen.
- **`[C-HEADERLOGIC]`** — `layout/headerLogic.svelte.ts` — `HeaderSheets` (höchstens ein Blatt offen), Tastatur- und Fokusführung.
- **`[C-PALETTE]`** — `layout/CommandPalette.svelte`
  Command-Palette (Strg/⌘ + K): Suche über Seiten, Widgets, Bänder, Dienste, Sender und Glossar. Dazu ein Frequenz-Modus („2,4 GHz" ergibt passende Bänder, Dienste und Rechner) und der Weg zu allen Treffern auf `[R-SUCHE]`.
  Props: `open` (`$bindable`)
- **`[C-CMDLOGIC]`** — `layout/commandPaletteLogic.svelte.ts` — Trefferaufbereitung, Frequenzaktionen, Deep-Link-Ziele, zuletzt Gewähltes.
- **`[C-SEARCHDLG]`** — `layout/searchDialog.svelte.ts` — gemeinsamer Öffnungszustand der Palette.
- **`[C-SEARCHTRIG]`** — `layout/SearchTrigger.svelte` — Schaltfläche, die die Palette öffnet. Props: `onopen`
- **`[C-THEME]`** — `layout/ThemeToggle.svelte` — hell / dunkel / System, Präferenz in `localStorage`.
- **`[C-FOOTER]`** — `layout/Footer.svelte` — Fußzeile mit `FOOTER_NODES`.

Brotkrümel gibt es nicht mehr sichtbar. Suchmaschinen bekommen sie weiter als JSON-LD aus `[C-META]`.

### UI-Bibliothek (`ui/`)

Die Bausteine des Design-Systems. Details, Props-Tabellen und Beispiele: **`STYLE_GUIDE.md`**.
Regel: Diese Komponenten verwenden **nur Tokens**, keine festen Farbwerte.

| ID | Datei | Zweck | Wichtigste Props |
|---|---|---|---|
| `[C-ICON]` | `ui/Icon.svelte` | Strich-Icons aus `[C-ICONS]`, `stroke="currentColor"` | `name`, `size?`, `label?` |
| `[C-ICONS]` | `ui/icons.ts` | Icon-Katalog (Pfaddaten), Typ `IconName` | — |
| `[C-BTN]` | `ui/Button.svelte` | Schaltfläche oder Link | `variant?`, `size?`, `href?`, `icon?`, `iconOnly?`, `pressed?`, `loading?` |
| `[C-BADGE]` | `ui/Badge.svelte` | Statusetikett | `tone?`, `variant?`, `dot?`, `icon?` |
| `[C-MATHTEXT]` | `ui/MathText.svelte` | Text mit tiefgestellten Formelzeichen aus `[U-SUBSCRIPT]` | `text` |
| `[C-SECHEAD]` | `ui/SectionHeader.svelte` | Abschnittsüberschrift mit Anker | `title`, `level?`, `id?`, `eyebrow?`, `description?` |
| `[C-CALLOUT]` | `ui/Callout.svelte` | Hinweis-, Warn-, Formelkasten | `tone?`, `title?`, `source?`, `collapsible?` |
| `[C-SELECT]` | `ui/Select.svelte` | Auswahlfeld | `label?`, `value`, `options`, `error?`, `onchange?` |
| `[C-SLIDER]` | `ui/Slider.svelte` | Schieberegler, linear oder logarithmisch | `label`, `value`, `min`, `max`, `scale?`, `format?` |
| `[C-NUMIN]` | `ui/NumberInput.svelte` | Zahlenfeld mit Einheitenwahl, Regler und Presets | `label`, `value`, `unit?`, `units?`, `min?`, `max?`, `slider?`, `presets?` |
| `[C-NUMLOGIC]` | `ui/numberInputLogic.svelte.ts` | Parsen (Komma **und** Punkt), Skalen, `pickBestUnit()`, Grenzwertprüfung | — |
| `[C-NUMPRESET]` | `ui/NumberInputPresets.svelte` | Preset-Chips innerhalb von `[C-NUMIN]` | `presets`, `value`, `onselect` |
| `[C-TABS]` | `ui/Tabs.svelte` | Reiterleiste mit Panel-Snippet | `tabs`, `active`, `panel`, `variant?` |
| `[C-RESULT]` | `ui/ResultCard.svelte` | Ergebnisanzeige mit Kopierfunktion | `label`, `value`, `unit?`, `tone?`, `emphasis?`, `copyable?` |
| `[C-FORMULA]` | `ui/FormulaBlock.svelte` | Formel als Unicode oder MathML, mit Zeichenlegende | `formula?`, `math?`, `alt?`, `variables?` |
| `[C-HERO]` | `ui/PageHero.svelte` | Seitenkopf: `h1`, eine Zeile Lead, kleine Meta-Zeile — `kicker`, `icon`, `badge` und Aktionen bleiben als Props gültig, aber wirkungslos | `title`, `lead?`, `meta?` |
| `[C-TOC]` | `ui/TableOfContents.svelte` | nummerierter Inhalt am Kapitelanfang; beim Lesen übernimmt `[C-SECTIONSMENU]` | `items`, `title?` |
| `[C-GOALS]` | `ui/LearningGoals.svelte` | Lernziel-Block eines Kapitels | `goals`, `title?`, `level?` |
| `[C-RELTOP]` | `ui/RelatedTopics.svelte` | „Verwandte Themen" aus `[D-REL]` — kein Handpflege-Markup | `href`, `title?`, `max?` |
| `[C-META]` | `ui/Metadata.svelte` | Einzige Stelle für `<head>`: Titel, Description, canonical, og/twitter, JSON-LD-Breadcrumbs | `title?`, `description?`, `image?` |
| `[C-TOOLTIP]` | `ui/InfoTooltip.svelte` | Begriffserklärung aus `[D-EXPLAIN]` | `title`, `short`, `detailed?` |
| `[C-TXDB]` | `ui/TransmitterDatabase.svelte` | Senderdatenbank: Suche, Filter, Sortierung | `onSelectFrequency?` |
| `[C-TXFILT]` | `ui/TransmitterFilters.svelte` | Filterleiste zu `[C-TXDB]` | `query`, `group`, `subtype`, `sortKey`, … |
| `[C-TXDET]` | `ui/TransmitterDetails.svelte` | Detailkarte eines Senders | `transmitter`, `onclose` |
| `[C-TXLOGIC]` | `ui/transmitterDatabaseLogic.svelte.ts` | Filter- und Sortierlogik (testbar, ohne DOM) | — |

### Rechner (`calculators/`)

Alle neun Rechner stehen auf demselben Gerüst `[C-CALCSHELL]` und haben dazu ein Logikmodul `<name>.svelte.ts`, das Parameter-Spezifikation (`*_PARAMS`), Presets, Grenzwerte und die reine Rechenkette enthält. Die Logikmodule sind ohne DOM testbar.

- **`[C-CALCSHELL]`** — `calculators/CalculatorShell.svelte` — Titel (Name aus `NAV_TREE`), Vorgaben, Ergebnisleiste `CalculatorResult`, Eingaben links, Diagramm rechts, Zusatzabschnitte, Formel und Verweise `CalculatorFormula`.
  Props: `href`, `state`, `result`, `verdict?`, `readings`, `notice?`, `about`, `formulas`, `quantities`, `source` · Snippets: `presets`, `inputs`, `chart`, `children`
- **`[C-CALCSTATE]`** — `calculators/calculatorState.svelte.ts` — `CalculatorState(*_PARAMS)`: Werte in der URL, `apply()`, `reset()`, `generation`
- **`[C-CALCFIELD]`** — Eingaben des Gerüsts, alle in `calculators/`: `CalculatorField` (Regler, Zahlenfeld, Einheit), `CalculatorChoice`, `CalculatorToggle` und `CalculatorGroup`; `CalculatorSection` für Zusatzabschnitte mit eigenen Eingaben

- **`[C-FSPL]`** — `calculators/FSPLCalculator.svelte` · Logik `fspl.svelte.ts`
  Freiraumdämpfung; Diagramm `[C-FSPLCHART]` mit Mehrfrequenz-Vergleich.
  URL: `?f` (Hz), `?d` (m), `?multi`
- **`[C-LINKBUDGET]`** — `calculators/LinkBudgetCalculator.svelte` · Logik `linkBudget.svelte.ts`
  Eingaben `[C-LBIN]`, Wetter `[C-LBATM]`, Bilanz `linkBudgetBalance.ts`, Wetterstufen `linkWeather.ts`, Pegelplan `[C-LEVELPLAN]`. Erde–Raum-Pfad mit Elevationswinkel.
  URL: `?pt,gt,lt,d,f,gr,lr,s,fade,misc,atm,path,el`
- **`[C-RADAR]`** — `calculators/RadarRangeCalculator.svelte` · Logik `radarRange.svelte.ts`
  Radargleichung mit Systemverlusten; Eingaben `[C-RADARIN]`, Diagramm `[C-RADARCHART]`, Impulsparameter `[C-RADARPULSE]` (Doppler, Auflösung, eindeutige Entfernung).
  URL: `?f,pt,g,rcs,smin,l`
- **`[C-CHANNEL]`** — `calculators/ChannelCapacityCalculator.svelte` · Logik `channelCapacity.svelte.ts`
  Shannon-Hartley mit Vergleich der Modulationen; Diagramm `[C-SHANNON]`. URL: `?b` (Hz), `?snr` (dB)
- **`[C-SKIN]`** — `calculators/SkinDepthCalculator.svelte` · Logik `skinDepth.svelte.ts`
  Skin-Tiefe mit Gültigkeitsprüfung der Guter-Leiter-Näherung; Diagramm `[C-SKINCHART]`. URL: `?f,sigma,eps`
- **`[C-FRESNEL]`** — `calculators/FresnelZoneCalculator.svelte` · Logik `fresnelZone.svelte.ts`
  Fresnel-Radius, Hindernisfreiheit und Messerschneiden-Dämpfung; Geländeschnitt `[C-FRESDIAG]`. URL: `?f,d,o,ha,ho,z2`
- **`[C-ANTGAIN]`** — `calculators/AntennaGainCalculator.svelte` · Logik `antennaGain.svelte.ts`
  Parabolgewinn, Halbwertsbreite, Wirkfläche, Fernfeldabstand, dBi ↔ dBd; Richtdiagramm `[C-GAINPATTERN]`. URL: `?d,f,eta,g`
- **`[C-HORIZON]`** — `calculators/RadioHorizonCalculator.svelte` · Logik `radioHorizon.svelte.ts`
  Radiohorizont mit k-Faktor (Sub-/Standard-/Superrefraktion); Geländeschnitt `[C-HORIZONDIAG]`. URL: `?h1,h2,k`
- **`[C-DECIBEL]`** — `calculators/DecibelCalculator.svelte` · Logik `decibelCalculatorLogic.svelte.ts`
  Verhältnisse, Absolutpegel dBm/dBW/dBµV, sechsstufige Pegelkette (`[C-LEVELPLAN]`), Eingaben `[C-DBIN]` und Merkregeln `[C-DBMEMO]`. URL: `?l,z,r,c=20,-3,12,…`
- **`[C-CALCACT]`** — `calculators/CalculatorActions.svelte` — „Link kopieren" und „Zurücksetzen". Props: `shareLink`, `canReset?`, `onreset`
- **`[C-PRESETCHIP]`** — `calculators/PresetChips.svelte` · Logik `presetChipsLogic.svelte.ts` — Preset-Leiste. Props: `label`, `presets`, `value`, `onselect`

Unterkomponenten: `[C-LBIN]` `LinkBudgetInputs`, `[C-LBATM]` `LinkBudgetAtmosphere`, `[C-RADARIN]` `RadarRangeInputs`, `[C-RADARPULSE]` `RadarPulseParameters`, `[C-DBIN]` `DecibelInputs`, `[C-DBMEMO]` `DecibelMemoTable`.

### Konverter (`converters/`)

- **`[C-FREQCONV]`** — `converters/FrequencyConverter.svelte` — **geschützt**
  Frequenz ↔ Wellenlänge mit Vorgaben und automatischer Einheitenwahl. Arbeitet direkt auf dem `$bindable`-Prop; nur fremde Änderungen (Klick im Spektrum, Deep-Link) wechseln die Einheit über `pickBestUnit()`.
  Props: `frequencyHz` (`$bindable`)
- **`[C-POWCONV]`** — `converters/PowerConverter.svelte` — **geschützt**
  Leistung in W und dBm, gleiche Regel für Einheiten wie `[C-FREQCONV]`. Props: `powerWatt` (`$bindable`)
- **`[C-RANGE]`** — `converters/RangeCalculator.svelte` — **geschützt**
  Sendeleistung und Empfindlichkeit ergeben die theoretische Reichweite. Props: `frequencyHz`
- **`[C-BANDINFO]`** — `converters/BandInfo.svelte` — **geschützt**
  Alle Bandnamen einer Frequenz; auf `[R-SPEK]` wählbar, auf `[R-KONV-FREQ]` nur Anzeige. Props: `frequencyHz`, `currentId?`, `onchoose?`
- **`[C-FIELDPAIR]`** — `converters/FieldPair.svelte` — Rahmen der Konverter: zwei gekoppelte Felder, Zusammenfassung, aufklappbare Details (mitgeschützt).
- **`[C-UNITFIELD]`** — `converters/UnitField.svelte` — Zahlenfeld mit Einheit (mitgeschützt).
- **`[C-ATMINPUT]`** — `converters/AtmosphericInputs.svelte` · Grenzen und Vorgaben `converters/atmosphericInputsLogic.svelte.ts` — Regen, Nebel, Schnee, Wasserdampf, Temperatur und Luftdruck ohne eigenen Rahmen; schreibt `[S-ATMO]`.

### Diagramme (`charts/`)

`d3-scale` und `d3-shape` (kein `d3`-Metapaket, kein Chart.js), gezeichnet mit den Bausteinen aus `plot/`. Jedes Diagramm sitzt in `[C-CHARTFRAME]`. Die Datenaufbereitung liegt in einem Modul daneben und ist ohne DOM testbar.

- **`[C-CHARTFRAME]`** — `charts/ChartFrame.svelte`
  Rahmen für alle Diagramme, gebaut auf `[C-STAGE]`: Titel, Ablesung, Zeichenfläche, Regler, Fußnote, aufklappbare Wertetabelle.
  Props: `description` (Pflicht), `title?`, `level?`, `interactive?`, `stacked?`, `footnote?` · Snippets: `readout`, `controls`, `dataTable`, `actions`. `width`, `minWidth` und `legend` sind nur noch für Diagramme mit `viewBox` da.
- **`[C-ATTEN]`** — `charts/AttenuationChart.svelte` · `charts/AttenuationPlot.svelte` · `charts/attenuationChartData.ts`
  Atmosphärische Dämpfung nach ITU-R P.676-13 (line-by-line), P.838-3 und P.840. `AttenuationPlot` ist das gemeinsame Diagramm der Dämpfungsseite und des Widgets `attenuation-windows`; Tabelle `[C-ATTTAB]` `charts/AttenuationTable.svelte`.
- **`[C-FSPLCHART]`** — `charts/FSPLChart.svelte` · `charts/fsplChartData.ts` — Freiraumdämpfung über der Entfernung, auf Wunsch für mehrere Frequenzen.
- **`[C-LEVELPLAN]`** — `charts/LevelPlan.svelte` · `charts/levelPlan.ts` — Pegel entlang der Signalkette, breit `LevelPlanWide`, schmal `LevelPlanTall`, Wertetabelle `LevelPlanTable`; auch im Widget `decibel`.
- **`[C-RADARCHART]`** — `charts/RadarRangeChart.svelte` · `charts/radarRangeData.ts` — Radarreichweite über der Sendeleistung; im Rechner und im Widget `radar-range`.
- **`[C-SHANNON]`** — `charts/ShannonLimitChart.svelte` — Shannon-Grenze über dem Störabstand, Modulationen als Punkte.
- **`[C-SKINCHART]`** — `charts/SkinDepthChart.svelte` — Skin-Tiefe über der Frequenz je Stoff, gestrichelt außerhalb der Näherung.
- **`[C-GAINPATTERN]`** — `charts/GainPatternChart.svelte` — Gewinn eines Spiegels über dem Winkel mit Halbwertsbreite.
- **`[C-FRESDIAG]`** — `charts/FresnelSection.svelte` — Fresnel-Zone im Geländeschnitt mit Erdkrümmung und Hindernis; auch im Widget `fresnel`.
- **`[C-HORIZONDIAG]`** — `charts/HorizonSection.svelte` — Radiohorizont zweier Antennen. Beide Geländeschnitte zeichnen auf `charts/TerrainScene.svelte` · `charts/terrain.ts`.
- **`[C-IONO]`** — `charts/IonosphericPropagation.svelte`, **`[C-WAVEPROP]`** — `charts/WavePropagationDiagram.svelte`
  Dünne Hüllen um `[C-W-PROP]` mit anderer Startansicht. Bühnen: `charts/SkyWaveScene.svelte` und `charts/PropagationPaths.svelte`. Strahlengeometrie: `charts/skyWaveRays.ts`. Ionosphärenrechnung: `charts/ionosphericData.ts`.
- **`[C-TIMELINE]`** — `charts/HistoricalTimeline.svelte` · `charts/timelineData.ts` — Zeitleiste aller Meilensteine aus `[D-HIST]`. Die Spuren zeichnet `charts/TimelineLanes.svelte`, auch für `[C-BOSTIME]` und `[C-MOBGEN]`.
- **`[C-CURVENAMES]`** — `charts/CurveNames.svelte` · `charts/curveNames.ts` — setzt Kurvennamen neben die Kurve, wenn sich die Enden decken.

### Funk & Fernmeldetechnik (`funk/`)

Fachliche Bausteine der Kapitel unter `[R-WISS-FUNK]`. Szenen und Skalen nutzen die Bausteine aus `plot/`, Tabellen die Klasse `data-table`. Filter- und Skalenlogik liegt in Modulen und ist ohne DOM getestet.

- **`[C-SERVBAR]`** — `funk/ServiceSpectrumBar.svelte` · `serviceSpectrum.svelte.ts` — Spektrumleiste der ITU-Funkdienste; Detailpanel `[C-SERVDET]`.
- **`[C-AFUPLAN]`** — `funk/AmateurBandplan.svelte` · `amateurBandplanLogic.svelte.ts` — Bandplan der 27 Amateurfunkbänder mit Betriebsartensegmenten, Klassenfilter, Leistungsgrenzen und Teilbereichen.
- **`[C-MOBGEN]`** — `funk/MobileGenerations.svelte` — 1G bis 6G auf einer Zeitachse (weltweit, Deutschland) und als Kennwerttabelle.
- **`[C-MOBTAB]`** — `funk/MobileBandTable.svelte` · `mobileBands.svelte.ts` — Bandtabelle mit Uplink/Downlink und Duplexart.
- **`[C-DATARATE]`** — `funk/DataRateCalculator.svelte` — Datenrate aus Bandbreite, Modulation, MIMO-Strömen.
- **`[C-CHANCONV]`** — `funk/ChannelConverter.svelte` · `broadcastChannels.svelte.ts` — Kanal ↔ Frequenz für DAB-Blöcke (mit Kennzeichnung „nicht in DE"), DVB-T2-Kanäle und UKW.
- **`[C-SWTAB]`** — `funk/ShortwaveTable.svelte` — Kurzwellen-Rundfunkbänder.
- **`[C-EMTAB]`** — `funk/EmergencyTable.svelte` · `emergencyFilter.svelte.ts` — Not-, Anruf- und Sicherheitsfrequenzen, filterbar nach Bereich und Zweck.
- **`[C-MARCONV]`** — `funk/MaritimeChannelConverter.svelte` — Seefunk: Kanal ↔ Frequenzpaar mit Nutzungsfilter.
- **`[C-MARTAB]`** — `funk/MaritimeChannelTable.svelte` — UKW-Kanaltabelle (Verschachtelung 60/01/61/02 …).
- **`[C-MARDIST]`** — `funk/MaritimeDistressTable.svelte` — Not- und Sicherheitsfrequenzen auf Grenz- und Kurzwelle.
- **`[C-MARAREA]`** — `funk/MaritimeSeaAreas.svelte` — schematische Karte der vier GMDSS-Seegebiete.
- **`[C-MARSAT]`** — `funk/MaritimeSatelliteReach.svelte` — Abdeckung geostationärer Satelliten nach geografischer Breite. Props: `polar`
- **`[C-AVICALC]`** — `funk/AviationChannelCalculator.svelte` — 8,33-kHz-Kanalrechner in beide Richtungen.
- **`[C-AVISCALE]`** — `funk/AviationChannelScale.svelte` — Frequenzlineal zum Kanalraster.
- **`[C-AVITAB]`** — `funk/AviationBandTable.svelte` — filterbare Tabelle der Flugfunk- und Navigationsbereiche.
- **`[C-BOSTIME]`** — `funk/BosTimeline.svelte` · `BosTimelineModel.ts` — interaktiver Zeitstrahl analog → digital.
- **`[C-BOSCOMP]`** — `funk/BosComparisonTable.svelte` — Vergleich Analogfunk / TETRA.
- **`[C-ORBIT]`** — `funk/OrbitCalculator.svelte` — Bahnrechner (Periode, Geschwindigkeit, Footprint, Laufzeit, Doppler); Bühne `[C-ORBITSCENE]`.
- **`[C-SATBAND]`** — `funk/SatelliteBandTable.svelte` — Bänder der Erde–Weltraum-Strecke mit Up-/Downlink.
- **`[C-SATSYS]`** — `funk/SatelliteSystemTable.svelte` — 10 Systeme von Inmarsat bis QO-100.
- **`[C-SERVDET]`** — `funk/ServiceDetailPanel.svelte` — Props: `service`, `groupLabel`
- **`[C-STACKTAB]`** — `funk/StackTable.svelte` — Rahmen für `data-table`: unter 768 px je Zeile ein Block, Spaltenname aus `data-label`.
- **`[C-ORBITSCENE]`** — `funk/OrbitScene.svelte` — Bahnszene zum Orbit-Rechner.
- **`[C-PANEL]`** — `funk/Panel.svelte` — flacher Abschnittsrahmen dieser Bausteine: Titel, Untertitel und Aktionen in einer Kopfzeile mit Trennlinie, **ohne** Karte und ohne Innenabstand, damit Tabellen die volle Breite nutzen. Props: `title`, `subtitle?`, `actions?`, `footer?`.

> In `funk/` liegen ausschließlich fachliche Bausteine. Den Kapiteltext rendern die Komponenten unter `knowledge/`; `[K-FUNKADAPT]` übersetzt das Blockmodell der Funktechnik-Kapitel auf `[K-TYPES]`.

### Bereichsseiten und Startseite (`portal/`)

- **`[C-HUBPAGE]`** — `portal/HubPage.svelte` — gemeinsame Bereichsseite: Titel, Beschreibung und Einträge aus `[D-NAV]`. Props: `href`, `children?`
- **`[C-HUBLIST]`** — `portal/HubList.svelte` — Einträge mit Beschreibung, nach `group` unter Zwischenüberschriften. Props: `items`, `label`
- **`[C-PORTSEARCH]`** — `portal/PortalSearch.svelte` · `portal/portalSearch.ts` — Suchfeld der Startseite mit Vorschlägen beim Tippen.
- **`[C-PORTSPEC]`** — `portal/PortalSpectrum.svelte` · `portal/portalSpectrum.ts` — Spektrumstreifen mit bekannten Beispielen; ein Klick öffnet `[R-SPEK]` an dieser Stelle.
- **`[C-PORTAREAS]`** — `portal/PortalAreas.svelte` — die Bereiche mit ihren Seiten.
- **`[C-PORTPATHS]`** — `portal/PortalLearningPaths.svelte` — die vier Lernpfade mit Schrittzahl, Dauer und Fortschritt.
- **`[C-QUICKREF]`** — `portal/QuickReference.svelte` — Schnellreferenz auf `[R-DB]`: vier kurze Tabellen.

### Lernpfade (`learning/`)

- **`[C-LEARNCARD]`** — `learning/LearningPathCard.svelte` — ein Pfad mit Einleitung, Schrittzahl, Dauer und Fortschritt. Props: `path`, `level?`
- **`[C-LEARNSTEPS]`** — `learning/LearningPathSteps.svelte` — nummerierte Schrittliste mit Lernziel. Props: `path`
- **`[C-LEARNDONE]`** — `learning/StepDoneCheckbox.svelte` — Kästchen „Erledigt", in der Schrittliste und in `[C-PATHROW]`. Props: `done`, `step`, `onchange`, `compact?`
- **`[C-LEARNMETER]`** — `learning/LearningMeter.svelte` — Fortschrittsbalken (`role="progressbar"`). Props: `done`, `total`, `label`, `showCount?`
- **`[C-LEARNPROG]`** — `learning/learningProgress.svelte.ts` — Runes-Klasse plus Singleton `learningProgress`; versioniertes `localStorage`-Schema `bandbreite:lernpfad`. Geladen wird erst im `$effect`, sonst wiche das Client-Markup vom prerenderten ab.

### Wissen-Kapitel: Renderer (`knowledge/`)

Generischer Renderer für alle Kapitel. Der Inhalt ist Daten (`src/lib/content`), nicht Markup.

- **`[C-ARTLAY]`** — `knowledge/ArticleLayout.svelte`
  Kapitelrahmen im Zwölf-Spalten-Raster, siehe Konvention 5. Wertet `?w=<widgetId>` aus: rollt zum Widget und setzt den Fokus.
  Zwei Betriebsarten: **Datenbetrieb** mit `article` oder **Markup-Betrieb** mit `children` und `toc`.
  Props: `article?`, `children?`, `href?`, `title?`, `lead?`, `meta?`, `goals?`, `toc?`, `sources?`, `pagination?`; `kicker` und `icon` sind wirkungslos.
- **`[C-ARTCOLS]`** — `knowledge/articleColumns.ts` — `layoutBlocks()` verteilt die Blöcke eines Abschnitts auf Text, Rand und volle Breite, allein nach Typ und Größe.
- **`[C-ARTBANDS]`** — `knowledge/ArticleBands.svelte` · `knowledge/ArticleBand.svelte` — rendert diese Streifen. Props: `blocks`, `level`
- **`[C-ARTSEC]`** — `knowledge/ArticleSection.svelte` — ein Abschnitt samt Unterabschnitten. Props: `section`, `level?`
- **`[C-ARTHEAD]`** — `knowledge/ArticleHeading.svelte` — Abschnittsüberschrift mit Anker. Props: `title`, `id`, `level`, `description?`
- **`[C-ARTBLOCK]`** — `knowledge/ArticleBlock.svelte` — bildet einen Blocktyp auf die UI-Komponente ab und rendert Widgets als Sprungziel `#widget-<id>`. Props: `block`, `level`
- **`[C-ARTTAB]`** — `knowledge/ArticleTable.svelte` — Tabellenblock mit `.table-scroll`. Props: `block`
- **`[C-ARTCARDS]`** — `knowledge/ArticleCards.svelte` — Kartenblock. Props: `block`, `level`
- **`[C-ARTSIZES]`** — `knowledge/FormulaSizes.svelte` — Formelzeichen eines Streifens in der Randspalte. Props: `variables`
- **`[C-ARTPAG]`** — `knowledge/ArticlePagination.svelte` — Zurück/Weiter aus den Geschwisterknoten in `[D-NAV]`. Props: `href`
- **`[C-WIDGFRAME]`** — `knowledge/WidgetFrame.svelte`
  Einheitlicher Rahmen für alle interaktiven Widgets, gebaut auf `[C-STAGE]`. Aufbau und Snippets: Konvention 6.
  Props: `title`, `description` (Pflicht), `level?`, `playable?`, `playing?`, `reducedMotion?`, `ontoggle?`, `footnote?`, `stacked?`, `interactive?` · Snippets: `results`, `controls`, `note`, `dataTable`
- **`[C-WIDGANCHOR]`** — `knowledge/WidgetAnchor.svelte` — Sprungziel für Widgets im Markup-Betrieb. Props: `id`, `children`
- **`[C-WIDGREG]`** — `knowledge/widgetRegistry.ts` — `WIDGETS: Record<WidgetId, Component>` für die 35 Widgets, die als Block im Kapiteltext stehen. Inhalte nennen nur die ID.
- **`[C-WIDGCTX]`** — `knowledge/widgetContext.ts` — `setWidgetId`/`getWidgetId` über den Svelte-Kontext; dadurch muss für Deep-Links keine Widget-Komponente angefasst werden.
- **`[C-ANIMLOOP]`** — `knowledge/animationLoop.svelte.ts` — Klasse `AnimationLoop`: `requestAnimationFrame`-Schleife, die bei `prefers-reduced-motion`, verborgenem Tab oder Pause anhält. Sie startet erst auf Knopfdruck.

### Interaktive Widgets (`widgets/`)

Der Katalog `[D-WIDGETS]` führt **42 Widgets**. Jedes besteht aus einem Rechenmodell ohne DOM und einer Komponente, die den Rahmen füllt. Größere Widgets haben eigene Bühnen (`*Scene`, `*Plot`), die hier nicht einzeln stehen.

Alle Dateien liegen in `widgets/`, sofern kein anderer Ordner dabeisteht.

| ID | Kennung | Komponente | Rechenmodell | Kapitel |
|---|---|---|---|---|
| `[C-W-EMWAVE]` | `em-wave` | `EmWaveWidget.svelte` | `EmWaveModel.ts` | `[R-WISS-GRUND-EMW]` |
| `[C-W-NEARFAR]` | `near-far-field` | `NearFarFieldWidget.svelte` | `NearFarFieldModel.ts`, `[U-ANTMATH]` | `[R-WISS-GRUND-EMW]` |
| `[C-W-POLLOSS]` | `polarization-loss` | `PolarizationLossWidget.svelte` | `PolarizationLossModel.ts` | `[R-WISS-GRUND-EMW]` |
| `[C-W-DB]` | `decibel` | `DecibelPlayground.svelte` | `DecibelModel.ts` → `[U-DECIBEL]` | `[R-WISS-GRUND-DB]` |
| `[C-W-LOGLIN]` | `log-linear` | `LogLinearWidget.svelte` | `LogLinearModel.ts` | `[R-WISS-GRUND-DB]` |
| `[C-W-INVSQ]` | `inverse-square` | `InverseSquareWidget.svelte` | `InverseSquareModel.ts`, `[U-FIELD]` | `[R-WISS-GRUND-PEG]` |
| `[C-W-PHASOR]` | `phasor` | `PhasorWidget.svelte` | `PhasorModel.ts` | `[R-WISS-MATH]` |
| `[C-W-FOURIER]` | `fourier-synthesis` | `FourierSynthesisWidget.svelte` | `FourierSynthesisModel.ts` | `[R-WISS-MATH]` |
| `[C-WAVEPROP]` | `wave-propagation-diagram` | `charts/WavePropagationDiagram.svelte` | wie `propagation-sandbox` | `[R-WISS-WELL]` |
| `[C-W-PROP]` | `propagation-sandbox` | `PropagationWidget.svelte` (Hülle `PropagationSandbox.svelte`) | `PropagationModel.ts`, `charts/skyWaveRays.ts` | `[R-WISS-WELL]` |
| `[C-W-FRESNEL]` | `fresnel` | `FresnelWidget.svelte` | `FresnelModel.ts` | `[R-WISS-WELL]` |
| `[C-W-TWORAY]` | `two-ray` | `TwoRayWidget.svelte` | `TwoRayModel.ts` | `[R-WISS-WELL]` |
| `[C-W-ATTWIN]` | `attenuation-windows` | `AttenuationWindowsWidget.svelte` | `AttenuationWindowsModel.ts` | `[R-WISS-WELL]` |
| `[C-IONO]` | `ionospheric-propagation` | `charts/IonosphericPropagation.svelte` | wie `propagation-sandbox` | `[R-WISS-WELL-ION]` |
| `[C-W-IONODAY]` | `ionosphere-day-night` | `IonosphereDayNightWidget.svelte` | `IonosphereDayNightModel.ts`, `[U-FOF2]` | `[R-WISS-WELL-ION]` |
| `[C-W-RADAR]` | `radar-pulse` | `RadarPulseWidget.svelte` | `RadarPulseModel.ts` | `[R-WISS-RAD-GRUND]` |
| `[C-W-RCS]` | `radar-range` | `RadarRangeWidget.svelte` | `RadarRangeModel.ts`, `RcsComparisonModel.ts` | `[R-WISS-RAD-GRUND]` |
| `[C-W-DOPPLER]` | `doppler` | `DopplerWidget.svelte` | `DopplerModel.ts` | `[R-WISS-RAD-VERF]` |
| `[C-W-BLIND]` | `blind-speed` | `BlindSpeedWidget.svelte` | `BlindSpeedModel.ts` | `[R-WISS-RAD-VERF]` |
| `[C-W-FMCW]` | `fmcw` | `FmcwWidget.svelte` | `FmcwModel.ts` | `[R-WISS-RAD-VERF]` |
| `[C-W-PULSECOMP]` | `pulse-compression` | `PulseCompressionWidget.svelte` | `PulseCompressionModel.ts` | `[R-WISS-RAD-VERF]` |
| `[C-W-SSR]` | `ssr-interrogation` | `SsrInterrogationWidget.svelte` | `SsrModel.ts` | `[R-WISS-RAD-SSR]` |
| `[C-W-MODES]` | `mode-s-frame` | `ModeSFrameWidget.svelte` | `ModeSFrameModel.ts` | `[R-WISS-RAD-SSR]` |
| `[C-W-MOD]` | `modulation-visualizer` * | `ModulationVisualizer.svelte` | `ModulationLabModel.ts`, `ModulationOptions.ts`, `[U-MODMATH]` | `[R-WISS-MOD]` |
| `[C-W-CARSON]` | `carson` * | `CarsonCalculator.svelte` | `[U-MODMATH]` | `[R-WISS-MOD]` |
| `[C-W-OFDM]` | `ofdm` * | `OfdmWidget.svelte` | `OfdmModel.ts` | `[R-WISS-MOD]` |
| `[C-W-POLAR]` | `antenna-pattern` * | `AntennaPolarPattern.svelte` | `AntennaPatternOptions.ts`, `[U-ANTMATH]` | `[R-WISS-ANT]` |
| `[C-W-PARAB]` | `parabolic-gain` * | `ParabolicGainCalculator.svelte` | `[U-ANTMATH]` | `[R-WISS-ANT]` |
| `[C-W-SWR]` | `swr` * | `SwrWidget.svelte` | `swrModel.ts`, `[U-ANTMATH]` | `[R-WISS-ANT]` |
| `[C-W-DIPOLE]` | `dipole-current` * | `DipoleCurrentWidget.svelte` | `DipoleCurrentModel.ts` | `[R-WISS-ANT]` |
| `[C-W-FLOW]` | `radio-service-flow` | `RadioServiceFlowWidget.svelte` | `RadioServiceFlowModel.ts` | `[R-WISS-FUNK-DIENST]` |
| `[C-W-FMMUX]` | `fm-multiplex` | `FmMultiplexWidget.svelte` | `FmMultiplexModel.ts` | `[R-WISS-FUNK-RUND]` |
| `[C-W-SFN]` | `dab-sfn` | `DabSfnWidget.svelte` | `DabSfnModel.ts` | `[R-WISS-FUNK-RUND]` |
| `[C-W-CELL]` | `cell-reuse` | `CellReuseWidget.svelte` | `CellReuseModel.ts` | `[R-WISS-FUNK-MOBIL]` |
| `[C-W-DUPLEX]` | `fdd-tdd` | `FddTddWidget.svelte` | `FddTddModel.ts` | `[R-WISS-FUNK-MOBIL]` |
| `[C-W-MODEBW]` | `mode-bandwidth` | `ModeBandwidthWidget.svelte` | `ModeBandwidthModel.ts` | `[R-WISS-FUNK-AFU]` |
| `[C-W-BANDOPEN]` | `amateur-band-openings` | `AmateurBandOpeningsWidget.svelte` | `AmateurBandOpeningsModel.ts`, `[U-FOF2]` | `[R-WISS-FUNK-AFU]` |
| `[C-W-MARDUP]` | `maritime-duplex` | `MaritimeDuplexWidget.svelte` | `MaritimeDuplexModel.ts` | `[R-WISS-FUNK-SEE]` |
| `[C-W-VOR]` | `vor-radial` | `VorWidget.svelte` | `VorModel.ts` | `[R-WISS-FUNK-FLUG]` |
| `[C-W-LEO]` | `leo-pass` | `LeoPassWidget.svelte` | `LeoPassModel.ts`, `[U-ORBIT]` | `[R-WISS-FUNK-SAT]` |
| `[C-W-BOSALARM]` | `bos-alarm-chain` | `BosAlarmChainWidget.svelte` | `BosAlarmChainModel.ts` | `[R-WISS-FUNK-BOS]` |
| `[C-W-COSPAS]` | `cospas-sarsat-chain` | `CospasSarsatChainWidget.svelte` | `CospasSarsatModel.ts` | `[R-WISS-FUNK-NOT]` |

**Zwei Einbauarten**, unterschieden über `embed` im Katalog:

- **`content` (35 Kennungen, Typ `WidgetId`)** — stehen als `widget`-Block in den Kapiteldaten. `[C-ARTBLOCK]` rendert sie über `[C-WIDGREG]`.
- **`markup` (7 Kennungen, Typ `MarkupWidgetId`)** — stehen direkt in den Seiten `[R-WISS-MOD]` und `[R-WISS-ANT]`. In der Tabelle sind sie mit * markiert.

`CatalogWidgetId = WidgetId | MarkupWidgetId` ist der Schlüssel des Katalogs.

**Bühnen mit eigener ID:**

- `[C-W-MODWAVE]` `widgets/ModulationWaveforms.svelte` — Zeitverlauf im Modulationslabor
- `[C-W-MODSPEC]` `widgets/ModulationSpectrum.svelte` — Spektrum im Modulationslabor
- `[C-W-CONST]` `widgets/ConstellationDiagram.svelte` — I/Q-Ebene im Modulationslabor
- `[C-W-POLARPLOT]` `widgets/AntennaPolarPlot.svelte` — Polardiagramm

**Gemeinsame Zeichenhilfen der Szenen:**

- `[C-W-SCENE]` `widgets/SceneLabel.svelte`, `widgets/Arrow.svelte` und `widgets/shapes.ts` — Beschriftung, Pfeile, Pfade
- `[C-W-STEPS]` `widgets/StepChain.svelte` — Schrittfolge für Alarmierungs- und Rettungskette
- `[C-W-DAYFMT]` `widgets/dayNightFormat.ts` und `widgets/bandOpeningRuns.ts` — Uhrzeiten und Zeitspannen im Tagesgang

### Seiteneigene Komponenten (`src/routes/`)

- **`[C-SEARCHCTRL]`** — `suche/SearchControls.svelte` — Suchfeld, Filter-Chips je Typ mit Anzahl, Live-Region mit Trefferzahl.
- **`[C-SEARCHRES]`** — `suche/SearchResults.svelte` — gruppierte Trefferliste, Frequenz-Modus, Nulltrefferzustand mit Vorschlägen.
- **`[C-SEARCHPAGE]`** — `suche/searchPage.ts` — reine Logik: `resultGroups`, `filterGroups`, `countEntries`, `frequencyResult`, `SEARCH_SUGGESTIONS`, `MAX_RESULTS`.
- **`[C-GLOSSCTRL]`** — `wissen/glossar/GlossaryControls.svelte` — Suchfeld, Kategorie-Chips, A–Z-Sprungleiste.
- **`[C-GLOSSLIST]`** — `wissen/glossar/GlossaryList.svelte` — `<dl>` mit Anker-IDs, Verwandt-Links und Quellenangabe.
- **`[C-DBBANDTAB]`** — `datenbanken/frequenzbaender/BandTable.svelte` · `[C-DBBANDDET]` `BandDetails.svelte` · `bandCategories.svelte.ts` — Tabelle, Detailkarte und Kategorienlogik der Bänder-Datenbank.

---

## Datenmodule (`src/lib/data/`)

Statische Daten, Konstanten und Presets. Frequenzen durchgängig als Zahl **in Hertz**. Keine Magic Numbers in Komponenten. Herkunft und Unsicherheiten: `docs/DATENQUELLEN.md` und `[R-SERV-QUELL]`.

| ID | Datei | Wichtigste Exporte | Umfang |
|---|---|---|---|
| `[D-NAV]` | `navigation.ts` | `NAV_TREE`, `NAV_AREAS`, `FOOTER_NODES`, `SITE_URL`, `SITE_NAME`, `SITE_DESCRIPTION`, `pageMeta()`, `findNode()`, `getBreadcrumbs()`, `getHubChildren()`, `groupNodes()`, `getSiblings()`, `getLiveNodes()`, `normalizeHref()`, `flattenNav()`, `isActivePath()` | **48 Knoten** (1 `hidden`), 4 Bereiche |
| `[D-REL]` | `relations.ts` | `RELATIONS`, `getRelatedTopics()` | **47 Quellseiten** mit je 3–6 Verweisen, Rückverweise zur Laufzeit |
| `[D-SEARCH]` | `searchIndex.ts` | `SEARCH_INDEX`, `LIVE_SEARCH_INDEX`, `SEARCH_GROUPS` | **412 Einträge in 7 Gruppen** (37 Seiten, 10 Werkzeuge, 42 Widgets, 72 Bänder, 110 Funkdienste, 37 Sender, 104 Glossareinträge) |
| `[D-WIDGETS]` | `widgets.ts` | `WIDGET_META`, `WIDGET_ENTRIES`, `KNOWN_WIDGET_IDS`, `WIDGET_PARAM`, `widgetAnchorId()`, `widgetHref()`, `parseWidgetParam()`, `widgetLocations()`, `findWidget()`, `WIDGET_ALIASES`, `widgetDetour()` | **42 Widgets** (Schlüssel `CatalogWidgetId`) mit Bezeichnung, Beschreibung, Stichworten und Kapitel — **ohne** Komponentenimporte; `embed: 'markup'` kennzeichnet die sieben Widgets, die direkt in der Seitenkomponente stehen |
| `[D-LEARN]` | `learningPaths.ts` | `LEARNING_PATHS`, `LEVEL_LABELS`, `LEVEL_TONES`, `findLearningPath()`, `learningPathHref()`, `resolvePathSteps()`, `learningPathsForHref()` | **4 Pfade mit 30 Schritten** (8/7/8/7, je einer optional); `durationMin` ist als `Annahme:` gekennzeichnet |
| `[D-GLOSS]` | `glossary.ts` | `GLOSSARY`, `GLOSSARY_SORTED`, `GLOSSARY_CATEGORIES`, `GLOSSARY_LETTERS`, `GLOSSARY_COVERED_TITLES` | **92 Begriffe in 7 Kategorien**, elf Kurztexte aus `[D-EXPLAIN]` eingebunden statt kopiert |
| `[D-BANDS]` | `bands.ts` | `ITU_BANDS` (12), `IEEE_BANDS` (12), `NATO_BANDS` (15), `CIVILIAN_BANDS` (43), `DE_ALT_BANDS` (10), `US_ALT_BANDS` (11), `EU_NATO_BANDS` (13), `EM_BANDS` (7), `ALL_BANDS`, `getBandsForFrequency()`, `formatFrequencyRange()` | **123 Bänder** gesamt |
| `[D-FREQBANDS]` | `frequencyBands.ts` | `ITU_FREQUENCY_BANDS` (12), `IEEE_FREQUENCY_BANDS` (13), `NATO_FREQUENCY_BANDS` (15), `AMATEUR_FREQUENCY_BANDS` (15), `BROADCAST_FREQUENCY_BANDS` (17), `ALL_FREQUENCY_BANDS`, `FREQUENCY_LIMITS`, `getBandByFrequency()`, `searchBands()` | **72 Bänder** mit Eigenschaften und Anwendungen |
| `[D-SPECTRUM]` | `spectrum.ts` | `SPECTRUM_MIN_HZ`, `SPECTRUM_MAX_*`, `VISIBLE_LIGHT`, `CHART_*_RANGES` | Spektrumgrenzen und Chart-Bereiche. `EM_BANDS` gibt es nur in `[D-BANDS]`, die gezeichnete Reihe ist `EXTENDED_EM_BANDS` in `[C-SPECBANDS]` |
| `[D-CONST]` | `constants.ts` | `SPEED_OF_LIGHT`, `BOLTZMANN_CONSTANT`, `PLANCK_CONSTANT`, `FREE_SPACE_IMPEDANCE`, `IONIZING_BOUNDARY_WAVELENGTH`, `EARTH_RADIUS_*`, `IONOSPHERIC_LAYERS` (4), `ATMOSPHERIC_ABSORPTION_PEAKS` (5), `SEAWATER_PENETRATION` (6), `RCS_REFERENCE` (12), `NOISE_TEMPERATURES` | physikalische Konstanten mit Quelle |
| `[D-UNITS]` | `units.ts` | `FREQUENCY_UNITS`, `WAVELENGTH_UNITS`, `POWER_UNITS_WATT`, `POWER_UNITS_DB`, `DISTANCE_UNITS`, `ATTENUATION_UNITS`, `*_FACTORS`, `getUnitById()` | einzige Quelle der Umrechnungsfaktoren |
| `[D-PRESETS]` | `presets.ts` | `FREQUENCY_CONVERTER_PRESETS`, `FSPL_FREQUENCY_PRESETS`, `FSPL_CHART_FREQUENCIES`, `DISTANCE_PRESETS_METERS`, `LINK_BUDGET_PRESETS`, `POWER_CHART_CATEGORY_*` | — |
| `[D-EXPLAIN]` | `explanations.ts` | 23 `Explanation`-Objekte plus `fsplExplanations`, `linkBudgetExplanations`, `bandExplanations`, `atmosphericExplanations`, `spectrumExplanations` | Tooltiptexte |
| `[D-PROP]` | `propagation.ts` | `PROPAGATION_MODES` (5), `FREQUENCY_BAND_PROPAGATION` (6), `PROPAGATION_SCENARIOS` (5), `horizonFactor()`, `horizonDistanceKm()`, `losDistanceKm()`, `calculateRadioHorizon()`, `calculateSkipDistance()`, `estimateMUF()` | Ausbreitung und Radiohorizont |
| `[D-ITU676]` | `itu676Lines.ts` | `O2_LINES` (44), `H2O_LINES` (35) | Linienkatalog ITU-R P.676-13 Annex 1 |
| `[D-APPS]` | `applications.ts` + `applications.json` | `ALL_APPLICATIONS`, 12 Kategorielisten, `APPLICATIONS_BY_CATEGORY`, `CATEGORY_NAMES`, `getApplicationsForFrequency()` | **110 Funkanwendungen**; `quelle` belegt die Leistung, `pruefung` nennt, was noch offen ist |
| `[D-TX]` | `transmitters.ts` + `transmitters.json` | `ALL_TRANSMITTERS`, `TIME_SIGNAL_TRANSMITTERS`, `BROADCAST_TRANSMITTERS`, `NAVIGATION_TRANSMITTERS`, `SCIENCE_TRANSMITTERS`, `AMATEUR_TRANSMITTERS`, `UTILITY_TRANSMITTERS`, `searchTransmitters()` | **37 Sender**; Felder `quelle` und `pruefung` wie bei `[D-APPS]` |
| `[D-SERVICES]` | `radioServices.ts` | `RADIO_SERVICES`, `RADIO_SERVICE_GROUP_LABELS` (9), `getServicesForFrequency()` | **18 Funkdienste mit 93 Zuweisungen** |
| `[D-AFU]` | `amateurBands.ts` | `AMATEUR_BANDS`, `powerLimits`/`powerSubranges`/`licenseNote`/`sourceRef` je Band, `POWER_*`-Konstanten, `getBandsForLicenseClass()` | **27 Bänder** (2200 m bis 1,2 mm) mit 101 Segmenten, verifiziert gegen AFuV Anlage 1 |
| `[D-MOBILE]` | `mobileNetworks.ts` | `MOBILE_GENERATIONS` (6), `MOBILE_BANDS` (13), `getMobileBandsForFrequency()` | 1G–6G, B28/n28 … n260 |
| `[D-BROADCAST]` | `broadcast.ts` | `BROADCAST_RANGES` (3), `SHORTWAVE_BANDS` (15), `DAB_BLOCKS` (**41**), `DAB_BLOCKS_DE` (**32**), `DVBT2_CHANNELS` (28), `SATELLITE_TV_BANDS` (4), `getDabBlockRange()` | Kanalraster und Bandgrenzen |
| `[D-EMERG]` | `emergencyFrequencies.ts` | `EMERGENCY_FREQUENCIES`, `getEmergencyFrequenciesByDomain()`, `findEmergencyFrequenciesNear()` | **27 Einträge** (See, Luft, Land, Satellit, Amateur, Jedermann) |
| `[D-MARITIME]` | `maritimeChannels.ts` | `MARITIME_VHF_CHANNELS` (**59**), `MARITIME_HF_FREQUENCIES` (21), `GMDSS_SEA_AREAS` (4), `MARITIME_USAGE_LABELS` | Appendix 18 / Appendix 15, Duplexablage 4,6 MHz |
| `[D-AVIATION]` | `aviationBands.ts` | `AVIATION_BANDS` (15), `AVIATION_HF_SEGMENTS` (11), `aviationChannelFromDesignator()`, `aviationChannelFromFrequency()`, `VHF_SPACING_833_HZ` | 8,33-kHz-Kanalregel in beide Richtungen |
| `[D-SAT]` | `satelliteSystems.ts` | `ORBIT_CLASSES` (4), `SATELLITE_BANDS` (6, mit `uplinkAbove`-Ausnahme S-Band), `SATELLITE_SYSTEMS` (10), `SATELLITE_CATEGORY_LABELS` | Inmarsat … QO-100 |
| `[D-MODUL]` | `modulation.ts` | `MODULATIONS`, `carsonBandwidthHz()`, `fmModulationIndex()`, `bitsPerSymbol()`, `spreadingGainDb()` | **16 Verfahren** (AM … LoRa/CSS) |
| `[D-ANT]` | `antennas.ts` | `ANTENNA_TYPES`, `GAIN_DIPOLE_DBI`, `parabolicGainDbi()`, `parabolicDiameterM()`, `arrayGainDbi()`, `dbdToDbi()` | **10 Antennentypen** |
| `[D-HIST]` | `history.ts` | `HISTORICAL_EVENTS`, `CATEGORY_CONFIG` (8) | **48 Meilensteine** |

---

## Content-Module (`src/lib/content/`)

Die Wissen-Kapitel halten ihren Text **als Daten**, nicht im Markup. Das hält die Routen klein, macht Struktur und Anker testbar und lässt jeden Abschnitt von denselben Komponenten rendern. Kapitel mit mehreren Unterseiten liegen in einem Unterordner; `widgetLocations()` (`[D-WIDGETS]`) globt `'/src/lib/content/**/*.ts'` und findet sie dadurch automatisch.

| ID | Datei | Export | Umfang |
|---|---|---|---|
| `[K-TYPES]` | `types.ts` | `KnowledgeArticle`, `ArticleSection`, `ArticleBlock` (paragraph, list, formula, callout, table, definitions, cards, widget, question), `WidgetId` | kanonisches Kapitelmodell |
| `[K-BLOCKS]` | `blocks.ts` | `paragraphs()`, `formula()` u. a. | Kurzschreibweisen für den Markup-Betrieb |
| `[K-GRUND]` | `grundlagen/index.ts` | `grundlagenHub` | Hub: 3 Abschnitte, 4 Lernziele |
| `[K-EMW]` | `grundlagen/em-wellen.ts` (+ `.sections.ts`, `.data.ts`) | `emWellenArticle` | 7 Abschnitte, 6 Lernziele, Widgets `em-wave`, `near-far-field`, `polarization-loss` |
| `[K-DEZ]` | `grundlagen/dezibel.ts` | `dezibelArticle` | 6 Abschnitte, 6 Lernziele, Widgets `log-linear`, `decibel` |
| `[K-PEGEL]` | `grundlagen/leistung-und-pegel.ts` | `leistungUndPegelArticle` | 7 Abschnitte, 6 Lernziele, Widget `inverse-square` |
| `[K-WELL]` | `wellenausbreitung.ts` | `wellenausbreitungArticle` | 8 Abschnitte, Widgets `wave-propagation-diagram`, `propagation-sandbox`, `fresnel`, `two-ray`, `attenuation-windows` |
| `[K-ION]` | `ionosphaere.ts` | `ionosphaereArticle` | 5 Abschnitte, Widgets `ionospheric-propagation`, `ionosphere-day-night` |
| `[K-MATH]` | `mathematik.ts` | `mathematikArticle` | 7 Abschnitte, Widgets `phasor`, `fourier-synthesis`, `propagation-sandbox` |
| `[K-RADARHUB]` | `radar/index.ts` | `radarHubArticle` | Hub: 3 Abschnitte, 5 Lernziele |
| `[K-RADARGRUND]` | `radar/grundlagen.ts` | `radarGrundlagenArticle` | 5 Abschnitte, Widgets `radar-pulse`, `radar-range` |
| `[K-RADARVERF]` | `radar/verfahren.ts` (+ `verfahrenSignal.ts`) | `radarVerfahrenArticle` | 7 Abschnitte, Widgets `doppler`, `blind-speed`, `fmcw`, `pulse-compression` |
| `[K-RADARSSR]` | `radar/sekundaerradar.ts` | `radarSekundaerArticle` | 5 Abschnitte, Widgets `ssr-interrogation`, `mode-s-frame` |
| `[K-RADARTAB]` | `radar/tables.ts` | berechnete Tabellen (PRF, Auflösung, Bänder) | keine getippten Zahlen |
| `[K-RADAR]` | `radar.ts` | Sammelmodul: re-exportiert die vier Radar-Artikel, `radarArticle` = Hub | Rückwärtskompatibilität |
| `[K-MOD]` | `modulation.ts` | `MODULATION_GOALS` (6), `MODULATION_TOC` (10), `MODULATION_TEXT`, `MODULATION_FORMULAS`, `MODULATION_CLASS_LABELS` | Text und Formeln für `[R-WISS-MOD]` |
| `[K-ANT]` | `antennen.ts` | `ANTENNA_GOALS` (6), `ANTENNA_TOC` (8), `ANTENNA_TEXT`, `ANTENNA_FORMULAS`, `ANTENNA_CATEGORY_LABELS` | Text und Formeln für `[R-WISS-ANT]` |
| `[K-FUNKTYPES]` | `funktechnik/types.ts` | `ContentBlock` (p, ul, ol, dl, callout, formula, table), `ArticleSection`, `tocItems()`, `findSection()`, `sectionIds()` | knapperes Blockmodell der Funktechnik-Kapitel |
| `[K-FUNKADAPT]` | `funktechnik/adapt.ts` | `toArticleBlock()`, `toArticleSection()`, `articleSections()`, `articleSection()` | Brücke auf `[K-TYPES]` |
| `[K-FUNKDIENST]` | `funktechnik/funkdienste.ts` | `LEARNING_GOALS` (5), `SECTIONS` (6) | `[R-WISS-FUNK-DIENST]` |
| `[K-FUNKAFU]` | `funktechnik/amateurfunk.ts` | `LEARNING_GOALS` (5), `SECTIONS` (6) | `[R-WISS-FUNK-AFU]` |
| `[K-FUNKMOBIL]` | `funktechnik/mobilfunk.ts` | `LEARNING_GOALS` (5), `SECTIONS` (5) | `[R-WISS-FUNK-MOBIL]` |
| `[K-FUNKRUND]` | `funktechnik/rundfunk.ts` | `LEARNING_GOALS` (5), `SECTIONS` (5) | `[R-WISS-FUNK-RUND]` |
| `[K-FUNKSEE]` | `funktechnik/seefunk.ts` | `LEARNING_GOALS` (5), `SECTIONS` (7) | `[R-WISS-FUNK-SEE]` |
| `[K-FUNKFLUG]` | `funktechnik/flugfunk.ts` | `LEARNING_GOALS` (5), `SECTIONS` (6) | `[R-WISS-FUNK-FLUG]` |
| `[K-FUNKBOS]` | `funktechnik/bos.ts` | `LEARNING_GOALS` (6), `SECTIONS` (5) | `[R-WISS-FUNK-BOS]` |
| `[K-FUNKSAT]` | `funktechnik/satellitenfunk.ts` | `LEARNING_GOALS` (6), `SECTIONS` (5) | `[R-WISS-FUNK-SAT]` |
| `[K-FUNKNOT]` | `funktechnik/notfrequenzen.ts` | `LEARNING_GOALS` (5), `SECTIONS` (4) | `[R-WISS-FUNK-NOT]` |
| `[K-QUELLEN]` | `funktechnik/quellen.ts` | `SECTIONS` (5) | `[R-SERV-QUELL]`: Haftungshinweis, Regelwerke, Normen, Datensätze, Unsicherheiten |

---

## Utilities (`src/lib/utils/`)

Zentrale Funktionen. **Keine Duplikate in Komponenten** — λ = c/f, Formatierer, Pegelrechnung und Einheitenfaktoren existieren jeweils genau einmal.

- **`[U-CALC]`** — `calculations.ts` — `frequencyToWavelength()`, `wavelengthToFrequency()`, `calculateFSPL()`, `calculateRange()`, `calculateSkinDepth()`, `calculateSkinDepthWithValidity()`, `calculateFresnelRadius()`, `calculateShannonCapacity()`, `calculateThermalNoiseDbm()`, `getFsplConstant()`
- **`[U-CONV]`** — `conversions.ts` — `convertToHz()`, `convertFromHz()`, `convertToMeters()`, `wattToDbm()`, `dbmToWatt()`, `wattToDbW()`, `convertToWatt()` (Faktoren aus `[D-UNITS]`)
- **`[U-FMT]`** — `formatting.ts` — `NUMBER_LOCALE` (`'de-DE'`), `MINUS_SIGN` („−"), `toInputText()` (Anzeige → Eingabefeld), `formatLocaleNumber()`, `formatFixed()`, `formatExponential()` als Basis; darauf `formatNumber()`, `formatNumberAuto()`, `formatPrecisionNumber()`, `formatRcs()`, `formatFrequency()`, `formatWavelength()`, `formatDistance()`, `formatPowerDbm()`, `formatAttenuation()`, `formatDataRate()`, `formatPercentage()`, `formatAngle()`, `formatTemperature*()`, `formatPressure()`
- **`[U-HAND]`** — `handlers.ts` — `parseLocaleNumber()` (Komma **und** Punkt), `parseNumericInput()` und Varianten, `createNumericHandler()`, `clamp()`, `isInRange()`, `safeDivide()`, `safeLog()`, `safePow()`, `debounce()`
- **`[U-CONST]`** — `constants.ts` — `SPEED_OF_LIGHT_EXACT`, `SPEED_OF_LIGHT_ROUNDED` und ihre Anzeigeformen
- **`[U-ATMO]`** — `atmosphericAttenuation.ts` — Regen (P.838-3), Nebel (P.840), Schnee (nass/trocken), Pfad- und Erde–Raum-Dämpfung, Kurvengeneratoren
- **`[U-ITU676]`** — `itu676.ts` — ITU-R P.676-13 Annex 1 line-by-line: `oxygenSpecificAttenuation()`, `waterVaporSpecificAttenuation()`, `specificGasAttenuation()`, `equivalentHeights()`, `slantPathGasAttenuation()`
- **`[U-FOF2]`** — `criticalFrequencyF2.ts` — kritische Frequenz foF2 aus Sonnenaktivität und Ortszeit nach ITU-R P.1239; gemeinsames Modell aller Ionosphären-Widgets
- **`[U-LUF]`** — `lowestUsableFrequency.ts` — `lowestUsableFrequencyMHz()` nach ITU-R P.533-14, `sunspotNumberFromFlux()` nach P.371
- **`[U-RADAR]`** — `radar.ts` — `calculateRadarMaxRange()`, `calculateRadarReceivedPowerDbm()`, `calculateDopplerShift()`, `calculateRangeResolution()`, `calculateUnambiguousRange()`, `calculateUnambiguousVelocity()`, `calculateBandwidthRangeResolution()`, `calculateBeatFrequency()`, `calculateBlindSpeed()`, `calculateStaggeredBlindSpeed()`, `calculateCompressionGain()`
- **`[U-FRESNEL]`** — `fresnelMath.ts` — `calculateFresnelParameter()`, `calculateKnifeEdgeLoss()`, `evaluateFresnelClearance()`
- **`[U-MODMATH]`** — `modulationMath.ts` — `generateWaveform()`, `amEnvelope()`, `besselJ()`, `spectrumLines()`, `occupiedBandwidthHz()`, `constellationPoints()`, `noisyConstellation()`, `grayEncode()`, `requiredSnrDb()`
- **`[U-ANTMATH]`** — `antennaMath.ts` — `effectiveApertureM2()`, `farFieldDistanceM()`, `patternField()`, `samplePattern()`, `halfPowerBeamwidthDeg()`, `frontToBackRatioDb()`, `vswrFromReflection()`, `mismatchLossDb()`, Re-Exporte `parabolicGainDbi()`, `parabolicDiameterM()`, `dbiToDbd()`, `GAIN_DIPOLE_DBI`
- **`[U-DECIBEL]`** — `decibel.ts` — **einzige Quelle der Pegelrechnung**: `dbToPowerRatio()`, `powerRatioToDb()`, `dbToVoltageRatio()`, `buildDecibelTable()`, `dbmToDbw()`, `dbmToDbuv()` (mit Impedanz), `levelsFromDbm()`, `accumulateChain()`, `chainTotalDbm()`. `widgets/DecibelModel.ts` re-exportiert sie.
- **`[U-FIELD]`** — `fieldStrength.ts` — `eirpWatt()`, `erpWatt()`, `powerDensityWattPerM2()`, `fieldStrengthVPerM()`, `fieldStrengthDbuvPerM()`, `magneticFieldAPerM()`, `receivedPowerWatt()`, `computeFieldStrength()`, `FIELD_STRENGTH_FACTOR = Z₀/4π`
- **`[U-ORBIT]`** — `orbitMath.ts` — `orbitalPeriod()`, `orbitalVelocity()`, `altitudeForPeriod()`, `slantRange()`, `centralAngle()`, `footprintRadius()`, `coverageFraction()`, `propagationDelay()`, `roundTripDelay()`, `visibilityDuration()`, `maxDopplerShift()`, `figureOfMerit()`, `summarizeOrbit()`
- **`[U-SEARCH]`** — `search.ts` — `scoreEntry()`, `searchEntries()`, `searchGrouped()`, `parseFrequencyQuery()`, `entriesForFrequency()`, `TYPE_WEIGHT`/`TYPE_BONUS` (Werkzeug/Seite > Widget > Band/Dienst/Sender > Glossar)
- **`[U-SLUG]`** — `slug.ts` — `transliterate()` (ä → ae), `slugify()`, `normalizeForSearch()`, `humanizeSegment()`
- **`[U-SUBSCRIPT]`** — `subscript.ts` — `splitSubscripts()`, `subscriptHtml()`, `spokenSubscripts()`: Formelzeichen wie `P_r` tiefgestellt anzeigen und vorlesen
- **`[U-URL]`** — `urlState.svelte.ts` — `ParamSpecs`, `readParams()`, `buildSearch()`, `buildUrl()`, `hasNonDefaults()`, `defaultValues()`, `buildShareLink()`, Klasse `UrlStateSync` (entprellte History-Synchronisierung). Serialisiert maschinenlesbar mit Punkt (`?f=2.4e9`) — die deutsche Schreibweise gilt nur für die Anzeige.

---

## Stores (`src/lib/stores/`)

Anwendungsweiter Zustand mit Svelte-5-Runes.

- **`[S-LIGHT]`** — `speedOfLight.svelte.ts` — exaktes c (299 792 458 m/s) oder gerundetes c (3·10⁸ m/s); wird von allen Umrechnungen gelesen.
- **`[S-ATMO]`** — `atmosphericParameters.svelte.ts` — Temperatur, Druck, Wasserdampfdichte, Regen-/Nebel-/Schneerate, Polarisation, Elevation. Geschrieben von `[C-ATMINPUT]`, gelesen von `[C-ATTEN]`.

Der Lernfortschritt `[C-LEARNPROG]` ist bewusst **kein** Store unter `stores/`, sondern liegt bei seinen Komponenten: er ist gerätelokal (`localStorage`), ohne Konto und ohne Export.

---

## Wie die Teile zusammenspielen

```
Eingabe → [U-HAND] parst → [U-CALC] / [U-CONV] / [U-ATMO] / [U-RADAR] / [U-DECIBEL] rechnet
                                       │
                     ┌─────────────────┼─────────────────┐
                     ▼                 ▼                 ▼
                [U-FMT]           [C-CHARTFRAME]     [S-LIGHT]
                formatiert        + [C-PLOT]         [S-ATMO]
                → de-DE-Text      → SVG              globaler Zustand
                                       │
                                  [U-URL] schreibt ?f=… in die Adresszeile
```

**Navigation:**

- `[D-NAV]` → `[C-HEADERROW]`, `[C-SECTIONROW]`, `[C-ALLPAGES]`, `[C-FOOTER]`, `[C-ARTPAG]`, `[C-HUBPAGE]`, `[C-PORTAREAS]`, `[R-SERV-MAP]`
- `[D-SEARCH]` → `[C-PALETTE]`, `[C-PORTSEARCH]`, `[R-SUCHE]`
- `[D-REL]` → `[C-RELTOP]`
- `pageMeta()` in `+page.ts` → `[C-META]`

**Widgets:** `[D-WIDGETS]` → Suchindex und `?w=`-Deep-Links · `[C-WIDGREG]` → Komponente · `[C-WIDGCTX]` → `[C-WIDGFRAME]` („Link zum Widget kopieren").

**Lernpfade:** `[D-LEARN]` → `[C-LEARNCARD]`/`[C-LEARNSTEPS]`/`[C-PORTPATHS]`, `[C-LEARNPROG]` → `[C-PATHROW]` im Kopf.

**Store-Verbindungen:** `[S-LIGHT]` → `[C-FREQCONV]`, `[C-RANGE]`, `[C-SPECTRUM]` und alle Rechner mit c. `[S-ATMO]` → `[C-ATTEN]`, `[C-LINKBUDGET]`.

**Datenquellen:**

| Daten | Darstellung |
|---|---|
| `[D-BANDS]`, `[D-FREQBANDS]` | `[C-SPECTRUM]`, `[C-BANDINFO]`, `[R-DB-FREQ]` |
| `[D-APPS]` | `[C-APPDB]`, `[C-BANDAPPS]` |
| `[D-TX]` | `[C-TXDB]` |
| `[D-SERVICES]` | `[C-SERVBAR]` |
| `[D-AFU]` | `[C-AFUPLAN]` |
| `[D-MOBILE]` | `[C-MOBGEN]`, `[C-MOBTAB]` |
| `[D-BROADCAST]` | `[C-CHANCONV]`, `[C-SWTAB]` |
| `[D-EMERG]` | `[C-EMTAB]` |
| `[D-MARITIME]` | `[C-MARCONV]`, `[C-MARTAB]`, `[C-MARDIST]`, `[C-MARAREA]` |
| `[D-AVIATION]` | `[C-AVICALC]`, `[C-AVITAB]` |
| `[D-SAT]`, `[U-ORBIT]` | `[C-ORBIT]`, `[C-SATBAND]`, `[C-SATSYS]` |
| `[D-HIST]` | `[C-TIMELINE]` |
| `[D-GLOSS]` | `[R-WISS-GLOS]`, `[D-SEARCH]` |

---

## Tests (`src/tests/`)

`npx vitest run`, Umgebung jsdom. `setup.ts` ist die Testumgebung und enthält selbst keine Tests, `helpers/bindableHost.svelte.ts` ist ein Prüfhelfer für `$bindable`-Props. Die Anzahl der Tests nennt der Lauf.

| ID | Datei | Prüft |
|---|---|---|
| `[T-CALC]` | `calculations.test.ts` | `[U-CALC]` — FSPL, λ, Reichweite, Skin-Tiefe, Shannon |
| `[T-CONV]` | `conversions.test.ts` | `[U-CONV]` |
| `[T-FMT]` | `formatting.test.ts` | `[U-FMT]` — deutsche Schreibweise, Gruppierung, Sonderfälle |
| `[T-HAND]` | `handlers.test.ts` | `[U-HAND]` — `parseLocaleNumber` mit allen Trennerregeln |
| `[T-ATMO]` | `atmosphericAttenuation.test.ts` | `[U-ATMO]` — Regen, Nebel, Schnee, Pfad |
| `[T-ITU676]` | `itu676.test.ts` | `[U-ITU676]` gegen Referenzwerte |
| `[T-RADAR]` | `radar.test.ts` | `[U-RADAR]` inkl. FMCW, Blindgeschwindigkeit, Pulskompression |
| `[T-FRESNEL]` | `fresnelMath.test.ts` | `[U-FRESNEL]` |
| `[T-MODMATH]` | `modulationMath.test.ts` | `[U-MODMATH]` |
| `[T-ANTMATH]` | `antennaMath.test.ts` | `[U-ANTMATH]` |
| `[T-DECIBEL]` | `decibel.test.ts` | `[U-DECIBEL]` — Verhältnisse, Absolutpegel, Ketten |
| `[T-FIELD]` | `fieldStrength.test.ts` | `[U-FIELD]` — 1/d- und 1/d²-Gesetz, Roundtrips, EIRP/ERP |
| `[T-ORBIT]` | `orbitMath.test.ts` | `[U-ORBIT]` — GEO-Höhe, Sichtbarkeit, Doppler |
| `[T-SEARCH]` | `search.test.ts` | `[U-SEARCH]` — Ranking Werkzeug/Seite > Widget > Glossar |
| `[T-SEARCHIDX]` | `searchIndex.test.ts` | `[D-SEARCH]` — Gruppenreihenfolge, Widget-Ziele, `hidden`-Regel |
| `[T-SUCHE]` | `suche.test.ts` | `[C-SEARCHPAGE]` — Gruppierung, Filter, Zähler, Vorschläge |
| `[T-SLUG]` | `slug.test.ts` | `[U-SLUG]` |
| `[T-URL]` | `urlState.test.ts` | `[U-URL]` |
| `[T-CONSTS]` | `constants.test.ts` | `[D-CONST]`, `[U-CONST]` |
| `[T-UNITS]` | `units.test.ts` | `[D-UNITS]` |
| `[T-BANDS]` | `bands.test.ts` | `[D-BANDS]`, `formatFrequencyRange()` |
| `[T-EMBANDS]` | `spectrum-emBands.test.ts` | `data/spectrum.ts` exportiert keine zweite Bänderliste mehr; lückenlose Abdeckung von `EXTENDED_EM_BANDS` |
| `[T-PRESETS]` | `presets.test.ts` | `[D-PRESETS]` |
| `[T-PROP]` | `propagation.test.ts` | `[D-PROP]` |
| `[T-NAV]` | `navigation.test.ts` | `[D-NAV]` — Trailing Slash, eindeutige IDs, Baumkonsistenz, `hidden`-Regel |
| `[T-PORTAL]` | `portal.test.ts` | `[R-HOME]` — Bereiche, Suchfeld, Spektrumstreifen |
| `[T-LEARN]` | `learningPaths.test.ts` | `[D-LEARN]` — jeder Schritt ist ein lebender Knoten |
| `[T-LEARNPROG]` | `learningProgress.test.ts` | `[C-LEARNPROG]` — Schema, Fremdwerte, Fortschrittsrechnung |
| `[T-GLOSS]` | `glossary.test.ts` | `[D-GLOSS]` — eindeutige IDs, gültige Verweise, Suchkopplung |
| `[T-WIDGREG]` | `widgetRegistry.test.ts` | `[C-WIDGREG]`/`[D-WIDGETS]` — Komponente je Eintrag, Kapitel belegt, `?w=`-Parser |
| `[T-RADIODATA]` | `radioData.test.ts` | Funkdatensätze auf Struktur und Plausibilität (AFuV, DAB) |
| `[T-RADIOCORR]` | `radioDataCorrections.test.ts` | Die Datenkorrekturen aus Welle 1 |
| `[T-CALCLOGIC]` | `calculators-logic.test.ts` | Logikmodule der Rechner |
| `[T-CALCANT]` | `calculators-antennengewinn.test.ts` | `[C-ANTGAIN]` — 1 m, 10 GHz, η = 0,55 → 37,81 dBi |
| `[T-CALCHOR]` | `calculators-radiohorizont.test.ts` | `[C-HORIZON]` — 4,12·√h und 3,57·√h |
| `[T-CALCDB]` | `calculators-dezibel.test.ts` | `[C-DECIBEL]` — 1 W = 30 dBm = 0 dBW = 136,99 dBµV |
| `[T-FREQCONV]` | `components-FrequencyConverter.test.ts` | `[C-FREQCONV]` — Sollverhalten des `$bindable`-Syncs |
| `[T-POWCONV]` | `components-PowerConverter.test.ts` | `[C-POWCONV]` — dito |
| `[T-FUNKINH]` | `funk-inhalte.test.ts` | Struktur und Anker der Funktechnik-Kapitel |
| `[T-FUNKNAV]` | `funk-navigation.test.ts` | Kapitel sind in `[D-NAV]` und `[D-REL]` verdrahtet |
| `[T-FUNKAFU]` | `funk-amateurfunk.test.ts` | Bandplan-Logik, Leistungsgrenzen je Klasse |
| `[T-FUNKMOBIL]` | `funk-mobilfunk.test.ts` | Mobilfunk-Bandlogik |
| `[T-FUNKKANAL]` | `funk-kanaele.test.ts` | DAB-/DVB-T2-/UKW-Kanalumrechnung |
| `[T-FUNKFILT]` | `funk-filter.test.ts` | Filterlogik von `[C-EMTAB]` |
| `[T-FUNKSPEK]` | `funk-spektrum.test.ts` | Skalen- und Segmentgeometrie der Spektrumleisten |
| `[T-FUNKSEE]` | `funk-seefunk.test.ts` | `[D-MARITIME]` — Verschachtelung, Duplexablage, Leistungsgrenzen |
| `[T-FUNKFLUG]` | `funk-flugfunk.test.ts` | `[D-AVIATION]` — 8,33-kHz-Regel als Rundlauf |
| `[T-FUNKBOS]` | `funk-bos.test.ts` | BOS-Bänder, Raster, TETRA gegen `[D-EMERG]` |
| `[T-FUNKSAT]` | `funk-satellit.test.ts` | `[D-SAT]` — Up-/Downlink-Regel und S-Band-Ausnahme |
| `[T-WMOUNT]` | `widgets-mount.test.ts` | SSR-Rendering der Widgets und `[C-ARTLAY]` |
| `[T-WRADAR]` | `widgets-radar.test.ts` | Radar-Widget-Modelle |
| `[T-WRADAR2]` | `widgets-radar2.test.ts` | FMCW, Blindgeschwindigkeiten, SSR-Impulslagen, Squawk-Bitmuster |
| `[T-WGRUND]` | `widgets-grundlagen.test.ts` | `EmWaveModel`, Kugelausbreitung und Feldstärke, Kapiteldaten der Grundlagen |
| `[T-WPROP]` | `widgets-propagation.test.ts` | Ausbreitungs-Widget-Modelle |
| `[T-UIICON]` | `ui-icons.test.ts` | Icon-Katalog vollständig und konsistent |
| `[T-UINUM]` | `ui-numberInput.test.ts` | `[C-NUMLOGIC]` — Parsen, `pickBestUnit`, Feldformat |
| `[T-ADAPT]` | `contentAdapter.test.ts` | `[K-FUNKADAPT]` |
| `[T-SPEC]` | `spectrum.test.ts` | `[C-SPECTRUM]` — Reihen, Nachschlagen, Ausschnitt, Anordnung, Übersichtsstreifen |
| `[T-SPECSTART]` | `spektrum-startwert.test.ts` | Startwert 100 MHz auf `[R-SPEK]`, Vorrang von `?f=` |
| `[T-PLOT]` | `plot.test.ts` | `plot/` — Zeichenfläche, Teilstriche, Beschriftung, Formate |
| `[T-CURVENAMES]` | `curveNames.test.ts` | `[C-CURVENAMES]` |
| `[T-APPVIEW]` | `applications-view.test.ts` | `[C-APPLOGIC]` — gemeinsame Leistungsachse, Suche, Sortierung, Lage der Balken |
| `[T-HEADER]` | `layout-header.test.ts` | Kopfbereich — offenes Blatt, Pfeiltasten, zweite Zeile, Abschnitte der Seite |
| `[T-ARTCOLS]` | `articleColumns.test.ts` | `[C-ARTCOLS]` — Verteilung auf Text, Rand und volle Breite |
| `[T-SUBSCRIPT]` | `subscript.test.ts` | `[U-SUBSCRIPT]` |
| `[T-FOF2]` | `criticalFrequencyF2.test.ts` | `[U-FOF2]` gegen die Karten zu ITU-R P.1239 |
| `[T-LUF]` | `lowestUsableFrequency.test.ts` | `[U-LUF]` |
| `[T-RAYS]` | `skyWaveRays.test.ts` | Strahlen der Raumwelle und Zeichengeometrie |
| `[T-TERRAIN]` | `charts-gelaende.test.ts` | Erdparabel und engste Stelle im Geländeschnitt |
| `[T-CALCLB]` | `calculators-linkbudget.test.ts` | `[C-LINKBUDGET]` |
| `[T-WIDGLINKS]` | `widgetDeepLinks.test.ts` | Geteilte Widget-Links aus der Zeit vor dem Umbau führen noch ans Ziel |
| `[T-SW]` | `service-worker.test.ts` | Service Worker meldet sich ab und löscht alte Caches |
| `[T-WREF]` | `widgets-referenz.test.ts` · `widgets-korrektur.test.ts` | von Hand prüfbare Referenzwerte der Modelle, als Literale |
| `[T-WRADAR3]` | `widgets-radar3.test.ts` · `widgets-radarpulse-labels.test.ts` | Radargleichung, Pulskompression, Modus-S-Rahmen, Beschriftung des Impulsbilds |
| `[T-WSZENE]` | `widgets-szene.test.ts` | `[C-W-SCENE]` und kleine Modelle |
| `[T-WWISSEN]` | `widgets-em-wellen.test.ts` · `widgets-dezibel.test.ts` · `widgets-leistung.test.ts` · `widgets-mathematik.test.ts` · `widgets-wellenausbreitung.test.ts` · `widgets-ionosphaere.test.ts` · `widgets-antennen.test.ts` · `widgets-modulation.test.ts` · `widgets-modulationslabor.test.ts` | Widget-Modelle der Grundlagenkapitel |
| `[T-WFUNK]` | `widgets-rundfunk.test.ts` · `widgets-mobilfunk.test.ts` · `widgets-amateurfunk.test.ts` · `bandOpeningPlan.test.ts` · `widgets-seefunk.test.ts` · `widgets-flugfunk.test.ts` · `widgets-satellitenfunk.test.ts` · `widgets-c.test.ts` | Widget-Modelle der Funktechnik-Kapitel |
| `[T-CONV-RULES]` | `conventions.test.ts` | **Hausordnung**: Komponentengröße ≤ 300 Zeilen, Tokens statt Hex-Farben, Trailing Slash in der Navigations-Registry; die Ausnahmelisten sind leer |

---

## Konventionen

### 1. `navigation.ts` ist die einzige Quelle für Seiten

Jede neue Seite braucht **zuerst** einen Knoten in `NAV_TREE` (`[D-NAV]`). Pflicht sind `id`, `label`, `href` **mit** Trailing Slash und `status`. Dazu kommen `short` (kürzerer Name für die Kopfzeile), `group` (Zwischenüberschrift im Bereich), `description`, `icon` und `keywords`.

`label` ist zugleich Menüname, Seitentitel und Brotkrümel. Aus dem Baum ziehen automatisch:

- Kopfzeilen und „Alle Seiten"
- Bereichsseiten, Startseite und Sitemap
- Suchindex, Kapitelblättern und Metadaten

Es gibt **keine** zweite Label- oder Linkliste. `NAV_AREAS` sind die vier Bereiche, `FOOTER_NODES` die beiden Seiten der Fußzeile. Beide leiten sich aus dem Baum ab.

`status: 'geplant'` markiert angekündigte Seiten: sie erscheinen ausgegraut und werden nicht verlinkt. `hidden: true` markiert Seiten ohne Platz in der Navigation (`[R-SUCHE]`).

**Fällt eine Seite weg,** bleibt unter der alten Adresse eine `+page.ts` mit `redirect(308, …)` und eine leere `+page.svelte`. Interne Links zeigen direkt auf das neue Ziel.

### 2. `pageMeta()` statt `<svelte:head>`

```ts
// src/routes/wissen/antennen/+page.ts
import { pageMeta } from '$lib/data/navigation';
export const load = () => pageMeta('/wissen/antennen/');
```

Titel und Beschreibung kommen aus dem Navigationsknoten; `[C-META]` im Root-Layout erzeugt daraus als **einzige** Stelle `<title>`, `description`, `canonical`, `og:*`, `twitter:*` und die JSON-LD-Breadcrumbs. Abweichungen als Overrides: `pageMeta('/…/', { title: '…' })`. Kein `<svelte:head>` in Seiten.

### 3. Trailing Slash

`trailingSlash: 'always'` im Root-Layout. **Jeder** interne Link endet auf `/` — sonst entsteht beim statischen Hosting ein Redirect oder ein 404. `normalizeHref()` ergänzt ihn, wo Pfade programmatisch entstehen. Anker hängen **hinter** dem Schrägstrich: `/wissen/radar/grundlagen/#rcs`.

### 4. `relations.ts` statt handgeschriebener Linkblöcke

Jede Seite nennt in `RELATIONS` (`[D-REL]`) 3–6 Ziele mit einem knappen Grund, davon mindestens eines aus einem anderen Bereich. Rückverweise ergänzt `getRelatedTopics()` zur Laufzeit. Auf der Seite steht nur `<RelatedTopics href="/…/" />`. Ausgenommen sind `hidden`-Knoten.

### 5. Content-Architektur und Artikelraster

Kapiteltexte sind Daten in `src/lib/content`, kein Markup. Ein `KnowledgeArticle` besteht aus `ArticleSection`s aus typisierten Blöcken; `[C-ARTBLOCK]` bildet jeden Blocktyp auf eine UI-Komponente ab. Anker-IDs stehen in den Daten, ohne Umlaute, und landen im Inhaltsverzeichnis **und** in der URL. Zahlenbeispiele im Text werden aus den zentralen Utilities berechnet, nicht hartkodiert. Mehrteilige Kapitel liegen in einem Unterordner mit `index.ts` als Hub.

**Das Raster hat zwölf Spalten.** Die Kapiteltexte kennen es nicht; `[C-ARTCOLS]` ordnet jeden Block nach Typ und Größe zu:

| Platz | Spalten | Inhalt |
|---|---|---|
| Text | 7 | Absätze, Listen, Formeln, Begriffslisten, Fragen |
| Rand | 5 | Formelzeichen, kleine Tabellen, Merksätze, wenn der Rand kürzer ist |
| volle Breite | 12 | Widgets, große Tabellen, ab drei Karten |

Unter 900 px Artikelbreite steht der Rand unter dem Text.

### 6. Widget-Muster

```
widgets/XyzModel.ts          reine Rechenfunktionen, ohne DOM, mit Test
widgets/XyzWidget.svelte     Regler + Bühne, gerahmt von [C-WIDGFRAME]
knowledge/widgetRegistry.ts  ID → Komponente
data/widgets.ts              Bezeichnung, Beschreibung, Stichworte, Kapitel
content/…                    referenziert nur { type: 'widget', id: 'xyz' }
```

**Reihenfolge im Rahmen,** von oben nach unten:

1. Titel mit Start/Pause und „Link zum Widget kopieren"
2. `results`: Ablesung aus `[C-RESULT]`
3. Bühne; `controls` stehen ab 1184 px Rahmenbreite daneben, sonst darunter
4. `note`: Erklärkasten (`[C-CALLOUT]`). Er steht nie zwischen Ablesung und Bühne.
5. `footnote`: Quelle und Annahmen
6. `dataTable`: aufklappbare Wertetabelle

`description` ist Pflicht und wird zur Textalternative der Bühne. Die Wertetabelle macht jede Grafik auch ohne Sicht auswertbar.

Animierte Widgets nutzen `[C-ANIMLOOP]`:

```ts
const loop = new AnimationLoop();
$effect(() => loop.attach());   // stoppt bei prefers-reduced-motion und verborgenem Tab
```

### 7. Widget-Deep-Links (`?w=`)

Jede Kapitelseite nimmt `?w=<widgetId>`: `[C-ARTLAY]` rollt zum Anker `#widget-<id>` und setzt den Fokus, `[C-WIDGFRAME]` bietet „Link zum Widget kopieren". `parseWidgetParam()` nimmt **nur bekannte Kennungen** an, damit kein Fremdwert in eine Anker-ID gerät. Der Suchindex führt jedes Widget mit `href = <kapitel>/?w=<id>`.

**Neues Widget = zwei Zeilen:** Komponente in `[C-WIDGREG]`, Metadaten in `[D-WIDGETS]`.

**Geteilte Links bleiben gültig.** Zwei Regeln sorgen dafür, `[T-WIDGLINKS]` prüft sie:

- **Widget zieht um:** `chapterHref` im Katalog anpassen. `widgetDetour()` leitet alte Links auf das neue Kapitel.
- **Widgets werden zusammengelegt:** die alte Kennung in `WIDGET_ALIASES` auf die neue zeigen lassen.

| alte Kennung | führt auf |
|---|---|
| `constellation` | `modulation-visualizer` |
| `field-strength` | `inverse-square` |
| `rcs-comparison` | `radar-range` |

### 8. Diagramm-Muster

Jedes Diagramm sitzt in `[C-CHARTFRAME]` und zeichnet mit den Bausteinen aus `plot/`:

- `[C-PLOT]` misst seine Breite selbst; Aufrufer geben keine Breite vor.
- `plotFrame()` rechnet Höhe und Ränder. Gezeichnet wird in echten Pixeln **ohne** `viewBox`, damit Schrift nie mitskaliert.
- Farben kommen aus `[C-PLOTCOL]`, Zahlen aus `[C-PLOTFMT]` oder `[U-FMT]`, nicht aus `d3-format`.
- `description` ist Pflicht, `dataTable` die Regel, `footnote` nennt die Quelle.
- Die Datenaufbereitung liegt in einem Modul neben der Komponente.

Alle Gestaltungsregeln für Diagramme stehen in `STYLE_GUIDE.md`, die Bausteine in `src/lib/components/plot/README.md`.

### 9. Rechner-Muster

Alle neun Rechner unter `/rechner/` füllen dasselbe Gerüst `[C-CALCSHELL]`:

1. Logikmodul `<name>.svelte.ts` mit `*_PARAMS` (Standardwerte und Grenzen), Vorgaben und Rechenkette
2. Zustand über `CalculatorState(*_PARAMS)` aus `[C-CALCSTATE]`; er schreibt entprellt in die URL (`[U-URL]`)
3. Eingaben aus `[C-CALCFIELD]`, Ergebnisse als `readings`, Formeln als `formulas`
4. Diagramm im Snippet `chart`, Zusatzabschnitte als `children`

„Link kopieren" und „Zurücksetzen" bringt das Gerüst mit (`[C-CALCACT]`). Der Titel kommt aus `NAV_TREE`.

### 10. Lernpfad-Muster

Ein Pfad in `[D-LEARN]` ist eine Liste von Schritten mit `href`, Lernziel und optionalem `optional: true`. **Jeder Schritt muss ein lebender Knoten aus `[D-NAV]` sein** — `[T-LEARN]` prüft das streng, und `resolvePathSteps()` blendet zur Laufzeit jeden Schritt aus, dessen Knoten fehlt oder `geplant` ist (sonst bricht `adapter-static` mit `strict: true` beim Prerendern über tote Links ab). Der Fortschritt ist gerätelokal und wird erst im `$effect` gelesen, damit prerendertes und hydriertes Markup übereinstimmen.

### 11. UI und Styling

Nur Tokens aus `[S-CSS]`, keine Hex-Farben in Komponenten; Icons über `[C-ICON]`, keine Emoji; Fokusring und Kontraste kommen aus dem Design-System. Details: `STYLE_GUIDE.md`.

**Layout:** Seiten laufen über die volle Breite, der einzige seitliche Rand ist `--page-gutter` (0,75 rem). Eine Route setzt **keinen** eigenen Seitenrand zusätzlich zu `main`. Nur Kapiteltexte haben eine Lesebreite: Sie stehen im Artikelraster aus Konvention 5.

**Erscheinungsbild:** keine Schatten, Radius 2 px (Flächen höchstens 4 px), Gliederung über 1-px-Linien, keine verschachtelten Karten.

`[T-CONV-RULES]` prüft Komponentengröße, Hex-Farben und Trailing Slash. Beide Ausnahmelisten sind **leer**.

### 12. Zahlenformat, Formelzeichen und Sprache

**Zahlen** erscheinen durchgängig in **de-DE**: Dezimalkomma, Tausenderpunkt („220,352 MHz", „30.000 km"). Alles läuft über `formatLocaleNumber()` und `formatFixed()` aus `[U-FMT]`; Eingaben akzeptieren Komma **und** Punkt (`parseLocaleNumber()`).

**Minuszeichen:** Die Anzeige verwendet „−" (U+2212), die Formatierer setzen es selbst. Eingabefelder, URL und Zwischenablage behalten „-". `toInputText()` übersetzt von der Anzeige ins Feld.

**Formelzeichen** stehen in den Daten mit Unterstrich, etwa `P_r`, und erscheinen tiefgestellt. Nie den Unterstrich zeigen:

- Text: `[C-MATHTEXT]`
- HTML aus Daten: `subscriptHtml()` aus `[U-SUBSCRIPT]`
- SVG: `[C-LABEL]` oder `splitSubscripts()` mit `<tspan>`
- Vorlesetexte: `spokenSubscripts()`

**Umlaute:** Echte Umlaute (`ä ö ü ß`) in UI, Kommentaren und Doku — **außer** in Verzeichnis- und Dateinamen, die in URLs landen (`kanalkapazitaet`, `daempfung`, `frequenzbaender`, `sekundaerradar`).

---

## Styling & Konfiguration

- **`[S-CSS]`** — `src/app.css` — Design-System: `@theme static`-Tokens, Light/Dark über `@custom-variant`, Layout- und Tabellenklassen, Fokusring
- **`[CFG-HTML]`** — `src/app.html` — Grundgerüst, Anti-FOUC-Skript für das Theme
- **`[CFG-SVELTE]`** — `svelte.config.js` — SvelteKit mit `adapter-static` (`fallback: 404.html`, `precompress`, `strict`)
- **`[CFG-VITE]`** — `vite.config.ts` — Vite + Tailwind
- **`[CFG-TEST]`** — `vitest.config.ts` — jsdom, `src/tests/setup.ts`, `resolve.conditions: ['browser']` unter Vitest (für Komponententests), kein manueller `$lib`-Alias
- **`[CFG-TS]`** — `tsconfig.json` — TypeScript strict
- **`[CFG-PKG]`** — `package.json` — Abhängigkeiten (`d3-scale`, `d3-shape`) und npm-Scripts
- **`[L-ROOT]`** — `src/routes/+layout.svelte` / `+layout.ts` — Prerender, Trailing Slash, `[C-HEADER]`, `[C-FOOTER]`, `[C-PALETTE]`, `[C-META]`

---

## ID-Schnellreferenz

| Prefix | Bedeutung | Beispiel |
|--------|-----------|----------|
| `R-` | Route / Seite | `[R-FSPL]` = FSPL-Rechnerseite |
| `C-` | Komponente | `[C-ATTEN]` = Dämpfungsdiagramm |
| `C-W-` | Interaktives Widget | `[C-W-DOPPLER]` = Doppler-Widget |
| `U-` | Utility-Modul | `[U-CALC]` = Berechnungsfunktionen |
| `D-` | Daten-Modul | `[D-BANDS]` = Banddefinitionen |
| `K-` | Content-Modul (Kapiteltext) | `[K-RADARGRUND]` = Radar-Grundlagen |
| `S-` | Store | `[S-ATMO]` = Atmosphären-Parameter |
| `T-` | Test | `[T-CALC]` = Tests für Berechnungen |
| `L-` | Layout | `[L-ROOT]` = Wurzel-Layout |
| `CFG-` | Konfiguration | `[CFG-PKG]` = package.json |
| `S-CSS` | Stylesheet | `[S-CSS]` = app.css Design-System |

### Entfallene IDs

| ID | Bis | Grund |
|---|---|---|
| `[C-EXPORT]` | `ui/ExportMenu.svelte` | PNG-/PDF-Export entfernt; `jspdf` und `html2canvas` sind keine Abhängigkeiten mehr |
| `[C-BANDEXP]` | `charts/FrequencyBandExplorer.svelte` | im Spektrum aufgegangen |
| `[C-SPECWAVEAX]`, `[C-SPECFREQAX]`, `[C-SPECROWS]`, `[C-SPECMARK]`, `[C-SPECCUR]`, `[C-SPECLEG]`, `[C-SPECTIP]` | `Spectrum*.svelte` in `components/` | ersetzt durch `[C-SPECFIG]` und `plot/` |
| `[C-SPECZOOM]`, `[C-SPECCURLOGIC]`, `[C-SPECFMT]` | `spectrumZoom.ts` u. a. | ersetzt durch `[C-SPECSTATE]` und `plot/` |
| `[C-BANDSIDE]`, `[C-BANDSERV]`, `[C-BANDTAGS]`, `[C-BANDLOGIC]` | `BandDetailSidebar.svelte` u. a. | ersetzt durch `[C-BANDINFO]`, `[C-BANDFACTS]`, `[C-BANDAPPS]` |
| `[C-FREQPRESETS]`, `[C-FREQFORMULA]` | `converters/FrequencyPresets.svelte` u. a. | in `[C-FREQCONV]` und `[C-FIELDPAIR]` aufgegangen |
| `[C-MEGA]`, `[C-MOBILE]`, `[C-MOBILEGRP]` | `layout/MegaMenu.svelte` u. a. | ersetzt durch `[C-SECTIONROW]` und `[C-ALLPAGES]` |
| `[C-BREAD]` | `ui/Breadcrumb.svelte` | Kopfzeile 2 zeigt den Ort |
| `[C-RELLINK]`, `[C-PROPMODE]` | `ui/RelatedLinks.svelte`, `ui/PropagationModeIndicator.svelte` | ohne Verwendung |
| `[C-POWERDB]`, `[C-POWCTRL]`, `[C-POWLEG]`, `[C-POWTAB]`, `[C-POWTIP]` | `charts/PowerDbChart.svelte` u. a. | in `[C-APPDB]` aufgegangen |
| `[C-APPOVER]`, `[C-APPDET]` | `charts/ApplicationOverlay.svelte` u. a. | in `[C-APPDB]` aufgegangen |
| `[C-LEARNBAR]` | `learning/LearningPathBar.svelte` | ersetzt durch `[C-PATHROW]` |
| `[C-PORTTILES]`, `[C-PORTCONTENT]` | `portal/PortalTiles.svelte`, `portal/portalContent.ts` | Startseite zeigt jede Seite nur einmal |
| `[T-SPECZOOM]`, `[T-SPECFMT]`, `[T-MEGA]`, `[T-BANDDET]` | Tests der entfallenen Module | ersetzt durch `[T-SPEC]`, `[T-PLOT]`, `[T-HEADER]` |
