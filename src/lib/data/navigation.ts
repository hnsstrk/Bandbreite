/**
 * Zentrale Navigations-Registry — Single Source of Truth.
 *
 * Alle Konsumenten (beide Kopfzeilen, Tafel „Alle Seiten“, Brotkrümel im
 * JSON-LD, Übersichten, Startseite, Sitemap, Befehlspalette, Verwandte Themen)
 * leiten ihre Daten aus `NAV_TREE` ab. Es gibt keine zweite, händisch gepflegte
 * Label- oder Kachelliste.
 *
 * Konventionen:
 * - Jeder `href` endet mit einem Schrägstrich (`trailingSlash: 'always'`).
 * - `status: 'geplant'` markiert Seiten, die noch nicht existieren. Sie werden
 *   in der Navigation ausgegraut dargestellt und **nicht** verlinkt.
 * - `icon` ist ein Name, kein Markup — die Icon-Komponente des Design-Systems
 *   löst ihn auf.
 * - Der **Baum** bestimmt, wohin eine Seite gehört, nicht ihre Adresse: Glossar,
 *   Formelsammlung und Notfrequenzen liegen unter „/wissen/“, gehören aber zu
 *   Nachschlagen; der Frequenzrechner unter „/konverter/“ gehört zu Rechnen.
 * - `label` ist zugleich Menüname, Brotkrümel und `h1` der Seite.
 */

import { humanizeSegment } from '$lib/utils/slug';

/** Kanonische Basis-URL für canonical/og:url. */
export const SITE_URL = 'https://bandbreite.online-resources.de';

/** Standard-Titel und -Beschreibung, wenn eine Route nichts liefert. */
export const SITE_NAME = 'Bandbreite';
export const SITE_DESCRIPTION =
  'Interaktive Visualisierung des elektromagnetischen Spektrums, Rechner für die Hochfrequenztechnik und ein Nachschlagewerk zur Funktechnik.';

export type NavStatus = 'live' | 'geplant';

export interface NavNode {
  /** Punktnotierte ID, z. B. 'wissen.funktechnik.mobilfunk'. */
  id: string;
  /** Anzeigename in Navigation, Breadcrumb und Kachel. */
  label: string;
  /** Kurzform für die zweite Kopfzeile, wo der volle Name zu lang ist. */
  short?: string;
  /** Zwischenüberschrift unter den Geschwistern (Rechner). */
  group?: string;
  /** Route mit Trailing Slash. */
  href: string;
  /** Halbsatz für Startseite und Übersichten; ohne ihn gilt `description`. */
  hint?: string;
  /** Ein Satz für Seitenkopf-Metadaten, Sitemap und Suchergebnisse. */
  description?: string;
  /** Name eines Icons (kein Markup). */
  icon?: string;
  /** Zusätzliche Suchbegriffe. */
  keywords?: string[];
  /** Ob die Seite existiert. */
  status: NavStatus;
  /**
   * Aus Menü, Hub-Kacheln, Kapitelnavigation und Suchindex ausblenden.
   *
   * Für Seiten, die es gibt und die verlinkt werden dürfen, aber keinen Platz
   * in der Navigation haben — etwa die Ergebnisseite `/suche/`. Die Sitemap
   * führt sie weiterhin auf, damit die Übersicht vollständig bleibt.
   */
  hidden?: boolean;
  children?: NavNode[];
}

