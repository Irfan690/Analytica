export function calculateDeadVolumeAndDeadTime(params: {
  id: number;
  length: number;
  flow: number;
  particle: number;
  pore: number;
  column: string;
  dwell?: number;
}): {
  actualPore: number;
  epsilon_t: number;
  radius_cm: number;
  length_cm: number;
  colVolume: number;
  t0: number;
  dwellDelay: number;
} {
  const { id, length, flow, particle, pore, column, dwell = 0.8 } = params;

  const actualPore = (column === 'wide-pore-C18' || pore === 300) ? 300 : 100;

  let epsilon_t = 0.65;
  if (particle === 2.7) epsilon_t = 0.55;
  if (actualPore === 300) epsilon_t = 0.68;

  const radius_cm = id / 20;
  const length_cm = length / 10;
  const colVolume = Math.PI * radius_cm * radius_cm * length_cm * epsilon_t;
  const t0 = colVolume / flow;
  const dwellDelay = dwell / flow;

  return { actualPore, epsilon_t, radius_cm, length_cm, colVolume, t0, dwellDelay };
}

export function calculateBackpressure(params: {
  id: number;
  length: number;
  flow: number;
  particle: number;
  temp?: number;
  viscosityModel?: 'standard' | 'dev_baseline';
  elution?: string;
  pct?: number;
  gradStart?: number;
  gradEnd?: number;
  modifier?: string;
}): number {
  const {
    id,
    length,
    flow,
    particle,
    temp = 30,
    viscosityModel = 'standard',
    elution = 'isocratic',
    pct = 30,
    gradStart = 10,
    gradEnd = 80,
    modifier = 'acetonitrile'
  } = params;

  const length_cm = length / 10;
  const avgPct = elution === 'isocratic' ? pct : (gradStart + gradEnd) / 2;

  let viscosity = 0.8;
  if (viscosityModel === 'dev_baseline') {
    viscosity = 0.9 - 0.004 * avgPct;
    if (modifier === 'methanol') {
      viscosity = avgPct > 50 ? 1.6 - 0.008 * (avgPct - 50) : 1.0 + 0.006 * avgPct;
    }
  } else {
    if (modifier === 'methanol') {
      viscosity = 0.9 + 0.03 * avgPct - 0.0003 * avgPct * avgPct;
    } else {
      viscosity = 0.9 - 0.004 * avgPct;
    }
  }
  viscosity = Math.max(0.35, viscosity);

  const phi = particle === 2.7 ? 500 : 650;
  let pressure = (phi * viscosity * length_cm * flow) / (id * id * particle * particle);
  pressure *= (1.0 - 0.012 * (temp - 25));
  return Math.max(10, Math.round(pressure));
}
