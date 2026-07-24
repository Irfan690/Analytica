export function calculateColumnScale(
  column: string,
  isAromatic: boolean,
  isPeptideOrMacromolecule: boolean
): number {
  let colScale = 1.0;
  if (column === 'C8') {
    colScale = 0.65;
  } else if (column === 'polar-embedded') {
    colScale = 0.78;
  } else if (column === 'phenyl-hexyl') {
    colScale = isAromatic ? 1.08 : 0.82;
  } else if (column === 'wide-pore-C18') {
    colScale = isPeptideOrMacromolecule ? 0.80 : 0.45;
  }
  return colScale;
}

export function calculateParticleScale(particle: number): number {
  let particleScale = 1.0;
  if (particle === 1.8) particleScale = 1.15;
  else if (particle === 2.7) particleScale = 1.05;
  else if (particle === 3.5) particleScale = 1.0;
  else if (particle === 5.0) particleScale = 0.88;
  return particleScale;
}

export interface RetentionParams {
  effectiveLogD: number;
  column: string;
  particle: number;
  actualPore: number;
  isAromatic: boolean;
  isPeptideOrMacromolecule: boolean;
  temp: number;
  modifier: string;
  currentPct: number;
  isPhaseCollapseRisk: boolean;
  logp: number | null;
}

export interface RetentionOutput {
  logKw: number;
  S: number;
  logK: number;
  k: number;
}

export function calculateRetentionFactor(params: RetentionParams): RetentionOutput {
  const {
    effectiveLogD,
    column,
    particle,
    actualPore,
    isAromatic,
    isPeptideOrMacromolecule,
    temp,
    modifier,
    currentPct,
    isPhaseCollapseRisk,
    logp
  } = params;

  const colScale = calculateColumnScale(column, isAromatic, isPeptideOrMacromolecule);
  const particleScale = calculateParticleScale(particle);

  let logKw = 0.52 * effectiveLogD * colScale + 0.82 + Math.log10(particleScale);

  if (actualPore === 300) {
    if (!isPeptideOrMacromolecule) {
      logKw -= 0.30;
    }
  } else {
    if (isPeptideOrMacromolecule) {
      logKw -= 0.85;
    }
  }

  logKw -= 0.015 * (temp - 30);
  logKw = Math.min(3.5, Math.max(0.05, logKw));

  let S = modifier === 'methanol' ? 2.4 : 3.2;

  if (modifier === 'methanol') {
    logKw += 0.22;
  }

  let logK = logKw - S * (currentPct / 100);
  let k = Math.pow(10, logK);

  if (isPhaseCollapseRisk && (logp === null || logp < 1.5)) {
    k *= 0.12;
  }

  k = Math.max(0.01, k);

  return { logKw, S, logK, k };
}
