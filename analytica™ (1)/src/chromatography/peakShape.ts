export interface PeakShapeInput {
  id: number;
  length: number;
  flow: number;
  particle: number;
  actualPore: number;
  temp: number;
  time: number;
  isPeptideOrMacromolecule: boolean;
  comp: {
    ionization_type?: string;
    pka: number | null;
  };
  column: string;
  ph: number;
}

export interface PeakShapeOutput {
  u: number;
  h_reduced: number;
  H: number;
  effN: number;
  w: number;
  tailing: number;
}

export function calculateLinearVelocity(flow: number, id: number): number {
  const area_mm2 = Math.PI * (id / 2) * (id / 2);
  return (flow * 16.667) / area_mm2;
}

export function calculatePlateHeight(params: {
  flow: number;
  id: number;
  particle: number;
  actualPore: number;
  temp: number;
  isPeptideOrMacromolecule: boolean;
}): { u: number; h_reduced: number; H: number } {
  const { flow, id, particle, actualPore, temp, isPeptideOrMacromolecule } = params;
  const u = calculateLinearVelocity(flow, id);

  let h_reduced = 1.5 + 2.0 / u + 0.1 * u * particle;
  if (particle === 2.7) {
    h_reduced *= 0.62;
  }

  if (isPeptideOrMacromolecule) {
    if (actualPore === 100) {
      h_reduced *= 8.0;
    } else {
      h_reduced *= 1.25;
    }
  }

  if (isPeptideOrMacromolecule) {
    if (temp < 40) {
      h_reduced *= (1.0 + 0.045 * (40 - temp));
    }
  } else {
    if (temp < 30) {
      h_reduced *= (1.0 + 0.01 * (30 - temp));
    }
  }

  const H = h_reduced * particle;
  return { u, h_reduced, H };
}

export function calculateEffectivePlates(length: number, H: number): number {
  let effN = (length * 1000) / H;
  return Math.max(100, effN);
}

export function calculatePeakWidth(time: number, effN: number): number {
  return (4.0 * time) / Math.sqrt(effN);
}

export function calculateTailingFactor(params: {
  comp: { ionization_type?: string; pka: number | null };
  ph: number;
  column: string;
  isPeptideOrMacromolecule: boolean;
  actualPore: number;
  temp: number;
}): number {
  const { comp, ph, column, isPeptideOrMacromolecule, actualPore, temp } = params;

  let tailing = 1.05;
  if (comp.ionization_type === 'basic') {
    const pkaVal = comp.pka !== null ? comp.pka : 9.0;
    const protFraction = 1.0 / (1.0 + Math.pow(10, ph - pkaVal));
    const silanolIonizedFraction = 1.0 / (1.0 + Math.pow(10, 4.5 - ph));

    const electroInteraction = protFraction * silanolIonizedFraction;

    let colSilanolFactor = 1.0;
    if (column === 'polar-embedded') colSilanolFactor = 0.12;
    else if (column === 'C8') colSilanolFactor = 0.65;
    else if (column === 'phenyl-hexyl') colSilanolFactor = 0.40;
    else if (column === 'wide-pore-C18') colSilanolFactor = 0.35;

    tailing = 1.05 + 1.20 * electroInteraction * colSilanolFactor;
  } else if (isPeptideOrMacromolecule) {
    if (actualPore === 100) {
      tailing = 2.45;
    } else {
      tailing = 1.18;
    }
  }

  if (isPeptideOrMacromolecule && temp < 40) {
    tailing += 0.015 * (40 - temp);
  }

  return tailing;
}

export function calculatePeakShape(params: PeakShapeInput): PeakShapeOutput {
  const { u, h_reduced, H } = calculatePlateHeight({
    flow: params.flow,
    id: params.id,
    particle: params.particle,
    actualPore: params.actualPore,
    temp: params.temp,
    isPeptideOrMacromolecule: params.isPeptideOrMacromolecule
  });

  const effN = calculateEffectivePlates(params.length, H);
  const w = calculatePeakWidth(params.time, effN);
  const tailing = calculateTailingFactor({
    comp: params.comp,
    ph: params.ph,
    column: params.column,
    isPeptideOrMacromolecule: params.isPeptideOrMacromolecule,
    actualPore: params.actualPore,
    temp: params.temp
  });

  return { u, h_reduced, H, effN, w, tailing };
}
