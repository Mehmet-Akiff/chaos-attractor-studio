import { describe, expect, it } from 'vitest';
import { stepRK4, vecDistance } from '../src/math/rk4.ts';
import {
  createDerivative,
  doublePendulumEnergy,
  stateTo3D,
  SYSTEM_CONFIGS,
} from '../src/math/systems.ts';
import { ChaosSimulation, estimateBenettinLyapunov } from '../src/math/lyapunov.ts';

describe('chaos-attractor-studio black-box acceptance tests', () => {
  it('imports pure TS math kernels without DOM and verifies 4th-order RK4 convergence', () => {
    expect(typeof document).toBe('undefined');

    // Harmonic oscillator: x'' = -x => [x, v]' = [v, -x]
    const osc = (s: readonly number[]) => [s[1], -s[0]];
    const runOsc = (dt: number, totalT: number) => {
      let y = [1, 0];
      const steps = Math.round(totalT / dt);
      for (let i = 0; i < steps; i++) {
        y = stepRK4(osc, y, dt, i * dt);
      }
      return Math.hypot(y[0] - Math.cos(totalT), y[1] + Math.sin(totalT));
    };

    const errCoarse = runOsc(0.1, 2.0);
    const errFine = runOsc(0.05, 2.0);
    // 4th-order error scales by ~2^4 = 16 when dt halves
    expect(errCoarse / errFine).toBeGreaterThan(14);
  });

  it('conserves Double Pendulum mechanical energy |ΔE/E0| < 1e-4 over 1000 RK4 steps across regimes', () => {
    const params = { ...SYSTEM_CONFIGS.double_pendulum.params };
    const deriv = createDerivative('double_pendulum', params);
    const dt = 0.004;

    for (const init of [
      [1.2, -0.9, 0.5, -0.3],
      [2.05, 2.35, 0.0, 0.0],
    ]) {
      let state = [...init];
      const e0 = doublePendulumEnergy(state, params).total;
      let maxRelErr = 0;
      for (let i = 0; i < 1000; i++) {
        state = stepRK4(deriv, state, dt, i * dt);
        const e = doublePendulumEnergy(state, params).total;
        const relErr = Math.abs(e - e0) / Math.max(Math.abs(e0), 1e-12);
        if (relErr > maxRelErr) maxRelErr = relErr;
      }
      expect(maxRelErr).toBeLessThan(1e-4);
    }
  });

  it('tracks butterfly-effect twin separation, Lyapunov history, and 3D projection for all systems', () => {
    const sim = new ChaosSimulation('lorenz', { delta0: 1e-6 });
    expect(vecDistance(sim.primary, sim.twin)).toBeCloseTo(1e-6, 12);

    const snap1 = sim.step(2000);
    const snap2 = sim.step(4000);
    expect(snap2.delta).toBeGreaterThan(snap1.delta);
    expect(snap2.lnRatio).toBeCloseTo(Math.log(Math.max(snap2.delta, 1e-18) / 1e-6), 10);
    expect(sim.history.length).toBeGreaterThanOrEqual(2);

    sim.resetTwin();
    expect(vecDistance(sim.primary, sim.twin)).toBeCloseTo(1e-6, 12);

    for (const id of ['lorenz', 'rossler', 'aizawa', 'double_pendulum'] as const) {
      const cfg = SYSTEM_CONFIGS[id];
      const p3 = stateTo3D(id, cfg.initialState, cfg.params);
      expect(p3).toHaveLength(3);
      expect(p3.every((v) => Number.isFinite(v))).toBe(true);
    }

    const lam = estimateBenettinLyapunov('lorenz', SYSTEM_CONFIGS.lorenz.params, {
      steps: 4000,
      warmupSteps: 500,
    });
    expect(lam).toBeGreaterThan(0.5);
  });
});