export const NAV_TREE: NavNode[] = [
  {
    // Portalseite unter „/“ — der einzige Knoten ohne Pfadsegment; seine ID
    // lautet deshalb 'start' statt eines aus dem Pfad abgeleiteten Namens.
    id: 'start',
    label: 'Start',
    href: '/',
    icon: 'spectrum',
    status: 'live',
    description:
      'Einstieg in Spektrum, Nachschlagewerk, Rechner und Lehrtexte zur Funktechnik — mit Suche und dem ganzen Spektrum auf einen Blick.',
    keywords: ['Start', 'Startseite', 'Portal', 'Übersicht', 'Bandbreite', 'Einstieg']
  },
  {
    id: 'spektrum',
    label: 'Spektrum',
    href: '/spektrum/',
    icon: 'spectrum',
    status: 'live',
    description:
      'Das elektromagnetische Spektrum interaktiv: Bänder, Frequenz- und Leistungsumrechnung, Reichweite und Bandzuordnung.',
    keywords: [
      'EM-Spektrum',
      'Frequenz',
      'Wellenlänge',
      'Bänder',
      'ITU',
      'IEEE',
      'NATO',
      'Dashboard',
      'Dämpfung',
      'Bandzuordnung'
    ]
  },
  {
    id: 'datenbanken',
    label: 'Nachschlagen',
    href: '/datenbanken/',
    icon: 'database',
    status: 'live',
    description:
      'Zahlen, Bänder, Dienste, Sender, Formeln und Begriffe der Funktechnik zum schnellen Nachschlagen.',
    keywords: [
      'Datenbank',
      'Referenz',
      'Tabelle',
      'Nachschlagen',
      'Datenbanken',
      'Nachschlagewerk'
    ],
    children: [
      {
        id: 'datenbanken.frequenzbaender',
        label: 'Frequenzbänder',
        href: '/datenbanken/frequenzbaender/',
        icon: 'table',
        status: 'live',
        hint: 'Bänder nach ITU, IEEE und NATO, dazu Amateurfunk und Rundfunk',
        description:
          'Alle Bänder nach ITU, IEEE, NATO sowie Amateurfunk- und Rundfunkbänder mit Eigenschaften und Anwendungen.',
        keywords: [
          'ITU-Bänder',
          'IEEE-Bänder',
          'NATO-Bänder',
          'Amateurfunkbänder',
          'Rundfunkbänder',
          'ELF',
          'VHF',
          'UHF',
          'SHF',
          'X-Band',
          'Ku-Band'
        ]
      },
      {
        id: 'datenbanken.funkdienste',
        label: 'Funkanwendungen',
        href: '/datenbanken/funkdienste/',
        icon: 'list',
        status: 'live',
        hint: 'Wer funkt wo und mit welcher Leistung',
        description:
          'Wer funkt wo und mit welcher Leistung: Funkanwendungen nach Frequenz, Kategorie, Region und typischer Sendeleistung.',
        keywords: [
          'Funkdienst',
          'Zuweisung',
          'Kategorie',
          'ISM',
          'PMR',
          'Seefunk',
          'Flugfunk',
          'Funkdienste',
          'Funkanwendungen',
          'Anwendungen im Spektrum',
          'Sendeleistungen',
          'Sendeleistung',
          'EIRP',
          'Rundfunk',
          'Mobilfunk',
          'Radar',
          'Satellit',
          'WLAN'
        ]
      },
      {
        id: 'datenbanken.sender',
        label: 'Senderdatenbank',
        href: '/datenbanken/sender/',
        icon: 'radio-tower',
        status: 'live',
        hint: 'Zeitzeichen-, Rundfunk- und Navigationssender mit Standort',
        description:
          'Bekannte Zeitzeichen-, Rundfunk- und Navigationssender mit Frequenz, Leistung und Standort.',
        keywords: ['Sender', 'DCF77', 'Zeitzeichen', 'Langwelle', 'Standort', 'Leistung']
      },
      {
        // Adresse unter „/wissen/“, Platz im Baum unter Nachschlagen: Brotkrümel und
        // Aktiv-Markierung lesen den Baum, nicht die Adresse.
        id: 'wissen.funktechnik.notfrequenzen',
        label: 'Notfrequenzen',
        href: '/wissen/funktechnik/notfrequenzen/',
        icon: 'warning',
        status: 'live',
        hint: 'Not- und Anruffrequenzen von See-, Flug- und Landfunk',
        description:
          'Not-, Anruf- und Sicherheitsfrequenzen von See-, Flug- und Landfunk als filterbare Nachschlagehilfe.',
        keywords: [
          'Notruf',
          'GMDSS',
          'Kanal 16',
          'DSC',
          '121,5 MHz',
          '406 MHz',
          'Cospas-Sarsat',
          'BOS',
          'PMR446',
          'CB-Funk',
          'EPIRB',
          'NAVTEX',
          'Sicherheitsfrequenzen',
          'Anruffrequenzen'
        ]
      },
      {
        id: 'wissen.mathematik',
        label: 'Formelsammlung',
        href: '/wissen/mathematik/',
        icon: 'sigma',
        status: 'live',
        hint: 'Formeln der Hochfrequenztechnik mit Rechenbeispielen',
        description:
          'Die wichtigsten Formeln der Hochfrequenztechnik mit Herleitung und Rechenbeispielen.',
        keywords: [
          'Formeln',
          'Dezibel',
          'FSPL',
          'Radargleichung',
          'Shannon',
          'Radiohorizont',
          'Logarithmus',
          'Formelsammlung',
          'HF-Mathematik',
          'Mathematik'
        ]
      },
      {
        id: 'wissen.glossar',
        label: 'Glossar',
        href: '/wissen/glossar/',
        icon: 'book',
        status: 'live',
        hint: 'Kurze Definitionen von dB bis Wellenlänge',
        description:
          'Nachschlagewerk der Funktechnik: Kurzdefinitionen von dB bis Wellenlänge, durchsuchbar und nach Themen filterbar.',
        keywords: [
          'Glossar',
          'Begriffe',
          'Lexikon',
          'Definition',
          'Abkürzungen',
          'dB',
          'EIRP',
          'SNR',
          'Nachschlagen'
        ]
      },
      {
        id: 'datenbanken.historie',
        label: 'Fernmeldegeschichte',
        href: '/datenbanken/historie/',
        icon: 'clock',
        status: 'live',
        hint: 'Von den ersten Experimenten bis heute',
        description:
          'Zeitleiste der Funk- und Fernmeldetechnik von den ersten Experimenten bis zur Gegenwart.',
        keywords: [
          'Geschichte',
          'Zeitleiste',
          'Marconi',
          'Hertz',
          'Meilensteine',
          'Geschichte der Funktechnik'
        ]
      }
    ]
  },
  {
    id: 'rechner',
    label: 'Rechnen',
    href: '/rechner/',
    icon: 'calculator',
    status: 'live',
    description:
      'Werkzeuge für die Funkplanung: Eingabe, Formel, Ergebnis — von der Freiraumdämpfung bis zur Fresnel-Zone.',
    keywords: ['Rechner', 'Formel', 'Berechnung', 'Werkzeuge', 'Konverter', 'Umrechnung'],
    children: [
      {
        id: 'konverter.frequenz',
        label: 'Frequenz und Wellenlänge',
        short: 'Wellenlänge',
        group: 'Umrechnen',
        href: '/konverter/frequenz/',
        icon: 'wave',
        status: 'live',
        hint: 'λ aus f und umgekehrt',
        description:
          'Umrechnung zwischen Frequenz und Wellenlänge über das gesamte elektromagnetische Spektrum.',
        keywords: [
          'Frequenz',
          'Wellenlänge',
          'Lambda',
          'Hz',
          'MHz',
          'GHz',
          'Meter',
          'Konverter',
          'Umrechnung',
          'Einheiten'
        ]
      },
      {
        id: 'rechner.dezibel',
        label: 'Dezibel und Pegel',
        short: 'Dezibel',
        group: 'Umrechnen',
        href: '/rechner/dezibel/',
        icon: 'sliders',
        status: 'live',
        hint: 'Watt, dBm, Volt, dBµV',
        description:
          'Leistung, dBm, dBW, Spannung und dBµV ineinander umrechnen, dazu Merkregeln und eine Kettenrechnung.',
        keywords: [
          'Dezibel',
          'dB',
          'dBm',
          'dBW',
          'dBµV',
          'Pegel',
          'Leistung',
          'Spannung',
          'Kettenrechnung',
          'Merkregel'
        ]
      },
      {
        id: 'rechner.fspl',
        label: 'Freiraumdämpfung',
        group: 'Funkstrecke',
        href: '/rechner/fspl/',
        icon: 'trending-down',
        status: 'live',
        hint: 'Verlust im freien Raum',
        description:
          'Signalverlust im freien Raum zwischen Sender und Empfänger, mit Mehrfrequenz-Vergleich.',
        keywords: ['FSPL', 'Freiraumdämpfung', 'Pfadverlust', 'Path Loss', 'Reichweite']
      },
      {
        id: 'rechner.link-budget',
        label: 'Link-Budget',
        group: 'Funkstrecke',
        href: '/rechner/link-budget/',
        icon: 'bar-chart',
        status: 'live',
        hint: 'Empfangsleistung und Reserve',
        description:
          'Vollständige Signalpfad-Analyse mit Sendeleistung, Antennengewinnen, Verlusten und Schwundreserve.',
        keywords: [
          'Link Budget',
          'EIRP',
          'Empfangspegel',
          'Schwundreserve',
          'Systemgewinn',
          'Streckenbilanz',
          'Leistungsbilanz'
        ]
      },
      {
        id: 'rechner.fresnel',
        label: 'Fresnel-Zone',
        group: 'Funkstrecke',
        href: '/rechner/fresnel/',
        icon: 'ellipse',
        status: 'live',
        hint: 'Nötiger Freiraum der Sichtlinie',
        description:
          'Radius der Fresnel-Zonen und die nötige Hindernisfreiheit einer Sichtverbindung.',
        keywords: ['Fresnel', 'Sichtverbindung', 'Line of Sight', 'Hindernisfreiheit', 'Clearance']
      },
      {
        id: 'rechner.radiohorizont',
        label: 'Radiohorizont',
        group: 'Funkstrecke',
        href: '/rechner/radiohorizont/',
        icon: 'globe',
        status: 'live',
        hint: 'Sichtweite aus Antennenhöhen',
        description:
          'Sichtweite über die gekrümmte Erde aus den Antennenhöhen, mit einstellbarem k-Faktor der Refraktion.',
        keywords: [
          'Radiohorizont',
          'Sichtweite',
          'Erdkrümmung',
          'k-Faktor',
          '4/3-Erde',
          'Refraktion',
          'Line of Sight',
          'Antennenhöhe'
        ]
      },
      {
        id: 'rechner.antennengewinn',
        label: 'Antennengewinn',
        group: 'Antenne und Radar',
        href: '/rechner/antennengewinn/',
        icon: 'antenna',
        status: 'live',
        hint: 'Gewinn einer Parabolantenne',
        description:
          'Gewinn, Halbwertsbreite, Wirkfläche und Fernfeldabstand einer Parabolantenne — samt Umkehrung zum nötigen Durchmesser.',
        keywords: [
          'Antennengewinn',
          'Parabolantenne',
          'dBi',
          'dBd',
          'Öffnungswinkel',
          'Wirkfläche',
          'Fernfeld',
          'Spiegel'
        ]
      },
      {
        id: 'rechner.radar',
        label: 'Radar-Reichweite',
        group: 'Antenne und Radar',
        href: '/rechner/radar/',
        icon: 'target',
        status: 'live',
        hint: 'Reichweite aus der Radargleichung',
        description:
          'Radargleichung: Sendeleistung, Antennengewinn, Rückstreuquerschnitt und Empfindlichkeit ergeben die Reichweite.',
        keywords: ['Radargleichung', 'RCS', 'Rückstreuquerschnitt', 'Radar', 'Reichweite']
      },
      {
        id: 'rechner.kanalkapazitaet',
        label: 'Kanalkapazität',
        group: 'Signal und Material',
        href: '/rechner/kanalkapazitaet/',
        icon: 'signal',
        status: 'live',
        hint: 'Höchste Datenrate nach Shannon',
        description:
          'Shannon-Hartley: maximale Datenrate aus Bandbreite und Signal-Rausch-Verhältnis.',
        keywords: ['Shannon', 'Hartley', 'SNR', 'Bandbreite', 'Datenrate', 'Kanalkapazität']
      },
      {
        id: 'rechner.skin-tiefe',
        label: 'Skin-Tiefe',
        group: 'Signal und Material',
        href: '/rechner/skin-tiefe/',
        icon: 'layers',
        status: 'live',
        hint: 'Eindringtiefe in Leiter',
        description:
          'Eindringtiefe elektromagnetischer Wellen in leitfähige Materialien in Abhängigkeit von Frequenz und Material.',
        keywords: ['Skin-Effekt', 'Eindringtiefe', 'Leitfähigkeit', 'Permeabilität', 'Abschirmung']
      }
    ]
  },
  {
    id: 'wissen',
    label: 'Verstehen',
    href: '/wissen/',
    icon: 'book',
    status: 'live',
    description:
      'Lehrtexte zur Funk- und Hochfrequenztechnik — von der Wellenausbreitung über Modulation bis zur Radartechnik.',
    keywords: ['Wissen', 'Grundlagen', 'Lehrtext', 'Nachschlagewerk', 'Kapitel'],
    children: [
      {
        id: 'wissen.lernpfade',
        label: 'Lernpfade',
        href: '/wissen/lernpfade/',
        icon: 'play',
        status: 'live',
        description:
          'Geführte Reihenfolgen durch die Kapitel: vier Pfade mit einem Lernziel je Schritt und einer Fortschrittsanzeige.',
        keywords: [
          'Lernpfad',
          'Kurs',
          'Reihenfolge',
          'Einstieg',
          'Lernziel',
          'Fortschritt',
          'geführt'
        ]
      },
      {
        id: 'wissen.grundlagen',
        label: 'Grundlagen',
        href: '/wissen/grundlagen/',
        icon: 'wave',
        status: 'live',
        hint: 'Elektromagnetische Welle, Dezibel, Leistung und Feldstärke',
        description:
          'Einstieg in die Hochfrequenztechnik: elektromagnetische Welle, Dezibel und Pegel, Leistung und Feldstärke.',
        keywords: [
          'Grundlagen',
          'Einstieg',
          'EM-Welle',
          'Dezibel',
          'Pegel',
          'Feldstärke',
          'Polarisation'
        ],
        children: [
          {
            id: 'wissen.grundlagen.em-wellen',
            label: 'Elektromagnetische Wellen',
            href: '/wissen/grundlagen/em-wellen/',
            icon: 'wave',
            status: 'live',
            description:
              'E-Feld und H-Feld, λ = c/f, Nah- und Fernfeld, Polarisation, Feldwellenwiderstand und Photonenenergie.',
            keywords: [
              'EM-Welle',
              'E-Feld',
              'H-Feld',
              'Polarisation',
              'zirkular',
              'RHCP',
              'LHCP',
              'Fernfeld',
              'Nahfeld',
              'Feldwellenwiderstand',
              'Photonenenergie',
              'ionisierend'
            ]
          },
          {
            id: 'wissen.grundlagen.dezibel',
            label: 'Dezibel und Pegel',
            href: '/wissen/grundlagen/dezibel/',
            icon: 'calculator',
            status: 'live',
            description:
              'Warum logarithmisch gerechnet wird: 10·log und 20·log, dBm, dBW, dBµV, dBi, dBd, dBc und die Kettenrechnung.',
            keywords: [
              'Dezibel',
              'dB',
              'dBm',
              'dBW',
              'dBµV',
              'dBi',
              'dBd',
              'dBc',
              'Pegel',
              'Pegelplan',
              'Merkregel'
            ]
          },
          {
            id: 'wissen.grundlagen.leistung-und-pegel',
            label: 'Leistung, EIRP und Feldstärke',
            href: '/wissen/grundlagen/leistung-und-pegel/',
            icon: 'signal',
            status: 'live',
            description:
              'Sendeleistung, Antennengewinn, EIRP und ERP, Leistungsdichte im Abstand d und Feldstärke in V/m und dBµV/m.',
            keywords: [
              'EIRP',
              'ERP',
              'Sendeleistung',
              'Antennengewinn',
              'Leistungsdichte',
              'Feldstärke',
              'dBµV/m',
              'Wirkfläche',
              'Personenschutz'
            ]
          }
        ]
      },
      {
        id: 'wissen.wellenausbreitung',
        label: 'Wellenausbreitung',
        href: '/wissen/wellenausbreitung/',
        icon: 'waves',
        status: 'live',
        hint: 'Bodenwelle, Raumwelle, Sichtverbindung, Ionosphäre und Dämpfung',
        description:
          'Bodenwelle, Raumwelle und Sichtverbindung: wie Funkwellen den Weg vom Sender zum Empfänger finden.',
        keywords: [
          'Bodenwelle',
          'Raumwelle',
          'Sichtverbindung',
          'Sporadic E',
          'MUF',
          'LUF',
          'Tote Zone',
          'Beugung'
        ],
        children: [
          {
            id: 'wissen.wellenausbreitung.ionosphaere',
            label: 'Ionosphärische Ausbreitung',
            href: '/wissen/wellenausbreitung/ionosphaere/',
            icon: 'globe',
            status: 'live',
            description:
              'D-, E- und F-Schichten, MUF und LUF, Skip-Zone und Kurzwellenausbreitung über große Entfernungen.',
            keywords: ['Ionosphäre', 'MUF', 'LUF', 'Skip-Zone', 'Raumwelle', 'Kurzwelle', 'F2']
          },
          {
            id: 'wissen.wellenausbreitung.daempfung',
            label: 'Atmosphärische Dämpfung',
            href: '/wissen/wellenausbreitung/daempfung/',
            icon: 'cloud',
            status: 'live',
            description:
              'Dämpfung durch Sauerstoff, Wasserdampf und Niederschlag nach ITU-R P.676, P.838 und P.840.',
            keywords: [
              'Dämpfung',
              'Absorption',
              'Sauerstoff',
              'Wasserdampf',
              'Regen',
              'Nebel',
              '60 GHz',
              '22 GHz',
              'ITU-R P.676'
            ]
          }
        ]
      },
      {
        id: 'wissen.antennen',
        label: 'Antennen',
        href: '/wissen/antennen/',
        icon: 'antenna',
        status: 'live',
        hint: 'Gewinn, Richtwirkung, Wirkfläche und Anpassung',
        description:
          'Gewinn, Richtcharakteristik, Wirkfläche und Anpassung — vom Dipol bis zur Gruppenantenne.',
        keywords: ['Dipol', 'Yagi', 'Parabol', 'Patch', 'Phased Array', 'dBi', 'SWR', 'EIRP']
      },
      {
        id: 'wissen.modulation',
        label: 'Modulation',
        href: '/wissen/modulation/',
        icon: 'activity',
        status: 'live',
        hint: 'AM, FM, SSB, PSK, QAM und OFDM',
        description: 'Analoge und digitale Modulationsverfahren: AM, FM, SSB, PSK, QAM und OFDM.',
        keywords: ['AM', 'FM', 'SSB', 'ASK', 'FSK', 'PSK', 'QAM', 'OFDM', 'Konstellation']
      },
      {
        id: 'wissen.radar',
        label: 'Radartechnik',
        href: '/wissen/radar/',
        icon: 'radar',
        status: 'live',
        hint: 'Radargleichung, Verfahren und Sekundärradar',
        description:
          'Radarprinzip, Radargleichung, Sende- und Auswerteverfahren sowie das kooperative Sekundärradar.',
        keywords: ['Radar', 'Pulsradar', 'Doppler', 'FMCW', 'RCS', 'SAR', 'Sekundärradar'],
        children: [
          {
            id: 'wissen.radar.grundlagen',
            label: 'Radar-Grundlagen',
            href: '/wissen/radar/grundlagen/',
            icon: 'signal',
            status: 'live',
            description:
              'Laufzeit und Entfernung, Radargleichung, Rückstreuquerschnitt, Auflösung und Mehrdeutigkeit sowie die Radarbänder.',
            keywords: [
              'Radargleichung',
              'RCS',
              'Rückstreuquerschnitt',
              'Laufzeit',
              'Auflösung',
              'Eindeutigkeit',
              'PRF',
              'IEEE-Bänder'
            ]
          },
          {
            id: 'wissen.radar.verfahren',
            label: 'Radarverfahren',
            href: '/wissen/radar/verfahren/',
            icon: 'wave',
            status: 'live',
            description:
              'Puls und Dauerstrich, Doppler mit MTI und MTD, FMCW, Pulskompression, CFAR, Phased Array, SAR und bistatische Systeme.',
            keywords: [
              'Doppler',
              'MTI',
              'MTD',
              'Blindgeschwindigkeit',
              'FMCW',
              'Chirp',
              'Pulskompression',
              'CFAR',
              'Phased Array',
              'SAR',
              'bistatisch',
              'Passivradar'
            ]
          },
          {
            id: 'wissen.radar.sekundaerradar',
            label: 'Sekundärradar',
            href: '/wissen/radar/sekundaerradar/',
            icon: 'radio',
            status: 'live',
            description:
              'Abfrage auf 1030 MHz, Antwort auf 1090 MHz: Modus A und C, Modus S mit 24-Bit-Adresse, ADS-B und TCAS.',
            keywords: [
              'Sekundärradar',
              'SSR',
              'Transponder',
              'Squawk',
              'Mode S',
              'ADS-B',
              'TCAS',
              '1030 MHz',
              '1090 MHz',
              'ICAO'
            ]
          }
        ]
      },
      {
        id: 'wissen.funktechnik',
        label: 'Funkdienste',
        href: '/wissen/funktechnik/',
        icon: 'antenna',
        status: 'live',
        hint: 'Rundfunk, Mobilfunk, Amateurfunk, Seefunk, Flugfunk, Satelliten und BOS',
        description:
          'Kapitel über die Funkdienste: wer welche Frequenzen nutzt und nach welchen Regeln.',
        keywords: [
          'Funkdienste',
          'Fernmeldetechnik',
          'Frequenzplan',
          'Betriebsarten',
          'Funktechnik'
        ],
        children: [
          {
            id: 'wissen.funktechnik.funkdienste',
            label: 'Frequenzplan und Zuweisung',
            short: 'Frequenzplan',
            href: '/wissen/funktechnik/funkdienste/',
            icon: 'list',
            status: 'live',
            description:
              'Das Ordnungssystem hinter den Frequenzen: ITU-Funkdienste, Regionen, primäre und sekundäre Zuweisung.',
            keywords: [
              'ITU',
              'Funkdienst',
              'Frequenzplan',
              'Zuweisung',
              'Regionen',
              'BNetzA',
              'Funkdienste'
            ]
          },
          {
            id: 'wissen.funktechnik.rundfunk',
            label: 'Rundfunk',
            href: '/wissen/funktechnik/rundfunk/',
            icon: 'broadcast',
            status: 'live',
            description:
              'Rundfunk von Langwelle bis DVB-T2: Kanalraster, Modulation und Gleichwellennetze.',
            keywords: [
              'Langwelle',
              'Mittelwelle',
              'Kurzwelle',
              'UKW',
              'FM',
              'DAB+',
              'DVB-T2',
              'RDS'
            ]
          },
          {
            id: 'wissen.funktechnik.mobilfunk',
            label: 'Mobilfunk',
            href: '/wissen/funktechnik/mobilfunk/',
            icon: 'smartphone',
            status: 'live',
            description:
              'Von GSM bis 5G NR: Zellprinzip, Zugriffsverfahren, Duplex und die Bandnummern in Deutschland.',
            keywords: ['GSM', 'LTE', '5G', 'NR', 'n78', 'FDD', 'TDD', 'OFDMA', 'MIMO', 'mmWave']
          },
          {
            id: 'wissen.funktechnik.amateurfunk',
            label: 'Amateurfunk',
            href: '/wissen/funktechnik/amateurfunk/',
            icon: 'radio-tower',
            status: 'live',
            description:
              'Bandplan, Zeugnisklassen, Betriebsarten und Rufzeichensystematik des Amateurfunkdienstes.',
            keywords: ['Amateurfunk', 'Bandplan', 'IARU', 'CW', 'SSB', 'FT8', 'Locator', 'QSL']
          },
          {
            id: 'wissen.funktechnik.seefunk',
            label: 'Seefunk',
            href: '/wissen/funktechnik/seefunk/',
            icon: 'wave',
            status: 'live',
            description:
              'GMDSS-Seegebiete, UKW-Kanäle nach Appendix 18, digitaler Selektivruf, NAVTEX, AIS und Seenotfunkbaken.',
            keywords: [
              'Seefunk',
              'GMDSS',
              'Kanal 16',
              'Kanal 70',
              'DSC',
              'MMSI',
              'NAVTEX',
              'AIS',
              'EPIRB',
              'ATIS',
              'Grenzwelle',
              '2182 kHz'
            ]
          },
          {
            id: 'wissen.funktechnik.flugfunk',
            label: 'Flugfunk',
            href: '/wissen/funktechnik/flugfunk/',
            icon: 'signal',
            status: 'live',
            description:
              'Sprechfunk 118 bis 137 MHz mit 8,33-kHz-Raster, Notfrequenzen sowie NDB, VOR, ILS, DME, Transponder und ADS-B.',
            keywords: [
              'Flugfunk',
              '8,33 kHz',
              'Kanalbezeichnung',
              '121,5 MHz',
              'VOR',
              'ILS',
              'DME',
              'NDB',
              'Transponder',
              'ADS-B',
              'ACARS',
              'ICAO Annex 10',
              'Flugnavigation'
            ]
          },
          {
            id: 'wissen.funktechnik.satellitenfunk',
            label: 'Satellitenfunk',
            href: '/wissen/funktechnik/satellitenfunk/',
            icon: 'satellite',
            status: 'live',
            description:
              'Bahnen von LEO bis GEO, Bandbuchstaben und Up-/Downlink, Transponder, EIRP und G/T sowie die wichtigsten Systeme.',
            keywords: [
              'Satellitenfunk',
              'GEO',
              'MEO',
              'LEO',
              'Transponder',
              'EIRP',
              'G/T',
              'Ku-Band',
              'Ka-Band',
              'Inmarsat',
              'Iridium',
              'Starlink',
              'QO-100',
              'DVB-S'
            ]
          },
          {
            id: 'wissen.funktechnik.bos',
            label: 'BOS-Funk',
            href: '/wissen/funktechnik/bos/',
            icon: 'radio',
            status: 'live',
            description:
              'Vom analogen 4-m- und 2-m-Band zum TETRA-Digitalfunk der Behörden — und der Notruf 112 mit AML und eCall.',
            keywords: [
              'BOS',
              'Behördenfunk',
              'TETRA',
              'Digitalfunk',
              '4-m-Band',
              '2-m-Band',
              'POCSAG',
              'TMO',
              'DMO',
              '112',
              'AML',
              'eCall',
              'BOS-Funk'
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'service.quellen',
    label: 'Quellen & Stand',
    href: '/service/quellen/',
    icon: 'file-text',
    status: 'live',
    description: 'Herkunft und Stand der verwendeten Daten sowie die verwendeten Normen.',
    keywords: ['Quellen', 'ITU-R', 'BNetzA', 'IARU', '3GPP', 'Stand', 'Service']
  },
  {
    id: 'service.sitemap',
    label: 'Sitemap',
    href: '/service/sitemap/',
    icon: 'map',
    status: 'live',
    description: 'Alle Seiten der Anwendung auf einen Blick.',
    keywords: ['Sitemap', 'Übersicht', 'Seitenverzeichnis', 'Service']
  },
  {
    // `hidden` hält die Ergebnisseite aus Menü, Übersichten und Suchindex heraus;
    // erreichbar ist sie über die Befehlspalette und jeden geteilten Link.
    id: 'suche',
    label: 'Suche',
    href: '/suche/',
    icon: 'search',
    status: 'live',
    hidden: true,
    description:
      'Alle Treffer zu einem Suchbegriff auf einer Seite: Seiten, Werkzeuge, Widgets, Bänder, Funkdienste, Sender und Begriffe.',
    keywords: ['Suche', 'Suchergebnisse', 'Volltextsuche', 'finden']
  }
];

/** Die vier Bereiche der ersten Kopfzeile, in dieser Reihenfolge. */
export const NAV_AREAS: NavNode[] = NAV_TREE.filter((node) =>
  ['spektrum', 'datenbanken', 'rechner', 'wissen'].includes(node.id)
);

/** Seiten, die nur im Fuß stehen. */
export const FOOTER_NODES: NavNode[] = NAV_TREE.filter((node) => node.id.startsWith('service.'));

// ============================================================================
// Hilfsfunktionen
// ============================================================================

/** Ergänzt einen fehlenden Trailing Slash. */
export function normalizeHref(href: string): string {
  if (!href) return '/';
  const withLeading = href.startsWith('/') ? href : `/${href}`;
  const withoutQuery = withLeading.split(/[?#]/)[0];
  return withoutQuery.endsWith('/') ? withoutQuery : `${withoutQuery}/`;
}

/** Alle Knoten des Baums in Tiefensuche-Reihenfolge. */
export function flattenNav(nodes: NavNode[] = NAV_TREE): NavNode[] {
  const result: NavNode[] = [];
  for (const node of nodes) {
    result.push(node);
    if (node.children?.length) {
      result.push(...flattenNav(node.children));
    }
  }
  return result;
}

const NODES_BY_HREF = new Map<string, NavNode>(flattenNav().map((node) => [node.href, node]));
const NODES_BY_ID = new Map<string, NavNode>(flattenNav().map((node) => [node.id, node]));
/** Elternknoten je Route. */
const PARENTS = new Map<string, NavNode>(
  flattenNav().flatMap((node) => (node.children ?? []).map((child) => [child.href, node] as const))
);

/** Knoten zu einer Route finden (Trailing Slash wird ergänzt). */
export function findNode(href: string): NavNode | undefined {
  return NODES_BY_HREF.get(normalizeHref(href));
}

/** Knoten zu einer ID finden. */
export function findNodeById(id: string): NavNode | undefined {
  return NODES_BY_ID.get(id);
}

/** Mehrere Knoten in der Reihenfolge der übergebenen IDs. */
export function getNodesByIds(ids: readonly string[]): NavNode[] {
  return ids.map((id) => NODES_BY_ID.get(id)).filter((node): node is NavNode => Boolean(node));
}

export interface BreadcrumbEntry {
  label: string;
  href: string;
  /** Existiert die Zielseite? Geplante Ebenen werden nicht verlinkt. */
  status: NavStatus;
  isLast: boolean;
}

/**
 * Label eines dynamischen Segments (`[slug]`-Route) — bekommt das Segment und
 * gibt den Anzeigenamen zurück oder `undefined`, wenn es ihn nicht kennt.
 */
export type SegmentLabelResolver = (segment: string) => string | undefined;

const DYNAMIC_SEGMENT_LABELS = new Map<string, SegmentLabelResolver>();

/**
 * Dynamische Routen (z. B. `/wissen/lernpfade/<id>/`) stehen bewusst nicht im
 * NAV_TREE — ihre Quelle ist `data/learningPaths.ts`. Damit die Brotkrümel
 * dort trotzdem kein rohes Slug-Fragment zeigen, meldet die
 * zuständige Datenquelle einen Resolver für ihren Elternpfad an
 * (`data/learningPaths.ts` für `/wissen/lernpfade/`). Die Abhängigkeit läuft
 * nur in eine Richtung — Datenquelle → Navigation — und erzeugt daher keinen
 * Import-Zyklus.
 */
export function registerDynamicSegmentLabels(
  parentHref: string,
  resolve: SegmentLabelResolver
): void {
  DYNAMIC_SEGMENT_LABELS.set(normalizeHref(parentHref), resolve);
}

/** Label eines dynamischen Segments unterhalb von `parentHref`. */
export function resolveDynamicSegmentLabel(
  parentHref: string,
  segment: string
): string | undefined {
  return DYNAMIC_SEGMENT_LABELS.get(normalizeHref(parentHref))?.(segment);
}

/** Nächster Knoten auf dem Weg zur Wurzel, der im Baum steht (oder die Route selbst). */
function nearestNode(path: string): NavNode | undefined {
  const segments = path.split('/').filter(Boolean);
  for (let length = segments.length; length > 0; length--) {
    const node = NODES_BY_HREF.get(`/${segments.slice(0, length).join('/')}/`);
    if (node) return node;
  }
  return undefined;
}

/** Vorfahren eines Knotens im Baum, oberster zuerst, samt dem Knoten selbst. */
function getTrail(node: NavNode): NavNode[] {
  const parent = PARENTS.get(node.href);
  return parent ? [...getTrail(parent), node] : [node];
}

/** Kette vom Bereich bis zur Route im Baum; leer, wenn nichts passt. */
export function getNavTrail(href: string): NavNode[] {
  const node = nearestNode(normalizeHref(href));
  return node ? getTrail(node) : [];
}

export interface NavNodeGroup {
  /** Zwischenüberschrift; leer, wenn die Knoten keine Gruppe tragen. */
  label: string;
  nodes: NavNode[];
}

/** Fasst aufeinanderfolgende Knoten derselben `group` zusammen (Rechner). */
export function groupNodes(nodes: readonly NavNode[]): NavNodeGroup[] {
  const groups: NavNodeGroup[] = [];
  for (const node of nodes) {
    const label = node.group ?? '';
    const last = groups.at(-1);
    if (last && last.label === label) last.nodes.push(node);
    else groups.push({ label, nodes: [node] });
  }
  return groups;
}

/**
 * Brotkrümel einer Route — die Kette im **Baum**, nicht in der Adresse. Teile
 * unterhalb des letzten Knotens (dynamische Segmente) fragen den angemeldeten
 * Resolver ihres Elternpfads; alles Übrige wird lesbar formatiert.
 */
export function getBreadcrumbs(href: string): BreadcrumbEntry[] {
  const path = normalizeHref(href);
  if (path === '/') return [];
  const trail = getNavTrail(path);
  const entries = trail.map((entry) => ({
    label: entry.label,
    href: entry.href,
    status: entry.status
  }));

  let cumulative = trail.at(-1)?.href ?? '/';
  for (const segment of path.slice(cumulative.length).split('/').filter(Boolean)) {
    const label = resolveDynamicSegmentLabel(cumulative, segment) ?? humanizeSegment(segment);
    cumulative += `${segment}/`;
    entries.push({ label, href: cumulative, status: 'live' });
  }

  return entries.map((entry, index) => ({ ...entry, isLast: index === entries.length - 1 }));
}

/**
 * Geschwisterknoten einer Route (ohne die Route selbst). Ausgeblendete Knoten
 * bleiben außen vor — die Kapitelnavigation soll nicht dorthin blättern.
 */
export function getSiblings(href: string): NavNode[] {
  const target = normalizeHref(href);
  const parent = getParent(target);
  const list = parent ? (parent.children ?? []) : NAV_TREE;
  return list.filter((node) => node.href !== target && !node.hidden);
}

/** Elternknoten einer Route. */
export function getParent(href: string): NavNode | undefined {
  return PARENTS.get(normalizeHref(href));
}

/**
 * Kinder eines Hubs — Grundlage der Übersichten.
 * Ausgeblendete Knoten (`hidden`) bekommen keine Kachel.
 */
export function getHubChildren(href: string): NavNode[] {
  return (findNode(href)?.children ?? []).filter((node) => !node.hidden);
}

export interface PageMeta {
  title: string;
  description: string;
}

/**
 * Titel und Beschreibung einer Route für `Metadata.svelte`. Wird von den
 * `+page.ts`-Ladefunktionen genutzt, damit Navigation und `<head>` niemals
 * auseinanderlaufen.
 */
export function pageMeta(href: string, overrides: Partial<PageMeta> = {}): PageMeta {
  const node = findNode(href);
  return {
    title: overrides.title ?? node?.label ?? SITE_NAME,
    description: overrides.description ?? node?.description ?? SITE_DESCRIPTION
  };
}

/** Nur die existierenden, nicht ausgeblendeten Seiten (z. B. für die Suche). */
export function getLiveNodes(): NavNode[] {
  return flattenNav().filter((node) => node.status === 'live' && !node.hidden);
}

/** Ist `href` die aktuelle Route oder im Baum ein Vorfahre davon? */
export function isActivePath(href: string, currentPath: string): boolean {
  const target = normalizeHref(href);
  const current = normalizeHref(currentPath);
  if (current === target) return true;
  return getNavTrail(current).some((entry) => entry.href === target);
}
