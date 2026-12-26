/**
 * Strahlen einer Raumwelle über gekrümmter Erde (Spiegelmodell) und ihre
 * Zeichengeometrie.
 *
 * Ein Strahl läuft gerade bis zur ersten Schicht, die ihn zurückwirft. Das tut
 * sie, wenn f · cos φ höchstens ihre kritische Frequenz ist (Sekantengesetz);
 * φ ist der Einfallswinkel in der Höhe der Schicht.
 * Quelle: Davies, Ionospheric Radio, §6 — dieselbe Rechnung wie
 * `calculateSkipDistance` und `calculateSkipDistanceForFrequency`.
 *
 * Unter der LUF seiner Sprungweite (ITU-R P.533) endet ein Strahl in der D-Schicht.
 */
import { EARTH_RADIUS_KM } from '$lib/data/propagation';
import { IONOSPHERE_PARAMETERS } from '$lib/data/constants';
import {
  lowestUsableFrequencyMHz,
  NOON_COS_ZENITH,
  sunspotNumberFromFlux
} from '$lib/utils/lowestUsableFrequency';
import { clamp } from '$lib/utils/handlers';
import {
  criticalFrequency,
  E_LAYER_HEIGHT_KM,
  F1_LAYER_HEIGHT_KM,
  NOON_FOE_MHZ,
  NOON_FOF1_MHZ
} from './ionosphericData';

const DEG = Math.PI / 180;

/** Höhe, in der ein absorbierter Strahl endet: Mitte der D-Schicht in km */
export const ABSORPTION_HEIGHT_KM = 75;

/**
 * Kritische Frequenz einer sporadischen E-Schicht in MHz.
 * Annahme: 10 MHz, eine kräftige Sommerwolke; ITU-R P.534 beschreibt foEs nur
 * über Auftretenswahrscheinlichkeiten.
 */
export const SPORADIC_E_CRITICAL_MHZ = 10;

export interface ReflectingLayer {
  id: string;
  name: string;
  heightKm: number;
  criticalMHz: number;
}

export interface IonosphereState {
  solarFlux: number;
  isNight: boolean;
  sporadicE: boolean;
}

/** Reflektierende Schichten von unten nach oben; nachts bleibt nur F2. */
export function reflectingLayers({
  solarFlux,
  isNight,
  sporadicE
}: IonosphereState): ReflectingLayer[] {
  const foF2 = criticalFrequency(solarFlux, isNight);
  const layers: ReflectingLayer[] = [];
  if (sporadicE) {
    layers.push({
      id: 'es',
      name: 'sporadische E',
      heightKm: E_LAYER_HEIGHT_KM,
      criticalMHz: SPORADIC_E_CRITICAL_MHZ
    });
  } else if (!isNight) {
    layers.push({
      id: 'e',
      name: 'E',
      heightKm: E_LAYER_HEIGHT_KM,
      criticalMHz: Math.min(NOON_FOE_MHZ, foF2)
    });
  }
  if (!isNight) {
    layers.push({
      id: 'f1',
      name: 'F1',
      heightKm: F1_LAYER_HEIGHT_KM,
      criticalMHz: Math.min(NOON_FOF1_MHZ, foF2)
    });
  }
  layers.push({
    id: 'f2',
    name: 'F2',
    heightKm: IONOSPHERE_PARAMETERS.typicalF2HeightKm,
    criticalMHz: foF2
  });
  return layers;
}

/** Bodenentfernung in km, über der ein gerader Strahl die Höhe h erreicht. */
export function groundDistanceAtHeightKm(elevationDeg: number, heightKm: number): number {
  const theta = elevationDeg * DEG;
  const cosCentral = clamp(
    (EARTH_RADIUS_KM / (EARTH_RADIUS_KM + heightKm)) * Math.cos(theta),
    -1,
    1
  );
  return EARTH_RADIUS_KM * (Math.acos(cosCentral) - theta);
}

export type RayOutcome = 'reflektiert' | 'durchgehend' | 'absorbiert';

export interface Ray {
  elevationDeg: number;
  outcome: RayOutcome;
  /** Schicht, die den Strahl zurückwirft; sonst `null` */
  layer: ReflectingLayer | null;
  /** Sprungweite in km; `null` ohne Rückkehr zum Boden */
  landingKm: number | null;
}

