/**
 * Rechnung und Bewertung der Streckenbilanz aus den Eingaben.
 *
 * P_RX = EIRP − L_Pfad + G_RX − L_RX, Systemreserve = P_RX − S_RX − M_Schwund.
 */

import { EARTH_SPACE_PATH_THRESHOLD_KM } from '$lib/data/constants';
import {
  calculateEarthSpaceAttenuation,
  calculateExtendedPathAttenuation
} from '$lib/utils/atmosphericAttenuation';
import { calculateFSPL } from '$lib/utils/calculations';
import { formatFixed } from '$lib/utils/formatting';
import type { AllConditions } from '$lib/stores/atmosphericParameters.svelte';
import type { ParamValues } from '$lib/utils/urlState.svelte';
import {
  isFreeSpaceModelValid,
  type LINK_BUDGET_PARAMS,
  type LinkBudgetData
} from './linkBudget.svelte';
import type { Verdict } from './CalculatorResult.svelte';

export type LinkInputs = ParamValues<typeof LINK_BUDGET_PARAMS>;

const HZ_PER_GHZ = 1e9;
const M_PER_KM = 1000;

/** Dämpfung durch Gase und Niederschlag in dB; 0, wenn abgeschaltet. */
function atmosphericLossDb(inputs: LinkInputs, conditions: AllConditions): number {
  if (!inputs.atm) return 0;
  const ghz = inputs.f / HZ_PER_GHZ;
  // Erde–Raum: Nur die Troposphäre dämpft, nicht die volle Distanz zum Satelliten.
  const result =
    inputs.path === 'earth-space'
      ? calculateEarthSpaceAttenuation(ghz, conditions, inputs.el)
      : calculateExtendedPathAttenuation(ghz, conditions, inputs.d / M_PER_KM);
  return result.totalAllDb;
}

export function linkBalance(inputs: LinkInputs, conditions: AllConditions): LinkBudgetData {
  const eirpDbm = inputs.pt + inputs.gt - inputs.lt;
  const fsplDb = calculateFSPL(inputs.d, inputs.f);
  const atmosphericDb = atmosphericLossDb(inputs, conditions);
  const totalPathLossDb = fsplDb + atmosphericDb + inputs.misc;
  const receivedPowerDbm = eirpDbm - totalPathLossDb + inputs.gr - inputs.lr;
  const linkMarginDb = receivedPowerDbm - inputs.s;
  const systemMarginDb = linkMarginDb - inputs.fade;
  return {
    txPowerDbm: inputs.pt,
    txAntennaGainDbi: inputs.gt,
    txCableLossDb: inputs.lt,
    eirpDbm,
    fsplDb,
    atmosphericLossDb: atmosphericDb,
    miscLossDb: inputs.misc,
    totalPathLossDb,
    rxAntennaGainDbi: inputs.gr,
    rxCableLossDb: inputs.lr,
    receivedPowerDbm,
    rxSensitivityDbm: inputs.s,
    linkMarginDb,
    fadingMarginDb: inputs.fade,
    systemMarginDb,
    linkViable: systemMarginDb >= 0
  };
}

/** Antwort auf die Frage, ob die Strecke trägt. */
export function linkVerdict(inputs: LinkInputs, balance: LinkBudgetData): Verdict {
  if (!isFreeSpaceModelValid(inputs.d, inputs.f)) {
    return {
      status: 'unklar',
      title: 'Keine Aussage möglich',
      text: 'Die Strecke ist kürzer als eine Wellenlänge.'
    };
  }
  if (balance.linkViable) {
    return {
      status: 'ja',
      title: 'Strecke trägt',
      text: `${formatFixed(balance.systemMarginDb, 1)} dB mehr als nötig`
    };
  }
  const withoutFading = balance.linkMarginDb >= 0 ? ' Ohne Schwund reicht es.' : '';
  return {
    status: 'nein',
    title: 'Strecke trägt nicht',
    text: `Es fehlen ${formatFixed(-balance.systemMarginDb, 1)} dB.${withoutFading}`
  };
}

/** Hinweis, wenn das gewählte Modell nicht zur Strecke passt. */
export function linkNotice(inputs: LinkInputs): string | undefined {
  if (!isFreeSpaceModelValid(inputs.d, inputs.f)) {
    return 'Die Freiraumformel gilt erst im Fernfeld. Bei weniger als einer Wellenlänge Abstand ist das Ergebnis nicht brauchbar.';
  }
  if (!inputs.atm) return undefined;
  const far = inputs.d / M_PER_KM >= EARTH_SPACE_PATH_THRESHOLD_KM;
  if (far && inputs.path === 'terrestrial') {
    return `Ab ${EARTH_SPACE_PATH_THRESHOLD_KM} km passt die Pfadart „Terrestrisch“ nicht: Gerechnet wird die ganze Distanz in Bodenluft.`;
  }
  if (!far && inputs.path === 'earth-space') {
    return `Unter ${EARTH_SPACE_PATH_THRESHOLD_KM} km passt die Pfadart „Erde–Raum“ nicht: Gerechnet wird der Weg durch die ganze Troposphäre.`;
  }
  return undefined;
}
