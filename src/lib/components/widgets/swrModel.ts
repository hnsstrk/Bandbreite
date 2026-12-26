/** Stehende Welle auf einer verlustfreien Leitung, ohne DOM. */

/**
 * Betrag der Spannung, bezogen auf die hinlaufende Welle: |1 + Γ·e^(−j·4π·d/λ)|.
 * Γ ist reell und positiv, die Antenne also hochohmiger als die Leitung:
 * Das Maximum liegt an der Antenne, die Minima im Abstand λ/4, 3λ/4 …
 *
 * @param reflection Betrag des Reflexionsfaktors, 0 … 1
 * @param distanceWavelengths Abstand zur Antenne in Wellenlängen
 */
export function standingWaveVoltage(reflection: number, distanceWavelengths: number): number {
  const phase = 4 * Math.PI * distanceWavelengths;
  return Math.sqrt(Math.max(0, 1 + reflection ** 2 + 2 * reflection * Math.cos(phase)));
}
