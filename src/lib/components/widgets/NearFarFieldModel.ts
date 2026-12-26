/**
 * Rechenmodell des Nah-/Fernfeld-Diagramms (Widget `NearFarFieldWidget`).
 *
 * Reine Funktionen ohne DOM-Bezug: die drei Zonengrenzen um eine Antenne, die
 * Bedingungen für das Fernfeld und der Phasenfehler über der Antenne.
 *
 * Modell (Nikolova, McMaster University, Antenna Engineering, Lecture 3;
 * dieselben Zonen bei Balanis, *Antenna Theory*, Abschnitt 2.2.4):
 *  - **reaktives Nahfeld**  R < 0,62·√(D³/λ), Gl. (3.34)
 *  - **strahlendes Nahfeld (Fresnel)**  dazwischen
 *  - **Fernfeld (Fraunhofer)**  R ≥ max(2·D²/λ; 2·λ; 2·D), Gl. (3.53)–(3.55)
 *
 * Für elektrisch **kleine** Antennen (D ≲ λ) läuft 0,62·√(D³/λ) gegen null;
 * dort gilt die klassische Grenze λ/2π (Meinke/Gundlach). Annahme: Als
 * reaktive Grenze wird das Maximum beider Ausdrücke verwendet, damit die
 * Darstellung über den ganzen Reglerbereich stetig bleibt.
 *
 * λ/2π steht in `EmWaveModel.ts`, der Beginn des Fernfelds in
 * `$lib/utils/antennaMath` — beide werden importiert, nicht dupliziert.
 */

import { frequencyToWavelength } from '$lib/utils/calculations';
import { safeDivide } from '$lib/utils/handlers';
import {
  farFieldCondition,
  farFieldDistanceM,
  type FarFieldCondition
} from '$lib/utils/antennaMath';
import { fraunhoferDistanceM, reactiveNearFieldM } from './EmWaveModel';

/** Vorfaktor der reaktiven Grenze nach Balanis: R = 0,62·√(D³/λ). */
export const REACTIVE_FACTOR = 0.62;

/** Grenzen und Vorgabewerte des Zonen-Widgets. */
export const NEAR_FAR_LIMITS = {
  frequencyHz: { min: 1e6, max: 1e11, default: 2.4e9 },
  apertureM: { min: 0.02, max: 10, default: 0.6 },
  distanceM: { min: 0.01, max: 1000, default: 5 }
} as const;

/** Kennungen der drei Zonen. */
export type FieldZone = 'reaktiv' | 'strahlend' | 'fern';

/** Anzeigenamen der Zonen. */
export const ZONE_LABELS: Record<FieldZone, string> = {
  reaktiv: 'reaktives Nahfeld',
  strahlend: 'strahlendes Nahfeld (Fresnel-Zone)',
  fern: 'Fernfeld (Fraunhofer-Zone)'
};

/**
 * Beginn des strahlenden Nahfelds: 0,62·√(D³/λ).
 * Quelle: Balanis, Antenna Theory, Gl. (2-7).
 */
export function radiatingNearFieldStartM(apertureM: number, wavelengthMeters: number): number {
  if (apertureM <= 0 || wavelengthMeters <= 0) return 0;
  return REACTIVE_FACTOR * Math.sqrt(safeDivide(apertureM ** 3, wavelengthMeters, 0));
}

/**
 * Obere Grenze des reaktiven Nahfelds. Für große Aperturen zählt der
 * Balanis-Ausdruck, für elektrisch kleine Antennen λ/2π (siehe Modulkopf).
 */
export function reactiveBoundaryM(apertureM: number, wavelengthMeters: number): number {
  return Math.max(
    reactiveNearFieldM(wavelengthMeters),
    radiatingNearFieldStartM(apertureM, wavelengthMeters)
  );
}

