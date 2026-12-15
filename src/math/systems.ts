export type SystemId = 'lorenz' | 'rossler' | 'aizawa' | 'double_pendulum';

export interface ParamSpec {
  key: string;
  label: string;
  symbol: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
}

export interface SystemConfig {
  id: SystemId;
  name: string;
  subtitle: string;
  equations: string[];
  defaultDt: number;
  stepsPerFrame: number;
  initialState: number[];
  params: Record<string, number>;
  paramSpecs: ParamSpec[];
  cameraDistance: number;
  center: [number, number, number];
  scale: number;
  renormSteps: number;
}

export type ParamMap = Record<string, number>;

export const SYSTEM_CONFIGS: Record<SystemId, SystemConfig> = {
  lorenz: {
    id: 'lorenz',
    name: 'Lorenz Attractor',
    subtitle: 'Atmospheric Convection Chaos (1963)',
    equations: [
      'dx/dt = σ(y - x)',
      'dy/dt = x(ρ - z) - y',
      'dz/dt = xy - βz',
    ],
    defaultDt: 0.005,
    stepsPerFrame: 4,
    initialState: [1.0, 1.0, 1.0],
    params: { sigma: 10, rho: 28, beta: 8 / 3 },
    paramSpecs: [
      { key: 'sigma', label: 'Prandtl σ', symbol: 'σ', min: 1, max: 30, step: 0.1, defaultValue: 10 },
      { key: 'rho', label: 'Rayleigh ρ', symbol: 'ρ', min: 0.5, max: 60, step: 0.5, defaultValue: 28 },
      { key: 'beta', label: 'Aspect β', symbol: 'β', min: 0.5, max: 8, step: 0.05, defaultValue: 2.6667 },
    ],
    cameraDistance: 62,
    center: [0, 0, 25],
    scale: 1.0,
    renormSteps: 20,
  },
  rossler: {
    id: 'rossler',
    name: 'Rössler Attractor',
    subtitle: 'Continuous Spiral Folding Chaos (1976)',
    equations: [
      'dx/dt = -y - z',
      'dy/dt = x + ay',
      'dz/dt = b + z(x - c)',
    ],
    defaultDt: 0.01,
    stepsPerFrame: 6,
    initialState: [0.1, 0.1, 0.1],
    params: { a: 0.2, b: 0.2, c: 5.7 },
    paramSpecs: [
      { key: 'a', label: 'Param a', symbol: 'a', min: 0.05, max: 0.45, step: 0.01, defaultValue: 0.2 },
      { key: 'b', label: 'Param b', symbol: 'b', min: 0.05, max: 1.0, step: 0.01, defaultValue: 0.2 },
      { key: 'c', label: 'Param c', symbol: 'c', min: 1.5, max: 14.0, step: 0.1, defaultValue: 5.7 },
    ],
    cameraDistance: 36,
    center: [0, 0, 5],
    scale: 1.35,
    renormSteps: 25,
  },
  aizawa: {
    id: 'aizawa',
    name: 'Aizawa Attractor',
    subtitle: 'Toroidal Sphere-Tube Strange Attractor',
    equations: [
      'dx/dt = (z - b)x - dy',
      'dy/dt = dx + (z - b)y',
      'dz/dt = c + az - z³/3 - (x² + y²)(1 + ez) + fzx³',
    ],
    defaultDt: 0.01,
    stepsPerFrame: 5,
    initialState: [0.1, 0.0, 0.0],
    params: { a: 0.95, b: 0.7, c: 0.6, d: 3.5, e: 0.25, f: 0.1 },
    paramSpecs: [
      { key: 'a', label: 'Param a', symbol: 'a', min: 0.4, max: 1.4, step: 0.01, defaultValue: 0.95 },
      { key: 'b', label: 'Param b', symbol: 'b', min: 0.2, max: 1.2, step: 0.01, defaultValue: 0.7 },
      { key: 'c', label: 'Param c', symbol: 'c', min: 0.1, max: 1.2, step: 0.01, defaultValue: 0.6 },
      { key: 'd', label: 'Spin d', symbol: 'd', min: 1.0, max: 6.0, step: 0.1, defaultValue: 3.5 },
      { key: 'e', label: 'Param e', symbol: 'e', min: 0.05, max: 0.6, step: 0.01, defaultValue: 0.25 },
      { key: 'f', label: 'Param f', symbol: 'f', min: 0.0, max: 0.4, step: 0.01, defaultValue: 0.1 },
    ],
    cameraDistance: 5.2,
    center: [0, 0, 0.7],
    scale: 1.0,
    renormSteps: 20,
  },
  double_pendulum: {
    id: 'double_pendulum',
    name: 'Double Pendulum',
    subtitle: 'Coupled Lagrangian Phase-Space & Articulated Rig',
    equations: [
      'dθ₁/dt = ω₁,  dθ₂/dt = ω₂',
      'dω₁/dt = [-g(2m₁+m₂)sinθ₁ - m₂g sin(θ₁-2θ₂) - 2sinΔ·m₂(ω₂²L₂+ω₁²L₁cosΔ)] / [L₁(2m₁+m₂-m₂cos2Δ)]',
      'dω₂/dt = [2sinΔ(ω₁²L₁(m₁+m₂) + g(m₁+m₂)cosθ₁ + ω₂²L₂m₂cosΔ)] / [L₂(2m₁+m₂-m₂cos2Δ)]',
    ],
    defaultDt: 0.004,
    stepsPerFrame: 6,
    initialState: [2.05, 2.35, 0.0, 0.0],
    params: { m1: 1.0, m2: 1.0, L1: 1.0, L2: 1.0, g: 9.81 },
    paramSpecs: [
      { key: 'm1', label: 'Mass m₁', symbol: 'm₁', min: 0.3, max: 3.0, step: 0.1, defaultValue: 1.0 },
      { key: 'm2', label: 'Mass m₂', symbol: 'm₂', min: 0.3, max: 3.0, step: 0.1, defaultValue: 1.0 },
      { key: 'L1', label: 'Length L₁', symbol: 'L₁', min: 0.5, max: 2.0, step: 0.05, defaultValue: 1.0 },
      { key: 'L2', label: 'Length L₂', symbol: 'L₂', min: 0.5, max: 2.0, step: 0.05, defaultValue: 1.0 },
      { key: 'g', label: 'Gravity g', symbol: 'g', min: 1.6, max: 20.0, step: 0.1, defaultValue: 9.81 },
    ],
    cameraDistance: 8.5,
    center: [0, 0, 0],
    scale: 1.0,
    renormSteps: 25,
  },
};

