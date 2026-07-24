export function calculateResolution(tr1: number, tr2: number, w1: number, w2: number): number {
  return (2 * (tr2 - tr1)) / (w1 + w2);
}

export function calculateSelectivity(tr1: number, tr2: number, t0: number): number {
  const k1 = Math.max(0.01, (tr1 - t0) / t0);
  const k2 = Math.max(0.01, (tr2 - t0) / t0);
  return k2 / k1;
}
