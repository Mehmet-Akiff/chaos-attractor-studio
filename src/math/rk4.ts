export type DerivativeFn = (state: readonly number[], t: number) => number[];

/**
 * Classical 4th-order Runge-Kutta integrator for an arbitrary-dimensional ODE system.
 * Pure, side-effect-free vector step: dy/dt = f(y, t).
 */
export function stepRK4(
  f: DerivativeFn,
  state: readonly number[],
  dt: number,
  t = 0
): number[] {
  const n = state.length;
  const k1 = f(state, t);

  const s2 = new Array<number>(n);
  const halfDt = 0.5 * dt;
  for (let i = 0; i < n; i++) {
    s2[i] = state[i] + halfDt * k1[i];
  }
  const k2 = f(s2, t + halfDt);

  const s3 = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    s3[i] = state[i] + halfDt * k2[i];
  }
  const k3 = f(s3, t + halfDt);

  const s4 = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    s4[i] = state[i] + dt * k3[i];
  }
  const k4 = f(s4, t + dt);

  const next = new Array<number>(n);
  const sixthDt = dt / 6;
  for (let i = 0; i < n; i++) {
    next[i] = state[i] + sixthDt * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  }
  return next;
}

export function vecNorm(v: readonly number[]): number {
  let sum = 0;
  for (let i = 0; i < v.length; i++) {
    sum += v[i] * v[i];
  }
  return Math.sqrt(sum);
}

export function vecDistance(a: readonly number[], b: readonly number[]): number {
  let sum = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}