export function createDerivative(
  systemId: SystemId,
  params: ParamMap
): (state: readonly number[], t: number) => number[] {
  switch (systemId) {
    case 'lorenz': {
      const sigma = params.sigma ?? 10;
      const rho = params.rho ?? 28;
      const beta = params.beta ?? 8 / 3;
      return (s) => {
        const [x, y, z] = s;
        return [
          sigma * (y - x),
          x * (rho - z) - y,
          x * y - beta * z,
        ];
      };
    }

    case 'rossler': {
      const a = params.a ?? 0.2;
      const b = params.b ?? 0.2;
      const c = params.c ?? 5.7;
      return (s) => {
        const [x, y, z] = s;
        return [
          -y - z,
          x + a * y,
          b + z * (x - c),
        ];
      };
    }

    case 'aizawa': {
      const a = params.a ?? 0.95;
      const b = params.b ?? 0.7;
      const c = params.c ?? 0.6;
      const d = params.d ?? 3.5;
      const e = params.e ?? 0.25;
      const f = params.f ?? 0.1;
      return (s) => {
        const [x, y, z] = s;
        const r2 = x * x + y * y;
        return [
          (z - b) * x - d * y,
          d * x + (z - b) * y,
          c + a * z - (z * z * z) / 3 - r2 * (1 + e * z) + f * z * x * x * x,
        ];
      };
    }

    case 'double_pendulum': {
      const m1 = params.m1 ?? 1.0;
      const m2 = params.m2 ?? 1.0;
      const L1 = params.L1 ?? 1.0;
      const L2 = params.L2 ?? 1.0;
      const g = params.g ?? 9.81;
      return (s) => {
        const [th1, th2, w1, w2] = s;
        const delta = th1 - th2;
        const sinDelta = Math.sin(delta);
        const cosDelta = Math.cos(delta);
        const denomBase = 2 * m1 + m2 - m2 * Math.cos(2 * delta);

        const num1 =
          -g * (2 * m1 + m2) * Math.sin(th1) -
          m2 * g * Math.sin(th1 - 2 * th2) -
          2 * sinDelta * m2 * (w2 * w2 * L2 + w1 * w1 * L1 * cosDelta);

        const num2 =
          2 *
          sinDelta *
          (w1 * w1 * L1 * (m1 + m2) +
            g * (m1 + m2) * Math.cos(th1) +
            w2 * w2 * L2 * m2 * cosDelta);

        return [
          w1,
          w2,
          num1 / (L1 * denomBase),
          num2 / (L2 * denomBase),
        ];
      };
    }
  }
}

export function doublePendulumEnergy(
  state: readonly number[],
  params: ParamMap
): { kinetic: number; potential: number; total: number } {
  const [th1, th2, w1, w2] = state;
  const m1 = params.m1 ?? 1.0;
  const m2 = params.m2 ?? 1.0;
  const L1 = params.L1 ?? 1.0;
  const L2 = params.L2 ?? 1.0;
  const g = params.g ?? 9.81;

  const v1Sq = (L1 * w1) * (L1 * w1);
  const v2Sq =
    v1Sq +
    (L2 * w2) * (L2 * w2) +
    2 * L1 * L2 * w1 * w2 * Math.cos(th1 - th2);

  const kinetic = 0.5 * m1 * v1Sq + 0.5 * m2 * v2Sq;
  const potential = -m1 * g * L1 * Math.cos(th1) - m2 * g * (L1 * Math.cos(th1) + L2 * Math.cos(th2));
  return { kinetic, potential, total: kinetic + potential };
}

export function doublePendulumBobs(
  state: readonly number[],
  params: ParamMap
): { x1: number; y1: number; x2: number; y2: number } {
  const [th1, th2] = state;
  const L1 = params.L1 ?? 1.0;
  const L2 = params.L2 ?? 1.0;
  const x1 = L1 * Math.sin(th1);
  const y1 = -L1 * Math.cos(th1);
  const x2 = x1 + L2 * Math.sin(th2);
  const y2 = y1 - L2 * Math.cos(th2);
  return { x1, y1, x2, y2 };
}

/**
 * Maps a system state vector into 3D coordinates for rendering.
 * For 3D ODEs, returns [x, y, z].
 * For the 4D Double Pendulum, projects (x2, y2, 0.28 * omega2) into 3D phase-spatial coordinates
 * so the bob tip carves a vivid 3D ribbon while keeping spatial intuition.
 */
export function stateTo3D(
  systemId: SystemId,
  state: readonly number[],
  params: ParamMap
): [number, number, number] {
  if (systemId === 'double_pendulum') {
    const bobs = doublePendulumBobs(state, params);
    const w1 = state[2] ?? 0;
    const w2 = state[3] ?? 0;
    return [bobs.x2, bobs.y2, 0.16 * (w1 + 0.6 * w2)];
  }
  return [state[0] ?? 0, state[1] ?? 0, state[2] ?? 0];
}
