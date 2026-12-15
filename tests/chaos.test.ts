import { describe, expect, it } from 'vitest';
import { stepRK4, vecDistance } from '../src/math/rk4.ts';
import {
  createDerivative,
  doublePendulumEnergy,
  SYSTEM_CONFIGS,
} from '../src/math/systems.ts';
import {
  ChaosSimulation,
  estimateBenettinLyapunov,
} from '../src/math/lyapunov.ts';

describe('RK4 Integrator & Chaos Kernels', () => {
  it('integrates dy/dt = -y with 4th-order accuracy', () => {
    const f = (s: readonly number[]) => [-s[0]];
    let y = [1.0];
    const dt = 0.01;
    for (let i = 0; i < 100; i++) {
      y = stepRK4(f, y, dt, i * dt);
    }
    const exact = Math.exp(-1.0);
    expect(Math.abs(y[0] - exact)).toBeLessThan(1e-10);
  });

  it('conserves Double Pendulum mechanical energy |ΔE/E0| < 1e-4 over 1000 RK4 steps at dt=0.004', () => {
    const params = { ...SYSTEM_CONFIGS.double_pendulum.params };
    const deriv = createDerivative('double_pendulum', params);
    let state = [2.05, 2.35, 0.0, 0.0];
    const e0 = doublePendulumEnergy(state, params).total;
    const dt = 0.004;

    let maxRelErr = 0;
    for (let i = 0; i < 1000; i++) {
      state = stepRK4(deriv, state, dt, i * dt);
      const e = doublePendulumEnergy(state, params).total;
      const relErr = Math.abs(e - e0) / Math.abs(e0);
      if (relErr > maxRelErr) maxRelErr = relErr;
    }

    expect(maxRelErr).toBeLessThan(1e-4);
  });

  it('keeps Lorenz, Rössler, and Aizawa attractors bounded and finite', () => {
    for (const id of ['lorenz', 'rossler', 'aizawa'] as const) {
      const cfg = SYSTEM_CONFIGS[id];
      const deriv = createDerivative(id, cfg.params);
      let s = [...cfg.initialState];
      for (let i = 0; i < 2000; i++) {
        s = stepRK4(deriv, s, cfg.defaultDt, i * cfg.defaultDt);
      }
      for (const v of s) {
        expect(Number.isFinite(v)).toBe(true);
        expect(Math.abs(v)).toBeLessThan(100);
      }
    }
  });

  it('exhibits butterfly-effect exponential divergence from δ0 = 1e-6 on Lorenz', () => {
    const sim = new ChaosSimulation('lorenz', { delta0: 1e-6 });
    const initialSnap = sim.getSnapshot();
    expect(initialSnap.delta).toBeCloseTo(1e-6, 12);

    // Advance t = 25s (5000 steps) then t = 37.5s (7500 total steps at dt=0.005)
    const midSnap = sim.step(5000);
    expect(midSnap.delta).toBeGreaterThan(1e-2);
    expect(midSnap.lnRatio).toBeGreaterThan(9);

    const snap = sim.step(2500);
    expect(snap.delta).toBeGreaterThan(1.0);
    expect(snap.lnRatio).toBeGreaterThan(13);
    expect(vecDistance(sim.primary, sim.twin)).toBeCloseTo(snap.delta, 10);
  });

  it('computes positive Benettin λ_max for chaotic Lorenz and negative λ_max for damped fixed-point Lorenz', () => {
    const chaoticLambda = estimateBenettinLyapunov('lorenz', { sigma: 10, rho: 28, beta: 8 / 3 }, {
      steps: 6000,
      warmupSteps: 1000,
    });
    expect(chaoticLambda).toBeGreaterThan(0.6);
    expect(chaoticLambda).toBeLessThan(1.3);

    const stableLambda = estimateBenettinLyapunov('lorenz', { sigma: 10, rho: 0.5, beta: 8 / 3 }, {
      steps: 2000,
      warmupSteps: 400,
    });
    expect(stableLambda).toBeLessThan(0);
  });

  it('estimates positive finite-time λ_max for Rössler and Double Pendulum chaotic regimes', () => {
    const rosslerLambda = estimateBenettinLyapunov('rossler', SYSTEM_CONFIGS.rossler.params, {
      steps: 6000,
      warmupSteps: 1000,
    });
    expect(rosslerLambda).toBeGreaterThan(0.02);

    const dpLambda = estimateBenettinLyapunov('double_pendulum', SYSTEM_CONFIGS.double_pendulum.params, {
      steps: 4000,
      warmupSteps: 200,
    });
    expect(dpLambda).toBeGreaterThan(0.1);
  });
});
