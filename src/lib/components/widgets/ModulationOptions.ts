/**
 * Bedienvorgaben des Modulationslabors: Auswahlliste der Verfahren und die
 * Grenzen der Schieberegler. Ausgelagert, damit die Komponente unter der
 * 300-Zeilen-Grenze bleibt und die Werte an einer Stelle stehen.
 */
import { formatFixed } from '$lib/utils/formatting';
import type { LabKind } from './ModulationLabModel';

export interface ModulationChoice {
  id: LabKind;
  label: string;
  /** Einzeiler, der das Verfahren erklärt */
  hint: string;
}

export const MODULATION_CHOICES: ModulationChoice[] = [
  { id: 'am', label: 'AM', hint: 'Die Amplitude des Trägers folgt der Nachricht.' },
  {
    id: 'fm',
    label: 'FM',
    hint: 'Die Augenblicksfrequenz folgt der Nachricht, die Amplitude bleibt konstant.'
  },
  {
    id: 'pm',
    label: 'PM',
    hint: 'Die Phasenlage folgt der Nachricht — nahe verwandt mit der Frequenzmodulation.'
  },
  { id: 'ask', label: 'ASK', hint: 'Der Träger wird im Takt der Bits ein- und ausgeschaltet.' },
  { id: 'fsk', label: 'FSK', hint: 'Null und Eins werden auf zwei Frequenzen abgebildet.' },
  { id: 'bpsk', label: 'BPSK', hint: 'Jeder Bitwechsel dreht die Phase um 180 Grad.' },
  { id: 'qpsk', label: 'QPSK', hint: 'Vier Phasenlagen tragen je zwei Bit.' },
  { id: 'psk8', label: '8-PSK', hint: 'Acht Phasenlagen gleicher Amplitude tragen je drei Bit.' },
  {
    id: 'qam16',
    label: '16-QAM',
    hint: 'Amplitude und Phase zusammen: 16 Symbole mit je vier Bit.'
  },
  {
    id: 'qam64',
    label: '64-QAM',
    hint: '64 Symbole mit je sechs Bit. Sie liegen dicht, schon wenig Rauschen führt zu Fehlern.'
  }
];

/** Untere Grenze der Nachrichtenfrequenz in Hertz. */
export const MESSAGE_MIN_HZ = 500;
/** Obere Grenze der Nachrichtenfrequenz in Hertz. */
export const MESSAGE_MAX_HZ = 15_000;
/** Kleinstes zulässiges Verhältnis Träger zu Nachricht. */
export const MIN_CARRIER_RATIO = 3;
/** Größtes darstellbares Verhältnis Träger zu Nachricht. */
export const MAX_CARRIER_RATIO = 24;
/** Höchster einstellbarer Modulationsgrad. */
export const DEPTH_MAX = 1.5;
/** Grenzen des Frequenzhubs in Hertz. */
export const DEVIATION_MIN_HZ = 500;
export const DEVIATION_MAX_HZ = 120_000;
/**
 * Größter Hub zu einer Trägerfrequenz. Die Augenblicksfrequenz f_c − Δf darf
 * nicht negativ werden, sonst ist es keine Frequenzmodulation mehr.
 */
export function maxDeviationHz(carrierHz: number): number {
  return Math.min(DEVIATION_MAX_HZ, Math.max(DEVIATION_MIN_HZ, carrierHz - DEVIATION_MIN_HZ));
}
/** Höchster Phasenhub im Bogenmaß. */
export const PHASE_MAX_RAD = 4;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** Fehlerrate als Zehnerpotenz: 0,0012 → „1,2·10⁻³". */
export function formatRate(rate: number): string {
  if (!(rate > 0)) return '0';
  const [mantissa, exponent] = rate.toExponential(1).split('e');
  const power = Math.abs(Number(exponent));
  if (power === 0) return formatFixed(rate, 1);
  const digits = [...String(power)].map((digit) => SUPERSCRIPT[Number(digit)]).join('');
  return `${formatFixed(Number(mantissa), 1)}·10${rate < 1 ? '⁻' : ''}${digits}`;
}

/** Symbolrate in Baud: 3000 → „3,0 kBd". */
export const formatSymbolRate = (baud: number): string => `${formatFixed(baud / 1000, 1)} kBd`;

/** Grenzen und Schritt des Störabstands in dB. */
export const SNR_RANGE_DB = [0, 40] as const;
export const SNR_STEP_DB = 0.5;
/** Größte Zeitspanne: Nachrichtenperioden (analog) bzw. Symbole (digital). */
export const MESSAGE_PERIODS = 2.5;
export const VISIBLE_SYMBOLS = 7;
/** Breite einer Trägerschwingung in px, unter der sie zur Fläche verschwimmt. */
export const MIN_CYCLE_PX = 7;
/** Stützstellen je Trägerperiode. */
export const SAMPLES_PER_CARRIER_CYCLE = 24;
/** Grenzen der Stützstellenzahl. */
export const MIN_SAMPLES = 600;
export const MAX_SAMPLES = 3600;
/** Dauer eines Durchlaufs des Zeitpunkts beim Abspielen in ms */
export const SWEEP_MS = 12_000;
/** Anfangs gewählter Zeitpunkt in Perioden bzw. Symbolen: Scheitel der AM, zweites Symbol */
export const START_UNITS = 1.25;
