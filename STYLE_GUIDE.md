# Bandbreite Style Guide

Dieses Dokument definiert die Design-Standards des Bandbreite-Projekts.
Grundlage ist ein **einziges Token-System** in `src/app.css`, aus dem Tailwind 4
automatisch Utilities erzeugt. Alle Komponenten halten sich daran.

---

## Inhaltsverzeichnis

1. [Grundprinzipien](#grundprinzipien)
2. [Design-Tokens](#design-tokens)
3. [Theme und Dark-Mode](#theme-und-dark-mode)
4. [Layout-Klassen](#layout-klassen)
5. [Fokus und Accessibility](#fokus-und-accessibility)
6. [Komponentenbibliothek](#komponentenbibliothek)
7. [Diagramme](#diagramme)
8. [Zahlen und Formelzeichen](#zahlen-und-formelzeichen)
9. [UTF-8 Richtlinien](#utf-8-richtlinien)
10. [Do's and Don'ts](#dos-and-donts)
11. [Checkliste für neue Komponenten](#checkliste-für-neue-komponenten)

---

## Grundprinzipien

1. **Eine Quelle der Wahrheit.** Farben, Radien, Schatten und Breiten stehen im
   `@theme`-Block von `src/app.css`. Sie sind gleichzeitig CSS-Variable
   (`var(--color-surface)`) **und** Tailwind-Utility (`bg-surface`).
2. **Keine Hex-Farben in Komponenten.** Weder in `<style>` noch in `style=""`
   noch in TypeScript-Farbtabellen. Stattdessen `var(--color-…)`.
3. **Keine Rohpaletten-Utilities.** `bg-slate-700`, `text-blue-500`,
   `dark:text-amber-400` sind verboten — sie kennen das Theme nicht.
4. **Umlaute sind Pflicht** in UI-Texten und Kommentaren; Verzeichnis- und
   Dateinamen bleiben ohne.
5. **Keine Emoji als Icons.** Alle Symbole kommen aus `Icon.svelte`.

---

## Zielbild: Datenblatt

Stilrichtung: *technisch, wie ein Datenblatt*. Der Besitzer hat das mit fünf
freigegebenen Entwürfen festgelegt. Diese Regeln gehen jeder neuen Komponente vor:

1. **Volle Breite für Seiten.** Einziger seitlicher Rand ist `--page-gutter`
   (0,75 rem). Eine Route setzt keinen eigenen dazu.
2. **Lesebreite nur im Kapiteltext.** Kapitel stehen im
   [Artikelraster](#artikelraster): Text auf 7 von 12 Spalten, Nebenangaben auf 5.
3. **Kein Schatten.** Tiefe entsteht durch 1-px-Linien in `--color-line`.
4. **Kopflinien gliedern.** Über jedem Abschnitt, Widget und Tabellenblock steht
   eine 1-px-Linie in `--color-line-head`.
5. **Eckenradius 2 px,** Flächen höchstens 4 px. `--radius-pill` bleibt für runde
   Punkte und Reglergriffe.
6. **Flächen sind `--color-surface` oder `--color-base`** — keine getönten
   Semantikflächen. Semantik trägt die Textfarbe oder eine 2-px-Kante.
7. **Zwei Farben mit fester Bedeutung.** Blau (`--color-brand`) heißt gewählt oder
   bedienbar. Orange (`--color-marker`) heißt: Das ist dein eingestellter Wert.
   Weitere Farben gibt es nur in Diagrammen und für Warnungen.
8. **Jede Unterscheidung bleibt ohne Farbe sichtbar,** durch Beschriftung, Form oder
   Strichart.

Der Dunkelmodus folgt denselben Regeln — nur die Farben wechseln.

### Migrationsregeln (alt → neu)

| Alt | Neu |
| --- | --- |
| `bg-slate-700` / `bg-slate-800` | `bg-elevated` / `bg-surface` |
| `text-slate-400` | `text-ink-subtle` |
| `text-slate-300` | `text-ink-muted` |
| `hover:bg-slate-600` | `hover:bg-hover` |
| `text-blue-500 dark:text-blue-400` | `text-brand` |
| `bg-blue-600 text-white` | `bg-brand text-brand-on` |
| `bg-amber-100 … text-amber-600` | `bg-warning-soft text-warning-ink` |
| Hex-Wert einer Kurve | `SERIES[n]` oder `orderedColors(n)` aus `plot/` |
| Hex-Wert einer Marke | `MARKER` aus `plot/` |

---

## Design-Tokens

Alle Tokens stehen in `src/app.css` im Block `@theme static { … }`.
Einige alte Namen (`--color-bg-surface`, `--color-text-primary`, …) stehen als
**Aliase** im nachfolgenden `:root`-Block, weil `ui/InfoTooltip` und
`routes/+layout.svelte` sie noch verwenden. Für **neuen** Code gelten die Namen
aus den Tabellen unten.

### Flächen

| Token | Utility | Hell | Dunkel | Verwendung |
| --- | --- | --- | --- | --- |
| `--color-base` | `bg-base` | `#f8fafc` | `#0f172a` | Seitenhintergrund |
| `--color-surface` | `bg-surface` | `#ffffff` | `#1e293b` | umrandete Flächen: Bühnen, Karten, Kopfzeile |
| `--color-elevated` | `bg-elevated` | `#f1f5f9` | `#28364b` | abgesetzte Flächen |
| `--color-sunken` | `bg-sunken` | `#f1f5f9` | `#28364b` | Code, vertiefte Flächen |
| `--color-input` | `bg-input` | `#ffffff` | `#1e293b` | Eingabefelder |
| `--color-hover` | `bg-hover` | `#e2e8f0` | `#334155` | Fläche beim Überfahren |

### Text

| Token | Utility | Hell | Dunkel | Kontrast auf `surface`, hell / dunkel |
| --- | --- | --- | --- | --- |
| `--color-ink` | `text-ink` | `#0f172a` | `#f1f5f9` | 17,9:1 / 13,4:1 |
| `--color-ink-muted` | `text-ink-muted` | `#475569` | `#cbd5e1` | 7,6:1 / 9,9:1 |
| `--color-ink-subtle` | `text-ink-subtle` | `#5b6b82` | `#a3b1c4` | 5,4:1 / 6,7:1 |
| `--color-ink-faint` | `text-ink-faint` | `#5b6b82` | `#a3b1c4` | 5,4:1 / 6,7:1 |

`--color-ink-faint` ist wertgleich mit `--color-ink-subtle` und gilt auch für
`::placeholder`.

### Linien

| Token | Utility | Hell | Dunkel | Verwendung |
| --- | --- | --- | --- | --- |
| `--color-line` | `border-line` | `#cbd5e1` | `#475569` | Standardrahmen |
| `--color-line-subtle` | `border-line-subtle` | `#e2e8f0` | `#33425a` | Trennlinien in Listen und Tabellen |
| `--color-line-strong` | `border-line-strong` | `#7b8aa1` | `#7d8da5` | Rahmen von Bedienelementen (3,5:1 / 4,3:1) |
| `--color-line-head` | – | `#0f172a` | `#cbd5e1` | Kopflinie über Abschnitt, Widget, Tabelle |
| `--color-focus-ring` | – | `#2563eb` | `#93c5fd` | Fokusring |

Bedienelemente verwenden `--color-line-strong`, weil WCAG 1.4.11 für UI-Grenzen
3:1 fordert.

### Marke und Semantik

Jede semantische Rolle hat drei Töne: `X` (gefüllte Fläche/Indikator),
`X-soft` (weiche Fläche) und `X-ink` (Schrift auf `X-soft` **und** auf `surface`).
Alle `-ink`-auf-`-soft`-Paarungen liegen über 8:1.

| Rolle | Solid | Soft | Ink |
| --- | --- | --- | --- |
| Marke | `--color-brand` | `--color-brand-soft` | `--color-brand-ink` |
| Erfolg | `--color-success` | `--color-success-soft` | `--color-success-ink` |
| Warnung | `--color-warning` | `--color-warning-soft` | `--color-warning-ink` |
| Fehler | `--color-danger` | `--color-danger-soft` | `--color-danger-ink` |
| Info | `--color-info` | `--color-info-soft` | `--color-info-ink` |
| Neutral | – | `--color-neutral-soft` | `--color-neutral-ink` |

Ergänzend: `--color-brand-hover`, `--color-brand-on` (Schrift auf Markenfläche) und
`--color-on-solid` (Schrift auf jeder gefüllten Semantikfläche).

### Diagrammfarben

| Token | Hell | Dunkel | Bedeutung |
| --- | --- | --- | --- |
| `--color-marker` | `#c2410c` | `#f0702a` | **nur** der eingestellte Wert |
| `--color-series-1` | `#2563eb` | `#4b8df8` | Kategorie 1 |
| `--color-series-2` | `#0d9488` | `#0d9488` | Kategorie 2 |
| `--color-series-3` | `#9d1c9b` | `#e066c2` | Kategorie 3 |
| `--color-rest` | `#8494ab` | `#64748b` | alles, was keine eigene Farbe braucht |
| `--color-step-1` | `#8fb2f7` | `#3a68cf` | geordnete Reihe, kleinster Wert |
| `--color-step-2` | `#5d8bee` | `#5f90f5` | geordnete Reihe |
| `--color-step-3` | `#2f62da` | `#93b6fa` | geordnete Reihe |
| `--color-step-4` | `#173a94` | `#cbdcfe` | geordnete Reihe, größter Wert |
| `--color-ground-wave` | `#0d9488` | `#0d9488` | Bodenwelle |
| `--color-sky-wave` | `#9d1c9b` | `#e066c2` | Raumwelle |
| `--color-line-of-sight` | `#475569` | `#cbd5e1` | Sichtverbindung |
| `--color-band` | `#e2e8f0` | `#334155` | Bandzelle |
| `--color-lead` | `#334155` | `#cbd5e1` | Leitband (ITU) und aktive Bandzelle |
| `--color-grid` | `#e2e8f0` | `#33425a` | Gitter |
| `--color-axis` | `#64748b` | `#94a3b8` | Achsen |

Wie die Farben eingesetzt werden, steht unter [Diagramme](#diagramme).

**Nicht für neuen Code:** `--color-series-4`, `-6`, `-7`, `-8` und
`--color-series-1-solid`. Sie haben nur noch einzelne Fundstellen.

### Schriftgrößen

| px | Token | Verwendung |
| --- | --- | --- |
| 28 | `--font-size-3xl` | Seitentitel, wichtigster Wert einer Ablesung |
| 20 | `--font-size-2xl` | Abschnitt |
| 16 | `--font-size-lg` | Unterabschnitt, Werte |
| 15 | `--font-size-base` | Text |
| 13 | `--font-size-sm` | Bedienung, Fußnote |
| 12 | `--font-size-xs` | Diagramm, Feldname, Tabellenkopf |
| 11 | `--text-2xs` | nur graue Nebenangaben |

Die Utilities `text-xs` bis `text-3xl` tragen dieselben Werte. Schriftfamilien:
`--font-sans` für Text und Bedienung, `--font-mono` für Formeln. Titel und Abschnitte
haben das Gewicht `--font-weight-heading` (650), darunter reicht `semibold`.

### Abstände, Radien, Breiten

| Token | Wert | Verwendung |
| --- | --- | --- |
| `--page-gutter` | 12 px | Seitenrand auf allen Breiten |
| `--radius-control`, `--radius-sm`, `--radius-md` | 2 px | Bedienelemente, Bühnen |
| `--radius-lg`, `--radius-xl` | 4 px | Suchfenster |
| `--radius-pill` | rund | **nur** Punkte und Reglergriffe |
| `--shadow-sm`, `--shadow-md`, `--shadow-lg` | `none` | es gibt keine Schatten |

Abstände folgen den Stufen 4, 8, 12, 16, 24 und 40 px und stehen als `rem` in der
Komponente; 40 px stehen vor einem Abschnitt.

---

## Theme und Dark-Mode

### Bindung an die Klasse

```css
@custom-variant dark (&:where(.dark, .dark *));
```

Ohne diese Zeile reagieren in Tailwind 4 **alle** `dark:`-Utilities auf
`prefers-color-scheme` statt auf den Umschalter. Sie steht in `app.css`
direkt nach dem Tailwind-Import.

### Anti-FOUC

`src/app.html` enthält vor `%sveltekit.head%` ein blockierendes Inline-Skript,
das `.dark` und `color-scheme` setzt, bevor gerendert wird. Am `<html>`-Element
steht **keine** feste `class="dark"` mehr.

### Drei Zustände, eine Schaltfläche

`ThemeToggle.svelte` ist **eine** Icon-Schaltfläche, die reihum weiterschaltet:
hell → dunkel → System → hell. Das Icon zeigt den aktuellen Zustand,
`aria-label` und `title` nennen ihn samt dem Ziel des nächsten Klicks.
Gespeichert wird unter `localStorage['theme']` als
`'light' | 'dark' | 'system'`. Bei `'system'` folgt die Anzeige der
Systemeinstellung live (`matchMedia`-Listener).

### `color-scheme`

`:root { color-scheme: light }` und `.dark { color-scheme: dark }` sorgen dafür,
dass native Widgets (Select-Popup, Number-Spinner, Scrollbar, Autofill) das
richtige Schema verwenden.

---

## Layout-Klassen

| Klasse | Wirkung |
| --- | --- |
| `.data-table` | Nachschlagetabelle über die volle Spaltenbreite; `.is-current` hebt die Zeile hervor, um die es gerade geht |
| `.table-scroll` | horizontaler Scroll-Container für breite Tabellen |
| `.prose` | Typografie für `h2`–`h4`, `p`, Listen, Tabellen, `code` |

**Overflow-Regel:** Überbreite Inhalte scrollen in ihrem eigenen Container,
niemals die Seite. Diagramme scrollen gar nicht: Sie rechnen mit ihrer Breite.

### Artikelraster

Kapitel stehen in zwölf Spalten. `ArticleLayout` setzt das Raster, die Kapiteltexte
kennen es nicht.

| Bereich | 7 Spalten | 5 Spalten |
| --- | --- | --- |
| Kapitelkopf | Titel, Einleitung, Inhalt | Lernziele |
| Abschnitt | Text, Formeln | Formelzeichen, kleine Tabellen, Merksätze |
| Kapitelende | Quellen | verwandte Themen |

- **Widgets, große Tabellen und Reihen ab drei Karten** gehen über alle zwölf Spalten.
- **Unter 900 px Artikelbreite** steht die Randspalte unter dem Text.
- **Die Zuordnung** folgt aus Typ und Größe der Blöcke, siehe
  `knowledge/articleColumns.ts`.

### Kopf und Fuß

Der Kopf hat zwei flache Zeilen von zusammen 80 px und klebt oben. Kein Schatten, nur
1-px-Linien. `scroll-padding-top` (5,5 rem) hält Sprungziele darunter frei.

| Baustein | Regel |
| --- | --- |
| `HeaderRow` | Zeile 1: Name, vier Bereiche, „Alle Seiten", Suche, Theme. |
| `SectionRow` | Zeile 2: Seiten des Bereichs, die aktuelle mit Unterstrich in Akzentfarbe. |
| `SectionsMenu` | „Auf dieser Seite": ersetzt ein mitlaufendes Inhaltsverzeichnis. |
| `PathRow` | ersetzt Zeile 2, solange ein Lernpfad aktiv ist. |
| `AllPages` | Tafel mit allen Seiten; auf schmalen Schirmen das Menü. |
| `Footer` | eine Zeile, `--font-size-xs`, 1-px-Oberlinie. |

Sichtbare Brotkrümel gibt es nicht. Zeile 2 zeigt, wo man ist.

---

## Fokus und Accessibility

- Es gibt **genau einen** Fokusring, global definiert:
  `:focus-visible { outline: 2px solid var(--color-focus-ring); outline-offset: 2px }`.
- `outline: none` und `focus:outline-none` sind verboten. Wer den Ring
  unterdrücken will, nutzt `:focus:not(:focus-visible)` — das steht bereits global.
- Jedes interaktive Element ist per Tastatur erreichbar und hat ein Label
  (`aria-label` oder ein verbundenes `<label for>`).
- Umschalter tragen `aria-pressed`, Reiter das vollständige Tabs-Muster.
- Diagramme sind `role="img"` mit `aria-label` und haben eine aufklappbare
  Wertetabelle. Selbst bedienbare Diagramme setzen `interactive` und werden zur Gruppe.
- `prefers-reduced-motion` schaltet Transitions und Animationen global ab;
  JS-Animationen (`requestAnimationFrame`) müssen das zusätzlich selbst prüfen.

---

## Komponentenbibliothek

Alle Komponenten liegen in `src/lib/components/ui/` (Ausnahmen: `ChartFrame`
unter `charts/`, `HubList` unter `portal/`, `Panel` unter `funk/`), nutzen
Svelte-5-Runes, `$props()`, `$bindable()` und Snippets statt Slots. Jede
akzeptiert ein `class`-Passthrough.

### Icon

Strichzeichnungen aus dem Katalog `icons.ts` (51 Icons, 24×24, `currentColor`).

| Prop | Typ | Standard | Bedeutung |
| --- | --- | --- | --- |
| `name` | `IconName` | – | Katalogname (Pflicht) |
| `size` | `number` | `20` | Kantenlänge in px |
| `label` | `string` | – | Textalternative; ohne sie ist das Icon `aria-hidden` |
| `strokeWidth` | `number` | `1.75` | Strichstärke |

```svelte
<Icon name="antenna" size={18} />
<Icon name="warning" label="Warnung" />
```

Katalog: `search menu close chevron-down chevron-right chevron-left arrow-right
external sun moon monitor calculator radio book database wave antenna satellite
signal spectrum globe radar radio-tower broadcast waves ellipse target smartphone
cloud power layers exchange bar-chart trending-down activity sigma list table map
file-text info warning check copy share reset filter sliders clock play pause`.

### Button

| Prop | Typ | Standard |
| --- | --- | --- |
| `variant` | `'primary' \| 'secondary' \| 'ghost' \| 'danger'` | `'secondary'` |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` |
| `href` | `string` | – (rendert `<a>` statt `<button>`) |
| `icon` / `iconEnd` | `IconName` | – |
| `iconOnly` | `boolean` | `false` (dann ist `label` Pflicht) |
| `loading` / `disabled` / `fullWidth` | `boolean` | `false` |
| `pressed` | `boolean` | – (setzt `aria-pressed`) |
| `type` | `'button' \| 'submit' \| 'reset'` | `'button'` |
| `label` / `title` | `string` | – |
| `onclick` | `(e: MouseEvent) => void` | – |

```svelte
<Button variant="primary" icon="calculator" onclick={berechnen}>Berechnen</Button>
<Button href="/rechner/fspl/" iconEnd="arrow-right">Zum Rechner</Button>
<Button iconOnly icon="reset" label="Zurücksetzen" variant="ghost" />
```

### Badge

Text in `--color-ink-muted` mit 1-px-Rahmen — **keine** Farbflächen.
`variant` (`soft|solid|outline`) bleibt als Prop gültig, sieht aber überall
gleich aus; die Semantik trägt allein die Textfarbe.

| Prop | Typ | Standard |
| --- | --- | --- |
| `tone` | `'neutral' \| 'brand' \| 'success' \| 'warning' \| 'danger' \| 'info'` | `'neutral'` |
| `variant` | `'soft' \| 'solid' \| 'outline'` | `'soft'` |
| `size` | `'sm' \| 'md'` | `'sm'` |
| `dot` | `boolean` | `false` |
| `icon` | `IconName` | – |
| `srPrefix` | `string` | – (nur vorgelesene Erläuterung) |

```svelte
<Badge tone="success" dot srPrefix="Status">Aktiv</Badge>
```

### SectionHeader

Erzwingt die Überschriftenhierarchie und liefert Anker-IDs für das
Inhaltsverzeichnis. Ebene 2 steht unter einer Kopflinie.

| Prop | Typ | Standard |
| --- | --- | --- |
| `title` | `string` | – |
| `level` | `2 \| 3` | `2` |
| `id` | `string` | aus `title` abgeleitet (`slugify`) |
| `eyebrow` / `description` | `string` | – |
| `anchor` | `boolean` | `true` |
| `actions` | `Snippet` | – |

```svelte
<SectionHeader title="Atmosphärische Fenster" level={2} eyebrow="Ausbreitung" />
```

### Callout

Linke 2-px-Linie, **kein** Hintergrund. Nur `warning` färbt die Linie, alle
anderen Töne sind grau.

| Prop | Typ | Standard |
| --- | --- | --- |
| `tone` | `'info' \| 'warning' \| 'tip' \| 'formula'` | `'info'` |
| `title` | `string` | – |
| `source` | `string` | – |
| `collapsible` | `boolean` | `false` |
| `open` | `boolean` (`$bindable`) | `true` |

```svelte
<Callout tone="warning" title="Mehrdeutigkeit">
  Die Zielentfernung überschreitet die eindeutige Maximalreichweite.
</Callout>
```

### Select

| Prop | Typ | Standard |
| --- | --- | --- |
| `label` | `string` | – |
| `value` | `string` (`$bindable`) | – |
| `options` | `{ value, label, group?, disabled? }[]` | – |
| `placeholder` | `string` | – |
| `size` | `'sm' \| 'md'` | `'md'` |
| `hint` / `error` | `string` | – |
| `inline` | `boolean` | `false` |
| `onchange` | `(value: string) => void` | – |

```svelte
<Select label="Einheit" bind:value={einheit} options={EINHEITEN} />
```

### Slider

| Prop | Typ | Standard |
| --- | --- | --- |
| `label` | `string` | – |
| `value` | `number` (`$bindable`) | – |
| `min` / `max` | `number` | – |
| `step` | `number \| 'any'` | `'any'` |
| `scale` | `'linear' \| 'log'` | `'linear'` |
| `format` | `(v: number) => string` | Rundung auf 3 Stellen |
| `ticks` | `{ at, label }[]` | `[]` |
| `unitSymbol` | `string` | – |
| `hideLabel` | `boolean` | `false` |

```svelte
<Slider label="Frequenz" bind:value={f} min={1e3} max={3e11}
        scale="log" format={formatFrequency} unitSymbol="Hz" />
```

### NumberInput

Zahlenfeld mit Einheitenauswahl, optionalem Regler und Presets.
`value` ist **immer** der Wert in der Basiseinheit.

| Prop | Typ | Standard |
| --- | --- | --- |
| `label` | `string` | – |
| `value` | `number` (`$bindable`) | – |
| `unit` | `string` (`$bindable`) | erste Einheit |
| `units` | `UnitOption[]` (`{ id, symbol, factor }`) | `[]` |
| `min` / `max` | `number` | – |
| `step` | `number \| 'any'` | `'any'` |
| `slider` | `boolean` | `false` |
| `sliderScale` | `'linear' \| 'log'` | `'linear'` |
| `presets` | `{ label, value, hint? }[]` | `[]` |
| `hint` / `error` | `string` | – |
| `onchange` | `(value: number) => void` | – |

```svelte
<NumberInput label="Frequenz" bind:value={frequenzHz} bind:unit={einheit}
             units={FREQUENZ_EINHEITEN} min={1e3} max={3e11}
             slider sliderScale="log"
             presets={[{ label: '2,4 GHz', value: 2.4e9 }]} />
```

Die Rechenlogik (Reglerabbildung, Begrenzung, Umrechnung, Validierung) liegt in
`numberInputLogic.svelte.ts` und ist in `src/tests/ui-numberInput.test.ts` getestet.

### Tabs

Vollständiges WAI-ARIA-Tabs-Muster mit Roving Tabindex, Pfeiltasten sowie
Pos1/Ende. Es gibt nur noch die **Unterstrich**-Darstellung; `variant="pill"`
bleibt als Prop gültig, rendert aber keine Pillen mehr.

| Prop | Typ | Standard |
| --- | --- | --- |
| `tabs` | `{ id, label, icon?, badge?, disabled? }[]` | – |
| `active` | `string` (`$bindable`) | – |
| `variant` | `'underline' \| 'pill'` | `'underline'` |
| `label` | `string` | `'Bereiche'` |
| `panel` | `Snippet<[string]>` | – |

```svelte
<Tabs tabs={REITER} bind:active label="Werkzeuge">
  {#snippet panel(id)}
    {#if id === 'frequenz'}<FrequencyConverter />{/if}
  {/snippet}
</Tabs>
```

### ResultCard

Ablesung ohne Kasten: Beschriftung 12 px, Wert 16 px. `emphasis="hero"` zeigt den
wichtigsten Wert mit 28 px, höchstens einmal je Ablesung. Ein Ton außer `neutral`
setzt links eine 2-px-Kante; was er bedeutet, sagt `hint`.

| Prop | Typ | Standard |
| --- | --- | --- |
| `label` | `string` | – |
| `value` | `string \| number` | – |
| `unit` / `secondary` / `hint` | `string` | – |
| `tone` | `'neutral' \| 'success' \| 'warning' \| 'danger'` | `'neutral'` |
| `emphasis` | `'hero' \| 'normal'` | `'normal'` |
| `copyable` | `boolean` | `true` |

```svelte
<ResultCard label="FSPL" value="92,4" unit="dB" secondary="bei 2,4 GHz / 1 km" />
```

### RelatedTopics

„Verwandte Themen" aus `data/relations.ts`: Überschrift und Linkliste mit Grund je
Zeile. Auf der Seite steht nur der Aufruf, nie eine eigene Linkliste.

| Prop | Typ | Standard |
| --- | --- | --- |
| `href` | `string` | – (Pfad der aktuellen Seite) |
| `title` | `string` | `'Verwandte Themen'` |
| `max` | `number` | `6` |

```svelte
<RelatedTopics href="/rechner/fspl/" />
```

### PageHero

Seitenkopf aus `h1` (28 px), einer Zeile `lead` und `meta` als kleiner Textzeile
(„Quelle: … · Gültig: …"). **Icon-Kachel, Kicker, Etikett und Aktionen erscheinen
nicht** — die Props bleiben aus Kompatibilität gültig und wirkungslos.

| Prop | Typ | Standard | Wirkung |
| --- | --- | --- | --- |
| `title` | `string` | – | `h1` |
| `lead` | `string` | – | eine Zeile Normaltext, `--color-ink-muted` |
| `meta` | `{ label, value }[]` | `[]` | eine kleine Textzeile, mit `·` verbunden |
| `kicker` / `badge` / `badgeTone` / `icon` / `children` | – | – | ohne Wirkung |

```svelte
<PageHero
  title="Freiraumdämpfung"
  lead="Dämpfung einer Funkstrecke im freien Raum."
  meta={[{ label: 'Quelle', value: 'ITU-R P.525' }]}
/>
```

### TableOfContents

Inhalt eines Kapitels als nummerierte Linkliste am Kapitelanfang. Er läuft nicht mit;
beim Lesen übernimmt „Auf dieser Seite" im Kopf.

| Prop | Typ | Standard |
| --- | --- | --- |
| `items` | `{ id, label, level: 2 \| 3 }[]` | – |
| `title` | `string` | `'Inhalt'` |

### LearningGoals

Kompakte Aufzählung unter der Überschrift „Lernziele" — kein Kasten, keine
Fläche, keine Häkchen-Icons.

| Prop | Typ | Standard |
| --- | --- | --- |
| `goals` | `string[]` | – |
| `title` | `string` | `'Lernziele'` |
| `level` | `2 \| 3` | `2` |

### FormulaBlock

Ohne zusätzliche Abhängigkeit: entweder fertiges **MathML** oder
**Unicode-Klartext**.

| Prop | Typ | Bedeutung |
| --- | --- | --- |
| `math` | `string` | MathML-Markup (nur aus Projektcode, wird per `{@html}` eingefügt) |
| `formula` | `string` | Klartextformel als Alternative |
| `alt` | `string` | gesprochene Fassung (bei `math` verpflichtend) |
| `label` | `string` | Bildunterschrift |
| `number` | `string` | Formelnummer, z. B. `(1)` |
| `variables` | `{ symbol, meaning, unit? }[]` | Legende der Formelzeichen |

```svelte
<FormulaBlock
  formula="λ = c / f"
  alt="Lambda gleich c geteilt durch f"
  label="Wellenlänge"
  variables={[
    { symbol: 'λ', meaning: 'Wellenlänge', unit: 'm' },
    { symbol: 'c', meaning: 'Lichtgeschwindigkeit', unit: 'm/s' },
    { symbol: 'f', meaning: 'Frequenz', unit: 'Hz' }
  ]} />
```

Legende und Fußnoten setzen Formelzeichen tiefgestellt. In Kapiteln stehen die
Formelzeichen nicht im Block, sondern in der Randspalte.

### MathText

Text mit tiefgestellten Formelzeichen: aus `P_r` wird P mit tiefgestelltem r. Regeln
stehen unter [Formelzeichen](#formelzeichen).

```svelte
<MathText text="P_r hängt von G_t ab" />
```

### ChartFrame und WidgetFrame

`ChartFrame` (`components/charts/`) rahmt Diagramme, `WidgetFrame`
(`components/knowledge/`) Widgets. Beide haben keine äußere Karte und denselben Aufbau
von oben nach unten:

1. Titel, rechts Aktionen oder „Link zum Widget kopieren"
2. Ablesung aus `ResultCard`, der wichtigste Wert zuerst
3. Bühne mit 1-px-Rahmen
4. Regler: ab 1184 px Rahmenbreite neben der Bühne, sonst darunter
5. Erklärkasten (`Callout`), nur im `WidgetFrame`
6. Fußnote mit Quelle und Annahmen
7. Wertetabelle zum Aufklappen

| Aufgabe | `ChartFrame` | `WidgetFrame` |
| --- | --- | --- |
| Pflicht | `description` | `title`, `description` |
| Ablesung | `readout` | `results` |
| Regler | `controls` | `controls` |
| Erklärkasten | – | `note` |
| Wertetabelle | `dataTable` | `dataTable` |
| Fußnote | `footnote` | `footnote` |
| Regler immer unten | `stacked` | `stacked` |
| Bühne selbst bedienbar | `interactive` | `interactive` |
| Animation | – | `playable`, `playing`, `reducedMotion`, `ontoggle` |

Animationen starten erst auf Knopfdruck. Vollständige Beispiele stehen in
`src/lib/components/plot/README.md`.

### Bereichsseiten und Startseite (`components/portal/`)

Dichte Listen mit 1-px-Trennlinien, **keine Kacheln**. Alle Einträge stammen aus
`data/navigation.ts`; auf der Seite steht keine zweite Linkliste.

| Komponente | Zweck |
| --- | --- |
| `HubPage` | Bereichsseite: Titel, Beschreibung, Einträge; `children` für Zusätze |
| `HubList` | die Einträge, nach `group` unter Zwischenüberschriften |
| `QuickReference` | Schnellreferenz auf `/datenbanken/` |
| `PortalSearch` | Suchfeld der Startseite mit Vorschlägen |
| `PortalSpectrum` | Spektrumstreifen mit bekannten Beispielen |
| `PortalAreas` | die Bereiche, jede Seite genau einmal |
| `PortalLearningPaths` | die Lernpfade mit Fortschritt |

```svelte
<HubPage href="/rechner/" />
```

### Panel (`components/funk/`)

Flacher Abschnittsrahmen der Funk-Bausteine: Titel, optionaler Untertitel und
Aktionen in einer Kopfzeile mit Trennlinie — **ohne** Karte und **ohne**
Innenabstand, damit Tabellen die volle Breite nutzen.

| Prop | Typ | Bedeutung |
| --- | --- | --- |
| `title` | `string` | Überschrift (`h2`, per `$props.id()` verknüpft) |
| `subtitle` | `string` | eine Zeile neben dem Titel |
| `actions` | `Snippet` | rechts in der Kopfzeile, etwa eine Trefferzahl |
| `footer` | `Snippet` | Fußnote unter dem Inhalt (`--font-size-xs`) |

```svelte
<Panel title="Amateurfunk-Bandplan" subtitle="AFuV Anlage 1">
  {#snippet actions()}<span>27 Bänder</span>{/snippet}
  <table>…</table>
</Panel>
```

### Lernpfad-Bausteine (`components/learning/`)

| Komponente | Zweck | Hinweise |
| --- | --- | --- |
| `LearningMeter.svelte` | Fortschrittsbalken | `role="progressbar"` mit `aria-valuenow`/`aria-valuetext` |
| `StepDoneCheckbox.svelte` | Kästchen „Erledigt" | in der Schrittliste und in der Kopfzeile `PathRow` |
| `LearningPathCard.svelte` | Datenzeile je Pfad (keine Karte): Titel und Lead links, Stufe/Schritte/Dauer darunter, Balken und Starten/Fortsetzen rechts | Dauer ist eine gekennzeichnete Annahme |
| `LearningPathSteps.svelte` | nummerierte Schritte mit Lernziel und Kästchen | optionale Schritte sind als solche ausgewiesen |

Der Fortschritt liegt in `learningProgress.svelte.ts` (Runes-Klasse,
`localStorage`) und wird erst in einem `$effect` gelesen — sonst wiche das
hydrierte Markup vom prerenderten ab.

### Spektrum (`components/spectrum/`)

`SpectrumOverview` ist eine **geschützte Kernkomponente**. Alle Dateien in `spectrum/`
stehen unter demselben Schutz: Sie werden nur nach Rückfrage geändert. Bausteine und
Aufgaben führt `ARCHITEKTUR.md` auf.

`SpectrumStrip` ist überall derselbe Streifen: auf der Startseite, im Spektrum und im
Frequenzrechner. Wer ihn ändert, prüft alle drei Seiten.

---

## Diagramme

Diagramme entstehen aus den Bausteinen in `src/lib/components/plot/`. Props und Beispiele
stehen in der dortigen `README.md`; hier stehen die Gestaltungsregeln.

### Farben

| Zweck | Quelle in `plot/` |
| --- | --- |
| eingestellter Wert | `MARKER` (Orange), **sonst nirgends** |
| Kategorien | `SERIES[0]` bis `SERIES[2]`, höchstens drei |
| geordnete Reihe, etwa Frequenz oder Temperatur | `orderedColors(n)`, Blaustufen vom kleinsten zum größten Wert |
| Ausbreitungsarten | `--color-ground-wave`, `--color-sky-wave`, `--color-line-of-sight` |
| gewählt, bedienbar | `--color-brand` |
| alles Übrige | `REST` (Grau) |

Eine vierte Kategorie bekommt keine vierte Farbe. Besser: gruppieren, auf mehrere
Diagramme verteilen oder grau zeichnen und beschriften.

### Schrift und Beschriftung

- **Mindestens 12 px,** 11 px nur für graue Nebenangaben. Kein gedrehter Text.
- **Namen stehen am Objekt.** Eine Legende nur, wenn das nicht geht.
- **Keine Überschneidung.** `Series` und `Marks` weichen Texten selbst aus.
- **Zu eng?** Weniger Marken, kleinerer Ausschnitt oder Umbruch. Nie kleinere Schrift.

### Zeichenfläche

- **Echte Pixel, kein `viewBox`.** Sonst schrumpft auf schmalen Schirmen die Schrift mit.
- **Striche:** Gitter und Achse 1 px, Kurve 2 px, Schwelle 1,5 px gestrichelt.
- **Höhe und Ränder** kommen aus `plotFrame()`. Unter 700 px gilt `compact`: Zweitangaben
  entfallen.
- **Erst die Aussage, dann die Form.** Was soll man in drei Sekunden sehen?

### Vor der Abgabe prüfen

- 390 und 1440 px Breite, hell und dunkel, Bild ansehen
- alle Regler ganz links und ganz rechts

---

## Zahlen und Formelzeichen

**Jede angezeigte Zahl steht im deutschen Format.** Dezimaltrenner ist das
Komma, Tausendertrenner der **Punkt** — die Vorgabe von
`Intl.NumberFormat('de-DE')`, ohne eigene Zeichenersetzung:

| Wert | Anzeige |
| --- | --- |
| `220352000` Hz | `220,352 MHz` |
| `0.1249` m | `12,49 cm` |
| `80.0512` dB | `80,05 dB` |
| `1000000` m | `1.000 km` |
| `0.001234` dB/km | `1,23e-3 dB/km` |

Ein **schmales geschütztes Leerzeichen** als Tausendertrenner wird bewusst
nicht verwendet: Der Punkt ist der ICU-Standard für `de-DE`, kopierbar,
suchbar und in jeder Schrift eindeutig.

### Eine Quelle: `formatLocaleNumber`

Alle Formatter in `src/lib/utils/formatting.ts` bauen auf derselben Funktion
auf. `toFixed`, `toLocaleString` und Hand-Ersetzungen wie `.replace('.', ',')`
sind in Anzeigetexten verboten.

```typescript
import { formatLocaleNumber, formatFixed, formatExponential } from '$lib/utils/formatting';

formatLocaleNumber(1234.5, { minFrac: 2 });                  // „1.234,50"
formatLocaleNumber(1234.5, { maxFrac: 2, grouping: false }); // „1234,5"
formatFixed(80.0512, 2);                                     // „80,05"  (Ersatz für toFixed)
formatExponential(0.001234, 2);                              // „1,23e-3"
```

`formatLocaleNumber` liefert für `null`, `NaN` und `±Infinity` einen leeren
String; die Fach-Formatter (`formatFrequency`, `formatDistance`, …) setzen
dort ihren eigenen Platzhalter „—". Ein auf null gerundeter Wert erscheint nie
als „−0". Die Exponentialform lokalisiert nur die Mantisse, nicht den
Exponenten (`1,23e-3`, nicht `1,23e−3`).

### Minuszeichen

Die Anzeige verwendet „−" (U+2212), nicht den Bindestrich. Die Formatter setzen es
selbst, von Hand steht es über `MINUS_SIGN`.

| Ort | Zeichen |
| --- | --- |
| Anzeige, Diagramm, Vorlesetext | „−" (U+2212) |
| Eingabefeld, URL, Zwischenablage | „-" (Bindestrich-Minus) |

`toInputText()` übersetzt eine Anzeige zurück. `parseLocaleNumber` liest beide Zeichen.

### Formelzeichen

In den Daten stehen Indizes mit Unterstrich: `P_r`, `G_t`, `SNR_min`, `ΔT_e`. Auf dem
Schirm sind sie **immer tiefgestellt**, der Unterstrich erscheint nie.

| Ort | Weg |
| --- | --- |
| Text in Komponenten | `<MathText text="…" />` |
| HTML aus Kapiteldaten | `subscriptHtml()` |
| SVG | `<text><Label text="…" /></text>` aus `plot/` |
| Vorlesetexte | `spokenSubscripts()` |

Erkannt wird ein einzelner Buchstabe, auch mit Δ davor, oder `SNR`, dann Unterstrich und
Index. Alle Funktionen stehen in `src/lib/utils/subscript.ts`.

### Eingaben: Komma **und** Punkt

`parseLocaleNumber` in `src/lib/utils/handlers.ts` liest beide Schreibweisen;
`parseNumericInput`, `parseFieldInput` (NumberInput) und `parseFrequencyQuery`
(Suche) verwenden ausschließlich sie.

| Eingabe | Ergebnis | Regel |
| --- | --- | --- |
| `12,49` / `12.49` | `12.49` | einzelner Trenner = Dezimaltrenner |
| `1.000,5` / `1,000.5` | `1000.5` | beide vorhanden → der **hintere** trennt die Nachkommastellen |
| `1.234.567` / `1,234,567` | `1234567` | mehrfach → Tausendertrenner |
| `1.000` | `1` | **mehrdeutig**, bewusst als Dezimalpunkt gelesen |
| `144 800`, `1'000` | `144800`, `1000` | Leerzeichen (auch geschützte) und Apostroph entfallen |
| `2,4e9` | `2.4e9` | Exponentialschreibweise bleibt lesbar |

Zahlenfelder sind deshalb `type="text"` mit `inputmode="decimal"` — ein
`<input type="number">` verwirft laut HTML-Spezifikation jeden Komma-String
und bliebe leer. Verwende `NumberInput`, das beides mitbringt.

### Wo der Punkt bleibt

Maschinenlesbare Werte behalten den Dezimalpunkt, weil sie wieder von
`Number()` gelesen werden:

- **Query-Parameter** aus `utils/urlState.svelte.ts` (`?f=2.4e9`)
- **SVG-Koordinaten** in Pfaddaten (`M12.5,40.0 L…`)
- **Werte für Eingabefelder** aus `formatPrecisionNumber`

### Zahlen in Diagrammen

Achsen nutzen die Kurzformate aus `plot/` (`shortFrequency`, `shortLength`,
`shortPower`, `shortNumber`), Tabellen und Text die Formatter aus `formatting.ts`.
`d3.format` kommt nicht vor.

---

## UTF-8 Richtlinien

### Deutsche Umlaute

Immer echte Umlaute: `ä ö ü Ä Ö Ü ß` — niemals `ae oe ue ss`.
Ausnahme: Verzeichnis- und Dateinamen sowie Anker-IDs (`slugify` transliteriert
bewusst, weil sie in URLs landen).

### Sonderzeichen in Formeln

| Symbol | Unicode | Symbol | Unicode |
| --- | --- | --- | --- |
| λ | `λ` | σ | `σ` |
| π | `π` | Δ | `Δ` |
| × | `×` | · | `·` |
| ± | `±` | ° | `°` |
| ² | `²` | ³ | `³` |
| ₁₀ | `₁₀` | ≈ | `≈` |

ASCII-Ersatzschreibweisen wie `lambda`, `4pi` oder `m2` sind verboten.

---

## Do's and Don'ts

### Do's

1. Tokens verwenden: `color: var(--color-ink)` oder `class="text-ink"`.
2. Komponenten aus `ui/` statt handgebauter Markup-Blöcke.
3. `SectionHeader` statt roher `<h2>`/`<h4>` — das hält die Hierarchie sauber.
4. `safeDivide` / `safeLog` aus `$lib/utils/handlers` statt roher Division.
5. Diagramme mit `plot/` zeichnen und in `ChartFrame` oder `WidgetFrame` setzen.
6. Jede Utility-Funktion mit Unit-Test.

### Don'ts

1. Keine Hex-Farben in Komponenten.
2. Keine Rohpaletten-Utilities (`bg-slate-*`, `text-blue-*`, `dark:*-400`).
3. Kein `outline: none` und kein `focus:outline-none`.
4. Keine Emoji als Icons.
5. Kein `viewBox` in Diagrammen, kein Orange außer für den eingestellten Wert.
6. Keine „ae/oe/ue/ss"-Ersatzschreibweisen in sichtbarem Text.
7. Keine Überschriftensprünge (h2 → h4).

---

## Checkliste für neue Komponenten

- [ ] Nur Tokens für Farben, Radien, Schatten, Breiten
- [ ] Beide Themes geprüft (hell, dunkel, System)
- [ ] Kontrast: Text ≥ 4,5:1, UI-Grenzen und Fokusring ≥ 3:1
- [ ] Kein `outline: none`; Tastaturbedienung vollständig
- [ ] `role`, `aria-*`, `id`/`for` gesetzt
- [ ] Svelte 5: `$props()`, `$bindable()`, Snippets, `$app/state`
- [ ] Größe unter 300 Zeilen
- [ ] Echte Umlaute in Text und Kommentaren
- [ ] Kein horizontales Seiten-Scrollen bei 360 px
- [ ] Tests für neue Utility-Funktionen
- [ ] `npm run check && npx vitest run && npm run build` grün

---

## Referenz-Dateien

- **Tokens und Layout-Klassen:** `src/app.css`
- **Anti-FOUC-Skript:** `src/app.html`
- **Theme-Umschalter:** `src/lib/components/layout/ThemeToggle.svelte`
- **Komponentenbibliothek:** `src/lib/components/ui/`
- **Icon-Katalog:** `src/lib/components/ui/icons.ts`
- **Diagramm-Bausteine:** `src/lib/components/plot/README.md`
- **Diagramm-Rahmen:** `src/lib/components/charts/ChartFrame.svelte`
