/**
 * Logik des Fresnel-Widgets (W5): Ellipse der 1. Fresnel-Zone entlang der
 * Strecke, Hindernisbewertung nach der 60-%-Regel und Knife-Edge-Dämpfung.
 *
 * Radius: `calculateFresnelRadius` ($lib/utils/calculations),
 * Bewertung/Dämpfung: `evaluateFresnelClearance` ($lib/utils/fresnelMath).
 */
import { speedOfLight } from '$lib/stores/speedOfLight.svelte';
import {
  FRESNEL_CLEARANCE_FRACTION,
  calculateFresnelRadius,
  frequencyToWavelength
} from '$lib/utils/calculations';
import { formatFixed } from '$lib/utils/formatting';
import { earthBulgeM } from '$lib/components/charts/terrain';
import { evaluateFresnelClearance, type FresnelClearanceResult } from '$lib/utils/fresnelMath';

/** Reglerbereiche des Widgets */
export const FRESNEL_LIMITS = {
  distanceM: { min: 100, max: 50_000, default: 10_000 },
  frequencyHz: { min: 100e6, max: 80e9, default: 5.8e9 },
  obstaclePosition: { min: 0.05, max: 0.95, default: 0.5 },
  obstacleHeightM: { min: 0, max: 60, default: 10 },
  antennaHeightM: { min: 1, max: 80, default: 20 }
} as const;

/** Anzahl der Stützstellen für die gezeichnete Ellipse */
export const FRESNEL_ELLIPSE_SAMPLES = 48;

export interface FresnelScene {
  wavelengthM: number;
  /** Radius der 1. Zone in Streckenmitte in m */
  midRadiusM: number;
  /** Stützstellen (x entlang der Strecke in m, r Radius in m) */
  ellipse: { xM: number; rM: number }[];
  /** Abstand Sender → Hindernis in m */
  d1M: number;
  /** Abstand Hindernis → Empfänger in m */
  d2M: number;
  /** Kantenhöhe über der Sichtlinie in m (negativ = unterhalb) */
  obstacleAboveLosM: number;
  clearance: FresnelClearanceResult;
}

/**
 * Berechnet die Szene einer Funkstrecke mit zwei gleich hohen Antennen und
 * einem Hindernis an der relativen Position `obstaclePosition` (0 … 1).
 */
export function computeFresnelScene(
  distanceM: number,
  frequencyHz: number,
  obstaclePosition: number,
  obstacleHeightM: number,
  antennaHeightM: number,
  c: number = speedOfLight.value
): FresnelScene {
  const wavelengthM = frequencyToWavelength(frequencyHz, c);
  const d1M = distanceM * obstaclePosition;
  const d2M = distanceM - d1M;
  const obstacleAboveLosM = obstacleHeightM - antennaHeightM;

  const ellipse: { xM: number; rM: number }[] = [];
  for (let i = 0; i <= FRESNEL_ELLIPSE_SAMPLES; i++) {
    const xM = (distanceM * i) / FRESNEL_ELLIPSE_SAMPLES;
    ellipse.push({ xM, rM: calculateFresnelRadius(wavelengthM, xM, distanceM - xM, 1) });
  }

  return {
    wavelengthM,
    midRadiusM: calculateFresnelRadius(wavelengthM, distanceM / 2, distanceM / 2, 1),
    ellipse,
    d1M,
    d2M,
    obstacleAboveLosM,
    clearance: evaluateFresnelClearance(wavelengthM, d1M, d2M, obstacleAboveLosM)
  };
}

/** Engste Stelle einer Strecke: am Hindernis oder dort, wo der Boden ihr am nächsten kommt */
export interface TightestPoint {
  cause: 'hindernis' | 'boden';
  /** Abstand vom Sender in m */
  atM: number;
  clearance: FresnelClearanceResult;
}

export interface FresnelPath extends FresnelScene {
  /** Erdbuckel am Ort des Hindernisses in m */
  bulgeM: number;
  tightest: TightestPoint;
}

/** Stützstellen, an denen der Abstand zum Boden geprüft wird */
const GROUND_SAMPLES = 100;

/**
 * Wie `computeFresnelScene`, aber über gekrümmter Erde (k = 4/3): Das Hindernis
 * steht auf dem Erdbuckel, und auch der Boden selbst kann die Zone einengen.
 */
export function computeFresnelPath(
  distanceM: number,
  frequencyHz: number,
  obstaclePosition: number,
  obstacleHeightM: number,
  antennaHeightM: number,
  c: number = speedOfLight.value
): FresnelPath {
  const d1M = distanceM * obstaclePosition;
  const bulgeM = earthBulgeM(d1M, distanceM - d1M);
  const scene = computeFresnelScene(
    distanceM,
    frequencyHz,
    obstaclePosition,
    obstacleHeightM + bulgeM,
    antennaHeightM,
    c
  );

  let tightest: TightestPoint = { cause: 'hindernis', atM: d1M, clearance: scene.clearance };
  for (let i = 1; i < GROUND_SAMPLES; i++) {
    const atM = (distanceM * i) / GROUND_SAMPLES;
    const restM = distanceM - atM;
    const heightM = earthBulgeM(atM, restM) - antennaHeightM;
    const clearance = evaluateFresnelClearance(scene.wavelengthM, atM, restM, heightM);
    if (clearance.clearanceFraction < tightest.clearance.clearanceFraction) {
      tightest = { cause: 'boden', atM, clearance };
    }
  }
  return { ...scene, bulgeM, tightest };
}

/** Urteil in Worten zur engsten Stelle */
export function describeClearance({ cause, clearance }: TightestPoint): {
  title: string;
  text: string;
} {
  const needed = `${formatFixed(clearance.radiusM * FRESNEL_CLEARANCE_FRACTION, 1)} m`;
  const free = `${formatFixed(Math.abs(clearance.clearanceM), 1)} m`;
  const place = cause === 'hindernis' ? 'Am Hindernis' : 'Über dem Boden';
  if (clearance.status === 'blockiert') {
    const what = cause === 'hindernis' ? 'Das Hindernis' : 'Der Erdbuckel';
    return { title: 'Sichtlinie blockiert', text: `${what} ragt ${free} über die Sichtlinie.` };
  }
  return {
    title: clearance.status === 'frei' ? 'Strecke frei' : 'Fresnel-Zone zu eng',
    text: `${place} sind ${free} frei, nötig sind ${needed}.`
  };
}
