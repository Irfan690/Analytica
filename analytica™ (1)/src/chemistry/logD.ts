export interface CompoundIonizationInput {
  logp: number | null;
  ionization_type?: string;
  pka: number | null;
}

/**
 * Calculate pH-dependent LogD based on Henderson-Hasselbalch thermodynamic modeling.
 */
export function calculateEffectiveLogD(comp: CompoundIonizationInput, ph: number): number {
  let effectiveLogD = comp.logp !== null ? comp.logp : 1.5;
  if (comp.ionization_type === 'acidic' && comp.pka !== null) {
    effectiveLogD = comp.logp - Math.log10(1 + Math.pow(10, ph - comp.pka));
  } else if (comp.ionization_type === 'basic' && comp.pka !== null) {
    effectiveLogD = comp.logp - Math.log10(1 + Math.pow(10, comp.pka - ph));
  } else if (comp.ionization_type === 'zwitterionic' && comp.pka !== null) {
    effectiveLogD = comp.logp - Math.log10(1 + Math.pow(10, Math.abs(ph - comp.pka)));
  }
  return effectiveLogD;
}
