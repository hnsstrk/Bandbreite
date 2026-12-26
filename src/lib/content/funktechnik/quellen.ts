/**
 * Textbausteine der Seite „Quellen & Stand“.
 *
 * Führt die Regelwerke, Normen und Datensätze auf, aus denen die Inhalte
 * dieser Anwendung stammen, und benennt die bekannten Unsicherheiten.
 */

import type { ArticleSection } from './types';

export const SECTIONS: ArticleSection[] = [
  {
    id: 'haftung',
    title: 'Was diese Anwendung ist — und was nicht',
    eyebrow: 'Hinweis',
    blocks: [
      {
        kind: 'callout',
        tone: 'warning',
        title: 'Keine amtliche Quelle, kein Betriebsdokument',
        text: 'Bandbreite ist eine Lern- und Nachschlageanwendung. Frequenzangaben, Bandgrenzen, Leistungsgrenzen und Kanaltabellen sind nach bestem Wissen zusammengetragen, ersetzen aber keine amtliche Veröffentlichung. Für Antragstellung, Funkbetrieb, Navigation, Not- und Sicherheitsfunk sowie jede rechtliche Bewertung gelten ausschließlich die unten genannten Primärquellen in ihrer jeweils gültigen Fassung.'
      },
      {
        kind: 'p',
        text: 'Alle Texte sind eigenständig formuliert. Übernommen sind ausschließlich überprüfbare Tatsachenangaben — Frequenzgrenzen, Kanalraster, Jahreszahlen, Formeln und Normbezeichnungen. Rechenergebnisse der Werkzeuge beruhen auf den jeweils genannten Modellen und geben Größenordnungen wieder; die tatsächlichen Werte einer Funkstrecke hängen von Gelände, Bebauung, Wetter und Gerätetechnik ab.'
      },
      {
        kind: 'p',
        text: 'Wo eine Angabe nicht gesichert werden konnte, ist sie im Datensatz als Annahme gekennzeichnet und in dieser Seite unter „Bekannte Unsicherheiten“ aufgeführt.'
      }
    ]
  },
  {
    id: 'regelwerke',
    title: 'Regulatorische Grundlagen',
    blocks: [
      {
        kind: 'table',
        caption: 'Rechtliche und regulatorische Quellen',
        head: ['Quelle', 'Herausgeber', 'Verwendet für'],
        rows: [
          [
            'Vollzugsordnung für den Funkdienst (VO Funk / Radio Regulations)',
            'Internationale Fernmeldeunion (ITU-R)',
            'Definition der Funkdienste (Art. 1), Zuweisungstabelle (Art. 5), Not- und Sicherheitsfunk (Art. 30–34)'
          ],
          [
            'Frequenzverordnung (FreqV) nach § 89 TKG',
            'Bundesregierung',
            'Zuweisung der Frequenzbereiche an Funkdienste in Deutschland'
          ],
          [
            'Frequenzplan nach § 90 TKG',
            'Bundesnetzagentur',
            'Nationale Zuweisungen, Funkanwendungen und Nutzungsbestimmungen'
          ],
          [
            'Allgemeinzuteilungen (PMR446, Freenet, CB-Funk, SRD)',
            'Bundesnetzagentur',
            'Leistungsgrenzen und Kanäle des Jedermannfunks'
          ],
          [
            'ECC-Beschlüsse und European Common Allocation Table',
            'CEPT / ECC',
            'Europaweit harmonisierte Nutzungen'
          ],
          [
            'Amateurfunkgesetz und Amateurfunkverordnung',
            'Bundesrepublik Deutschland',
            'Zeugnisklassen, Bandgrenzen und Leistungsgrenzen im Amateurfunk'
          ],
          [
            'Bandpläne HF und VHF/UHF/Mikrowellen',
            'IARU Region 1',
            'Betriebsartensegmente innerhalb der Amateurfunkbänder'
          ],
          [
            'Genfer Wellenpläne GE75, GE84 und GE06',
            'ITU',
            'Raster und Bereiche für AM-Rundfunk, UKW sowie DAB und DVB-T2'
          ],
          [
            'SOLAS Kapitel IV, Fassung IMO MSC.496(105)',
            'Internationale Seeschifffahrts-Organisation (IMO)',
            'Seenot- und Sicherheitsfunk, Seegebiete A1 bis A4'
          ],
          [
            'Annex 10 zum Abkommen über die internationale Zivilluftfahrt',
            'ICAO',
            'Flugfunk, Notfrequenzen, Navigationsverfahren'
          ]
        ]
      }
    ]
  },
  {
    id: 'normen',
    title: 'Technische Normen und Fachliteratur',
    blocks: [
      {
        kind: 'table',
        caption: 'Technische Quellen der Berechnungen und Datensätze',
        head: ['Quelle', 'Gegenstand', 'Verwendet für'],
        rows: [
          [
            'ISO 21348 und CIE e-ILV (17-21-002 bis -004)',
            'Grenzen der Strahlungsarten',
            'Gamma ab 1 pm, Röntgen, Infrarot und sichtbares Licht von 380 bis 780 nm'
          ],
          [
            'ITU-R P.533-14 und P.373-9',
            'Kurzwellenausbreitung',
            'Niedrigste nutzbare Frequenz (LUF)'
          ],
          [
            'AFRL: Handbook of Geophysics and the Space Environment (1985), Kap. 9',
            'Elektronendichte der Ionosphäre',
            'Höhenprofil und Schichten bei Tag und Nacht'
          ],
          [
            'ITU-R P.534-6 und P.834-9',
            'Sporadic-E und Brechung',
            'Sporadic-E als Ausnahme, Superrefraktion ohne Ducting im Horizontrechner'
          ],
          [
            'ITU-R BS.561-2',
            'Bezugsantennen',
            'EIRP, ERP und EMRP; bei Lang- und Mittelwelle gilt EMRP'
          ],
          [
            'ITU-R M.1313, M.1463 bis M.1465, M.1796 und M.1849',
            'Radaranlagen',
            'Impulsleistungen von Luftfahrt-, Schiffs- und Wetterradar'
          ],
          [
            'ITU-R M.1184, M.1787, M.2013 und SM.1009',
            'Satelliten- und Flugnavigation',
            'Sendeleistungen von Satelliten, TACAN und Drehfunkfeuern'
          ],
          [
            '47 CFR 15.247, 80.215 und 87.131',
            'Funkrecht der USA',
            'Leistungsgrenzen bei 915 MHz, im See- und im Flugfunk'
          ],
          [
            'Durchführungsbeschluss (EU) 2025/105, ERC/REC 70-03',
            'Geräte kurzer Reichweite',
            'Leistungsgrenzen, darunter 100 mW EIRP bei 2,4 GHz'
          ],
          [
            'FAA-H-8083-15B, Instrument Flying Handbook',
            'VOR-Anzeige',
            '2° je Punkt, Vollausschlag ab 12° Ablage'
          ],
          ['ITU-R P.525', 'Freiraumausbreitung', 'Freiraumdämpfung und Reichweitenabschätzung'],
          [
            'ITU-R P.676',
            'Gasförmige Dämpfung',
            'Sauerstoff- und Wasserdampflinien der Dämpfungskurven'
          ],
          ['ITU-R P.838', 'Regendämpfung', 'Spezifische Dämpfung durch Niederschlag'],
          ['ITU-R P.840', 'Wolken und Nebel', 'Dämpfung durch Flüssigwasser in der Atmosphäre'],
          ['ITU-R P.372', 'Funkrauschen', 'Einordnung der Rauschbeiträge'],
          ['ITU-R M.493 und M.541', 'Digitaler Selektivruf', 'DSC-Kanäle im Seefunk'],
          [
            'ITU-R M.2150 und M.2160',
            'IMT-2020 und IMT-2030',
            'Kennwerte von 5G und der 6G-Ausblick'
          ],
          [
            '3GPP TS 36.101 und TS 38.101',
            'LTE- und NR-Bandtabellen',
            'Uplink- und Downlink-Bereiche der Mobilfunkbänder'
          ],
          [
            'ETSI TS 145 005 sowie EN 300 401',
            'GSM-Funkübertragung und DAB',
            'Kanalraster und Systemparameter'
          ],
          ['ETSI EN 302 755', 'DVB-T2', 'Kanalbreite und Übertragungsverfahren'],
          ['IEEE Std 521', 'Radarband-Bezeichnungen', 'Buchstabenbänder L bis W'],
          [
            'ICAO Annex 10 Volume IV',
            'Sekundärradar und Kollisionswarnung',
            'Modi A, C und S: Abfrageimpulse, Antwortrahmen, Höhencode und Antwortverzögerung'
          ],
          [
            'ICAO Doc 4444 (PANS-ATM)',
            'Flugverkehrsmanagement',
            'Squawk-Codes mit fester Bedeutung (7500, 7600, 7700)'
          ],
          [
            'EUROCONTROL: Principles of Mode S Operation and Interrogator Codes',
            'Mode-S-Betrieb',
            'Selektive Abfrage, Interrogator-Kennungen'
          ],
          [
            'RTCA DO-260B und EUROCAE ED-102A',
            'ADS-B',
            'Aussendungen auf 1090 MHz (Extended Squitter)'
          ],
          ['ETSI EN 301 091-1 V2.1.1', 'Kfz-Radar', 'Frequenzbereich 76 bis 77 GHz'],
          [
            'ETSI EN 302 264 V2.1.1',
            'Kfz-Radar kurzer Reichweite',
            'Frequenzbereich 77 bis 81 GHz der FMCW-Darstellung'
          ],
          [
            '3GPP TS 36.211',
            'Symbolabbildung und Trägerabstand in LTE',
            'Bitmuster von QPSK, 16-QAM und 64-QAM, Unterträger mit 15 kHz'
          ],
          [
            'MIT Lincoln Laboratory: Introduction to Radar Systems',
            'Radarquerschnitte',
            'Vergleichswerte vom Insekt bis zum Schiff; Stealth-Jet, Drohne und kleines Schiff sind Annahmen'
          ],
          [
            'N. K. Nikolova: Antenna Engineering (McMaster University)',
            'Feldzonen, Dipole, Gruppenantennen',
            'Drei Bedingungen für das Fernfeld, Gültigkeit der Formel für kurze Dipole, Gitterkeulen'
          ],
          [
            'H. A. Haus, J. R. Melcher: Electromagnetic Fields and Energy (MIT)',
            'Strom- und Ladungsverteilung am Dipol',
            'Verlauf von Strom und Spannung auf dem Draht'
          ],
          [
            'NIST Digital Library of Mathematical Functions, Kap. 10',
            'Besselfunktionen',
            'Seitenlinien der Frequenzmodulation'
          ],
          [
            'Merrill I. Skolnik: Introduction to Radar Systems',
            'Radartechnik',
            'Radargleichung und Kenngrößen'
          ],
          [
            'CODATA 2018 und SI-Definitionen',
            'Naturkonstanten',
            'Lichtgeschwindigkeit, Boltzmann-Konstante, Planck-Konstante, Feldwellenwiderstand Z₀'
          ],
          [
            'ICNIRP-Leitlinien und 26. BImSchV',
            'Personenschutz in elektromagnetischen Feldern',
            'Nur zur Einordnung genannt — diese Anwendung hinterlegt keine Grenzwerte'
          ]
        ]
      },
      {
        kind: 'p',
        text: 'Die Lichtgeschwindigkeit ist seit der Neudefinition des Meters von 1983 keine Messgröße mehr, sondern exakt auf 299.792.458 m/s festgelegt. Alle Umrechnungen zwischen Frequenz und Wellenlänge in dieser Anwendung nutzen diesen Wert.'
      },
      {
        kind: 'p',
        text: 'Grenzwerte des Personenschutzes (26. BImSchV, ICNIRP-Leitlinien) werden im Kapitel „Leistung und Pegel“ nur genannt und eingeordnet. Grenzwerttabellen sind bewusst nicht hinterlegt: Die Werte sind frequenzabhängig und werden fortgeschrieben; verbindlich ist allein die jeweils gültige Fassung.'
      }
    ]
  },
  {
    id: 'datensaetze',
    title: 'Datensätze der Anwendung',
    blocks: [
      {
        kind: 'table',
        caption: 'Wichtigste Datensätze mit ihrer Herkunft',
        head: ['Datensatz', 'Inhalt', 'Hauptquelle'],
        rows: [
          [
            'Funkdienste',
            '18 Funkdienste mit Zuweisungen in Region 1',
            'VO Funk Art. 1 und 5, BNetzA-Frequenzplan'
          ],
          [
            'Amateurfunkbänder',
            '27 Bänder mit Betriebsartensegmenten',
            'AFuV Anlage 1, IARU-R1-Bandpläne'
          ],
          [
            'Mobilfunk',
            '6 Generationen und 13 Bänder',
            '3GPP TS 36.101 / 38.101, BNetzA-Vergabeverfahren'
          ],
          [
            'Rundfunk',
            'Bereiche, Kurzwellenbänder, DAB-Blöcke, DVB-T2-Kanäle',
            'GE75, GE84, GE06, ETSI'
          ],
          [
            'Not- und Sicherheitsfrequenzen',
            'See, Luft, Land, Satellit, Amateur, Jedermann',
            'VO Funk Art. 30–34, GMDSS, ICAO Annex 10, Cospas-Sarsat'
          ],
          [
            'Frequenzzuweisungen (Anwendungen)',
            'Über 100 Funkanwendungen im Spektrum',
            'ITU, ETSI, BNetzA'
          ],
          [
            'Frequenzbänder',
            'ITU-, IEEE- und NATO-Bandschemata',
            'VO Funk, IEEE Std 521; NATO-Buchstaben ohne Primärquelle'
          ],
          [
            'Sender',
            'Zeitzeichen-, Rundfunk-, Navigations- und Forschungssender',
            'Betreiberangaben und Fachveröffentlichungen'
          ],
          [
            'Fernmeldegeschichte',
            'Meilensteine von der Telegrafie bis 5G',
            'Fachliteratur und Betreiberangaben'
          ]
        ]
      }
    ]
  },
  {
    id: 'unsicherheiten',
    title: 'Bekannte Unsicherheiten',
    description:
      'Diese Angaben sind vor einer praktischen Verwendung gegen die Primärquelle zu prüfen.',
    blocks: [
      {
        kind: 'ul',
        items: [
          'Zuordnung der Amateurfunkbänder zu den Zeugnisklassen A, E und N: gegen AFuV Anlage 1 (BGBl. 2024 I Nr. 175) verifiziert. Unsicher bleiben nur der Status des 4-m-Bands und der Zugang der Klasse E zum 6-m-Band, deren Duldungen am 31.12.2025 ausgelaufen sind.',
          'Sonderregelungen im 160-m-Band mit Zeit- und Leistungsfenstern sind bewusst nicht modelliert.',
          'Das 4-m-Band beruhte auf befristeten Duldungen (zuletzt 70,150 bis 70,210 MHz, ausgelaufen am 31.12.2025); eine Folgeregelung ist zu prüfen.',
          'DAB-Blöcke 13A bis 13F und die Zwischenblöcke 10N, 11N und 12N sind nach EBU-Band-III-Raster aufgenommen, in Deutschland aber nicht in Nutzung und im Kanalumrechner entsprechend gekennzeichnet.',
          'Anwendungen mit dem Vermerk „Wert wird geprüft“: Für diese Leistung lag keine Primärquelle vor. Der Grund steht im Datensatz.',
          'Sendeleistungen einzelner Großsender sind Größenordnungen aus Sekundärquellen, keine Betreiberangaben.',
          'Spektrale Effizienzen, Antennengewinne und typische Datenraten sind konservative Praxiswerte, keine Normwerte.',
          'Koordinaten von Senderstandorten sind gerundete Näherungen und keine Vermessungsdaten.'
        ]
      },
      {
        kind: 'callout',
        tone: 'info',
        title: 'Stand der Daten',
        text: 'Frequenzregulierung ändert sich fortlaufend — nach jeder Weltfunkkonferenz, nach EU-Entscheidungen und nach nationalen Vergabeverfahren. Wer eine Angabe verwendet, sollte sie gegen die aktuelle Fassung der genannten Primärquelle prüfen.'
      }
    ]
  }
];