/** Die drei Zonengrenzen einer Antenne in Metern. */
export interface ZoneBoundaries {
  wavelengthM: number;
  /** λ/2π */
  lambdaOverTwoPiM: number;
  /** 0,62·√(D³/λ) */
  radiatingStartM: number;
  /** Obere Grenze des reaktiven Nahfelds (Maximum der beiden vorigen) */
  reactiveEndM: number;
  /** Beginn des Fernfelds: max(2·D²/λ; 2·λ; 2·D) */
  farFieldStartM: number;
  /** Welche der Bedingungen den Beginn des Fernfelds festlegt */
  farFieldCondition: FarFieldCondition;
  /** Apertur in Wellenlängen — sagt, welche Näherung trägt */
  apertureInWavelengths: number;
}

/** Alle Grenzen zu Frequenz und Aperturdurchmesser. */
export function zoneBoundaries(frequencyHz: number, apertureM: number): ZoneBoundaries {
  const wavelengthM = frequencyToWavelength(frequencyHz);
  const lambdaOverTwoPiM = reactiveNearFieldM(wavelengthM);
  const radiatingStartM = radiatingNearFieldStartM(apertureM, wavelengthM);
  const reactiveEndM = Math.max(lambdaOverTwoPiM, radiatingStartM);
  return {
    wavelengthM,
    lambdaOverTwoPiM,
    radiatingStartM,
    reactiveEndM,
    farFieldStartM: farFieldDistanceM(apertureM, wavelengthM),
    farFieldCondition: farFieldCondition(apertureM, wavelengthM),
    apertureInWavelengths: safeDivide(apertureM, wavelengthM, 0)
  };
}

/** In welcher Zone liegt ein Beobachtungspunkt? */
export function zoneAt(distanceM: number, boundaries: ZoneBoundaries): FieldZone {
  if (distanceM < boundaries.reactiveEndM) return 'reaktiv';
  if (distanceM < boundaries.farFieldStartM) return 'strahlend';
  return 'fern';
}

/**
 * Ist die Antenne größer als eine Wellenlänge? Nur dann entscheidet 2·D²/λ
 * über den Beginn des Fernfelds, sonst 2·λ.
 */
export function isElectricallyLarge(boundaries: ZoneBoundaries): boolean {
  return boundaries.apertureInWavelengths > 1;
}

/**
 * Eine der drei Bedingungen für das Fernfeld. Es beginnt erst, wenn alle drei
 * erfüllt sind, also beim größten der drei Werte.
 */
export interface FarFieldRequirement {
  id: 'phase' | 'wellenlaenge' | 'abmessung';
  name: string;
  formula: string;
  distanceM: number;
  /** Diese Bedingung legt den Beginn fest */
  decisive: boolean;
}

/** Die drei Bedingungen mit ihren Abständen (Nikolova, Gl. 3.53–3.55). */
export function farFieldRequirements(
  apertureM: number,
  boundaries: ZoneBoundaries
): FarFieldRequirement[] {
  const { wavelengthM, farFieldCondition: decisive } = boundaries;
  return [
    {
      id: 'phase',
      name: 'Wellenfront fast eben',
      formula: '2·D²/λ',
      distanceM: fraunhoferDistanceM(apertureM, wavelengthM),
      decisive: decisive === 'phase'
    },
    {
      id: 'wellenlaenge',
      name: 'Weit gegen λ',
      formula: '2·λ',
      distanceM: 2 * wavelengthM,
      decisive: decisive === 'wellenlaenge'
    },
    {
      id: 'abmessung',
      name: 'Weit gegen D',
      formula: '2·D',
      distanceM: 2 * apertureM,
      // 2·D ist nie allein der größte Wert: Ab D = λ ist 2·D²/λ größer, darunter 2·λ.
      decisive: false
    }
  ];
}

/**
 * Größter Phasenfehler über der Antenne in Grad: Der Rand liegt um D²/(8·d)
 * weiter weg als die Mitte, das sind 360°·D²/(8·d·λ). Bei d = 2·D²/λ ergibt
 * das 22,5°. Die Näherung gilt nur für d ab etwa 2·D, darunter `null`.
 */
export function aperturePhaseErrorDeg(
  distanceM: number,
  apertureM: number,
  wavelengthMeters: number
): number | null {
  if (distanceM < 2 * apertureM) return null;
  return 360 * safeDivide(apertureM ** 2, 8 * distanceM * wavelengthMeters, 0);
}
