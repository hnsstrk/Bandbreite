/**
 * Elektromagnetisches Spektrum - Konstanten und Bereiche
 *
 * Diese Datei enthält zentralisierte Konstanten für die Darstellung
 * des elektromagnetischen Spektrums in der Anwendung.
 *
 * Quellen:
 * - ITU Radio Regulations
 * - IEEE Standard Letter Designations
 * - ISO 21348 (Grenzen von Infrarot, Röntgen- und Gammastrahlung)
 * - CIE S 017, Einträge 17-21-003 bis 17-21-005 (sichtbares Licht, Infrarot)
 * - SI-Definition der Lichtgeschwindigkeit (seit 1983 exakt 299 792 458 m/s,
 *   kein Messwert; siehe SPEED_OF_LIGHT in constants.ts)
 */

import { convertToHz } from '$lib/utils/conversions';
import { SPEED_OF_LIGHT } from './constants';

// ============================================================================
// Spektrum-Grenzen
// ============================================================================

/**
 * Minimale Frequenz des darstellbaren Spektrums (ELF)
 * Unit: Hz
 */
export const SPECTRUM_MIN_HZ = 3 as const;

/**
 * Maximale Frequenz für RF/Mikrowellen-Ansicht
 * Unit: Hz (3 THz)
 */
export const SPECTRUM_MAX_RF_HZ = 3e12 as const;

/**
 * Maximale Frequenz für Ansicht mit sichtbarem Licht
 * Unit: Hz (1 PHz)
 */
export const SPECTRUM_MAX_VISIBLE_HZ = 1e15 as const;

/**
 * Maximale Frequenz für vollständiges EM-Spektrum (Gamma)
 * ISO 21348, 6.3 führt Gammastrahlung von 1 pm bis 0,01 pm; das obere Ende der
 * Ansicht liegt bei 0,01 pm, damit die Gammastrahlung sichtbar ist.
 * Unit: Hz (30 ZHz)
 */
export const SPECTRUM_MAX_GAMMA_HZ = 3e22 as const;

/**
 * Startfrequenz der Spektrumsseite ohne `?f=` (Entscheidung des Besitzers,
 * Bericht 74): 100 MHz — UKW-Rundfunk, mitten im VHF-Band und damit ein
 * vertrauter Anker für Marker, Konverter und Bandseitenleiste.
 * Unit: Hz
 */
export const SPECTRUM_DEFAULT_FREQUENCY_HZ = convertToHz(100, 'MHz');

// ============================================================================
// Grenzen der optischen und ionisierenden Strahlung
// ============================================================================

/**
 * Grenzwellenlängen in Metern nach ISO 21348, 6.3, 6.4 und 6.7. Die Teilung des
 * Infrarots in A, B und C steht gleichlautend im Wörterbuch der CIE (17-21-004).
 */
export const EM_BOUNDARY_WAVELENGTH_M = {
  /** Fernes (IR-C) gegen mittleres Infrarot (IR-B): 3 µm */
  infraredFarMid: 3e-6,
  /** Mittleres (IR-B) gegen nahes Infrarot (IR-A): 1,4 µm */
  infraredMidNear: 1.4e-6,
  /** Weiche gegen harte Röntgenstrahlung: 0,1 nm */
  xraySoftHard: 1e-10,
  /** Röntgen- gegen Gammastrahlung: 1 pm */
  xrayGamma: 1e-12
} as const;

/** Dieselben Grenzen als Frequenz in Hz */
export const EM_BOUNDARY_HZ = {
  infraredFarMid: SPEED_OF_LIGHT / EM_BOUNDARY_WAVELENGTH_M.infraredFarMid,
  infraredMidNear: SPEED_OF_LIGHT / EM_BOUNDARY_WAVELENGTH_M.infraredMidNear,
  xraySoftHard: SPEED_OF_LIGHT / EM_BOUNDARY_WAVELENGTH_M.xraySoftHard,
  xrayGamma: SPEED_OF_LIGHT / EM_BOUNDARY_WAVELENGTH_M.xrayGamma
} as const;

// ============================================================================
// Sichtbares Licht
// ============================================================================

/**
 * Sichtbares Licht - Frequenzbereich
 * Wellenlänge: 380-780 nm. Die CIE nennt keine scharfen Grenzen: unten 360 bis
 * 400 nm, oben 760 bis 830 nm (17-21-003).
 * Berechnung: f = c / lambda
 */
export const VISIBLE_LIGHT = {
  /** Rotes Licht (~780nm) */
  minHz: 384e12,
  /** Violettes Licht (~380nm) */
  maxHz: 789e12,
  /** Rote Wellenlänge in nm */
  redWavelengthNm: 780,
  /** Violette Wellenlänge in nm */
  violetWavelengthNm: 380
} as const;

// ============================================================================
// Chart-Bereiche (für D3-Visualisierungen)
// ============================================================================

/**
 * Standard-Distanzbereiche für FSPL-Charts
 */
export const CHART_DISTANCE_RANGES = {
  /** FSPL-Chart: 1m bis 100km */
  fspl: {
    minM: 1,
    maxM: 100_000
  }
} as const;

/**
 * Standard-FSPL-Bereiche für Charts
 */
export const CHART_FSPL_RANGES = {
  /** Standard: 20 dB bis 180 dB */
  standard: {
    minDb: 20,
    maxDb: 180
  }
} as const;

// ============================================================================
// Hilfsfunktionen
// ============================================================================

/**
 * Berechnet die Wellenlänge für eine gegebene Frequenz
 * @param frequencyHz Frequenz in Hertz
 * @returns Wellenlänge in Metern
 */
export function frequencyToWavelengthSpectrum(frequencyHz: number): number {
  if (frequencyHz <= 0) return 0;
  return SPEED_OF_LIGHT / frequencyHz;
}

/**
 * Berechnet die Frequenz für eine gegebene Wellenlänge
 * @param wavelengthM Wellenlänge in Metern
 * @returns Frequenz in Hertz
 */
export function wavelengthToFrequencySpectrum(wavelengthM: number): number {
  if (wavelengthM <= 0) return 0;
  return SPEED_OF_LIGHT / wavelengthM;
}

// ============================================================================
// Gruppierte Exporte
// ============================================================================

export const spectrumLimits = {
  min: SPECTRUM_MIN_HZ,
  maxRf: SPECTRUM_MAX_RF_HZ,
  maxVisible: SPECTRUM_MAX_VISIBLE_HZ,
  maxGamma: SPECTRUM_MAX_GAMMA_HZ
} as const;

export const visibleLight = VISIBLE_LIGHT;
