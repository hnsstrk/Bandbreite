/** Texte zu einer Funkanwendung für Diagramm, Liste und Einzelheiten. */
import {
  shortFrequency,
  shortFrequencyRange,
  shortLength,
  shortNumber,
  shortPower
} from '$lib/components/plot/format';
import { frequencyToWavelength } from '$lib/utils/calculations';
import { wattToDbm } from '$lib/utils/conversions';
import {
  REGION_LABELS,
  bandNames,
  centerHz,
  missingPowerText,
  type Entry,
  type PowerReading
} from './applicationModel';

export const REVIEW_TEXT = 'Wert wird geprüft';

/** Genug Ziffern, damit enge Bereiche wie 446,0 bis 446,2 MHz lesbar bleiben */
const FACT_DIGITS = 6;

/** „82 W EIRP (49,1 dBm)" */
export const readingText = ({ watt, label }: PowerReading): string =>
  `${shortPower(watt)} ${label} (${shortNumber(wattToDbm(watt))} dBm)`;

/** Wert, hinterlegter Wert vor der Umrechnung und Zusammenhang */
export function powerSentence(reading: PowerReading): string {
  return [
    readingText(reading),
    reading.original && `Hinterlegt: ${reading.original}, umgerechnet mit +2,15 dB`,
    reading.context
  ]
    .filter(Boolean)
    .join('. ');
}

/** Leistung im Hinweis am Zeiger; ohne typischen Wert der Höchstwert */
export function powerLines(entry: Entry): string[] {
  const { plotted, typical, max } = entry;
  if (plotted && typical) {
    return [`Typisch ${readingText(typical)}`, typical.context].filter(Boolean);
  }
  return [
    `Typische Leistung: ${missingPowerText(entry)}`,
    ...(max ? [`Höchstens ${readingText(max)}`] : [])
  ];
}

function typicalFact(entry: Entry): string {
  if (!entry.typical) return missingPowerText(entry);
  const text = powerSentence(entry.typical);
  return entry.plotted ? text : `${missingPowerText(entry)}. ${text}`;
}

/** Alle Angaben als Paare aus Bezeichnung und Text; leere entfallen. */
export function factsOf(entry: Entry): [term: string, text: string][] {
  const { app, from, to } = entry;
  const { itu, ieee } = bandNames(entry);
  const lengths = [to, from].map((hz) => shortLength(frequencyToWavelength(hz)));
  const bands = [ieee.length && `IEEE ${ieee.join(', ')}`, itu.length && `ITU ${itu.join(', ')}`];
  const facts: [string, string | undefined][] = [
    [
      'Frequenz',
      `${shortFrequencyRange(from, to, FACT_DIGITS)}, Mitte ${shortFrequency(centerHz(entry), FACT_DIGITS)}`
    ],
    ['Bandbreite', shortFrequency(to - from, FACT_DIGITS)],
    ['Wellenlänge', [...new Set(lengths)].join(' bis ')],
    ['Bänder', bands.filter(Boolean).join(' · ')],
    ['Typische Leistung', typicalFact(entry)],
    ['Höchstens', entry.max && powerSentence(entry.max)],
    ['Zur Leistung', app.power?.notes],
    ['Beschreibung', app.descriptionDE],
    ['Bemerkung', app.notes],
    ['Norm', app.standard],
    ['Kategorie', entry.categoryName],
    ['Region', app.region && REGION_LABELS[app.region]],
    ['Quelle', app.quelle]
  ];
  return facts.filter((fact): fact is [string, string] => Boolean(fact[1]));
}