/** Verfolgt einen Strahl bis zur Reflexion, zur Absorption oder ins All. */
export function traceRay(elevationDeg: number, frequencyMHz: number, state: IonosphereState): Ray {
  const cosTheta = Math.cos(elevationDeg * DEG);
  const layer =
    reflectingLayers(state).find(({ heightKm, criticalMHz }) => {
      const sinPhi = (EARTH_RADIUS_KM * cosTheta) / (EARTH_RADIUS_KM + heightKm);
      return frequencyMHz * Math.sqrt(1 - sinPhi * sinPhi) <= criticalMHz;
    }) ?? null;
  if (!layer) return { elevationDeg, outcome: 'durchgehend', layer, landingKm: null };

  const landingKm = 2 * groundDistanceAtHeightKm(elevationDeg, layer.heightKm);
  const luf = lowestUsableFrequencyMHz({
    distanceKm: landingKm,
    cosZenith: state.isNight ? 0 : NOON_COS_ZENITH,
    sunspotNumber: sunspotNumberFromFlux(state.solarFlux)
  });
  if (frequencyMHz < luf) {
    return { elevationDeg, outcome: 'absorbiert', layer: null, landingKm: null };
  }
  return { elevationDeg, outcome: 'reflektiert', layer, landingKm };
}

/** Kürzeste und weiteste Entfernung, die ein einziger Sprung erreicht; `null` ohne Rückkehr. */
export function landingRangeKm(
  frequencyMHz: number,
  state: IonosphereState
): { minKm: number; maxKm: number } | null {
  let minKm = Infinity;
  let maxKm = 0;
  for (let elevation = 0.5; elevation <= 90; elevation += 0.5) {
    const { landingKm } = traceRay(elevation, frequencyMHz, state);
    if (landingKm === null) continue;
    minKm = Math.min(minKm, landingKm);
    maxKm = Math.max(maxKm, landingKm);
  }
  return maxKm > 0 ? { minKm, maxKm } : null;
}

// ============================================================================
// Zeichengeometrie
// ============================================================================

export interface EarthView {
  /** Bildpunkt über einer Bodenentfernung ab dem Sender und einer Höhe, beide in km */
  point: (distanceKm: number, heightKm: number) => { x: number; y: number };
  /** So viel stärker sind Höhen gezeichnet als Entfernungen */
  exaggeration: number;
}

export interface EarthViewBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * Erdausschnitt von 0 bis `spanKm`, darüber `topKm` Höhe. Waagerecht und
 * senkrecht gilt je ein fester Maßstab: Gerade Strahlen bleiben dadurch gerade
 * und berühren die Erde, wo sie es wirklich tun.
 */
export function earthView(box: EarthViewBox, spanKm: number, topKm: number): EarthView {
  const half = spanKm / 2 / EARTH_RADIUS_KM;
  const edgeKm = EARTH_RADIUS_KM * Math.cos(half);
  const scaleX = (box.right - box.left) / (2 * EARTH_RADIUS_KM * Math.sin(half));
  const scaleY = (box.bottom - box.top) / (EARTH_RADIUS_KM + topKm - edgeKm);
  return {
    point(distanceKm, heightKm) {
      const angle = distanceKm / EARTH_RADIUS_KM - half;
      const radius = EARTH_RADIUS_KM + heightKm;
      return {
        x: (box.left + box.right) / 2 + radius * Math.sin(angle) * scaleX,
        y: box.bottom - (radius * Math.cos(angle) - edgeKm) * scaleY
      };
    },
    exaggeration: scaleY / scaleX
  };
}

function pathThrough(view: EarthView, points: readonly (readonly [number, number])[]): string {
  return points
    .map(([atKm, heightKm], i) => {
      const { x, y } = view.point(atKm, heightKm);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join('');
}

/** SVG-Pfad in gleicher Höhe über dem Boden. */
export function arcPath(
  view: EarthView,
  fromKm: number,
  toKm: number,
  heightKm: number,
  steps = 48
): string {
  return pathThrough(
    view,
    Array.from({ length: steps + 1 }, (_, i) => [fromKm + ((toKm - fromKm) * i) / steps, heightKm])
  );
}

/** SVG-Pfad eines Strahls; ohne Rückkehr endet er in der D-Schicht oder am oberen Rand. */
export function rayPath(view: EarthView, ray: Ray, topKm: number): string {
  if (ray.layer && ray.landingKm !== null) {
    return pathThrough(view, [
      [0, 0],
      [ray.landingKm / 2, ray.layer.heightKm],
      [ray.landingKm, 0]
    ]);
  }
  const endKm = ray.outcome === 'absorbiert' ? ABSORPTION_HEIGHT_KM : topKm;
  return pathThrough(view, [
    [0, 0],
    [groundDistanceAtHeightKm(ray.elevationDeg, endKm), endKm]
  ]);
}
