/** Feine Einteilung der Strahlungsarten und Farben des sichtbaren Lichts. */

import type { Domain } from '$lib/components/plot/domainWindow';
import type { FrequencyBand } from '$lib/data/bands';
import { EM_BOUNDARY_HZ, SPECTRUM_MAX_GAMMA_HZ, VISIBLE_LIGHT } from '$lib/data/spectrum';
import { safeDivide } from '$lib/utils/handlers';

const VISIBLE_MIN_HZ = VISIBLE_LIGHT.minHz;
const VISIBLE_MAX_HZ = VISIBLE_LIGHT.maxHz;

/**
 * Strahlungsarten mit unterteiltem IR, UV und Röntgen.
 * Grenzen nach ISO 21348, siehe `EM_BOUNDARY_WAVELENGTH_M` in `data/spectrum.ts`.
 */
export const EXTENDED_EM_BANDS: FrequencyBand[] = [
  {
    id: 'em-radio',
    name: 'Radio',
    nameDE: 'Radiowellen',
    minHz: 3,
    maxHz: 300e9,
    color: '#3b82f6',
    category: 'em'
  },
  {
    id: 'em-microwave',
    name: 'Microwave',
    nameDE: 'Mikrowellen',
    minHz: 300e6,
    maxHz: 300e9,
    color: '#6366f1',
    category: 'em'
  },
  {
    id: 'em-infrared-far',
    name: 'Far-IR',
    nameDE: 'Fernes Infrarot',
    minHz: 300e9,
    maxHz: EM_BOUNDARY_HZ.infraredFarMid,
    color: '#991b1b',
    category: 'em'
  },
  {
    id: 'em-infrared-mid',
    name: 'Mid-IR',
    nameDE: 'Mittleres Infrarot',
    minHz: EM_BOUNDARY_HZ.infraredFarMid,
    maxHz: EM_BOUNDARY_HZ.infraredMidNear,
    color: '#b91c1c',
    category: 'em'
  },
  {
    id: 'em-infrared-near',
    name: 'Near-IR',
    nameDE: 'Nahes Infrarot',
    minHz: EM_BOUNDARY_HZ.infraredMidNear,
    maxHz: VISIBLE_MIN_HZ,
    color: '#dc2626',
    category: 'em'
  },
  {
    id: 'em-visible',
    name: 'Visible',
    nameDE: 'Sichtbares Licht',
    minHz: VISIBLE_MIN_HZ,
    maxHz: VISIBLE_MAX_HZ,
    color: 'visible',
    category: 'em'
  },
  {
    id: 'em-uv-near',
    name: 'UV-A',
    nameDE: 'UV-A',
    minHz: VISIBLE_MAX_HZ,
    maxHz: 952e12,
    color: '#7c3aed',
    category: 'em'
  },
  {
    id: 'em-uv-mid',
    name: 'UV-B',
    nameDE: 'UV-B',
    minHz: 952e12,
    maxHz: 1.07e15,
    color: '#6d28d9',
    category: 'em'
  },
  {
    id: 'em-uv-far',
    name: 'UV-C',
    nameDE: 'UV-C',
    minHz: 1.07e15,
    maxHz: 3e15,
    color: '#5b21b6',
    category: 'em'
  },
  {
    id: 'em-euv',
    name: 'EUV',
    nameDE: 'Extremes UV',
    minHz: 3e15,
    maxHz: 30e15,
    color: '#4c1d95',
    category: 'em'
  },
  {
    id: 'em-xray-soft',
    name: 'Soft X-Ray',
    nameDE: 'Weiche Röntgenstrahlung',
    minHz: 30e15,
    maxHz: EM_BOUNDARY_HZ.xraySoftHard,
    color: '#0891b2',
    category: 'em'
  },
  {
    id: 'em-xray-hard',
    name: 'Hard X-Ray',
    nameDE: 'Harte Röntgenstrahlung',
    minHz: EM_BOUNDARY_HZ.xraySoftHard,
    maxHz: EM_BOUNDARY_HZ.xrayGamma,
    color: '#0e7490',
    category: 'em'
  },
  {
    id: 'em-gamma',
    name: 'Gamma',
    nameDE: 'Gammastrahlung',
    minHz: EM_BOUNDARY_HZ.xrayGamma,
    maxHz: SPECTRUM_MAX_GAMMA_HZ,
    color: '#ec4899',
    category: 'em'
  }
];

/**
 * Näherung der Spektralfarbe für eine Frequenz (380–780 nm), nach dem
 * verbreiteten Schema von Dan Bruton („Color Science", 1996) mit Gamma 0,8.
 */
export function getVisibleLightColor(frequencyHz: number, c: number): string {
  // Guard: frequencyHz must be positive
  if (frequencyHz <= 0) return 'rgb(0, 0, 0)';

  const wavelengthNm = safeDivide(c, frequencyHz, 0) * 1e9;

  let r = 0,
    g = 0,
    b = 0;

  if (wavelengthNm >= 380 && wavelengthNm < 440) {
    r = -(wavelengthNm - 440) / (440 - 380);
    g = 0;
    b = 1;
  } else if (wavelengthNm >= 440 && wavelengthNm < 490) {
    r = 0;
    g = (wavelengthNm - 440) / (490 - 440);
    b = 1;
  } else if (wavelengthNm >= 490 && wavelengthNm < 510) {
    r = 0;
    g = 1;
    b = -(wavelengthNm - 510) / (510 - 490);
  } else if (wavelengthNm >= 510 && wavelengthNm < 580) {
    r = (wavelengthNm - 510) / (580 - 510);
    g = 1;
    b = 0;
  } else if (wavelengthNm >= 580 && wavelengthNm < 645) {
    r = 1;
    g = -(wavelengthNm - 645) / (645 - 580);
    b = 0;
  } else if (wavelengthNm >= 645 && wavelengthNm <= 780) {
    r = 1;
    g = 0;
    b = 0;
  }

  let factor = 1.0;
  if (wavelengthNm >= 380 && wavelengthNm < 420) {
    factor = 0.3 + (0.7 * (wavelengthNm - 380)) / (420 - 380);
  } else if (wavelengthNm >= 645 && wavelengthNm <= 780) {
    factor = 0.3 + (0.7 * (780 - wavelengthNm)) / (780 - 645);
  }

  r = Math.round(255 * Math.pow(r * factor, 0.8));
  g = Math.round(255 * Math.pow(g * factor, 0.8));
  b = Math.round(255 * Math.pow(b * factor, 0.8));

  return `rgb(${r}, ${g}, ${b})`;
}

/** Anzahl der Farbstützen des Regenbogen-Verlaufs. */
const GRADIENT_STOPS = 20;

/** Verlaufsstützen des sichtbaren Lichts innerhalb der Domäne (leer, wenn außerhalb). */
export function visibleLightGradientStops(
  domain: Domain,
  c: number
): { offset: string; color: string }[] {
  const [domainMin, domainMax] = domain;
  const visMin = Math.max(VISIBLE_MIN_HZ, domainMin);
  const visMax = Math.min(VISIBLE_MAX_HZ, domainMax);

  if (visMin >= visMax) return [];

  const stops: { offset: string; color: string }[] = [];
  const logMin = Math.log10(visMin);
  const logMax = Math.log10(visMax);

  for (let i = 0; i <= GRADIENT_STOPS; i++) {
    const t = i / GRADIENT_STOPS;
    const freq = Math.pow(10, logMin + t * (logMax - logMin));
    stops.push({ offset: `${t * 100}%`, color: getVisibleLightColor(freq, c) });
  }

  return stops;
}
