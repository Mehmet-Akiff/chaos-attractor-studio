import { stepRK4, vecDistance, vecNorm } from './rk4.ts';
import {
  createDerivative,
  doublePendulumEnergy,
  stateTo3D,
  SYSTEM_CONFIGS,
  type ParamMap,
  type SystemId,
} from './systems.ts';

export interface TrajectoryPoint {
  pos: [number, number, number];
  speed: number;
}

export interface LyapunovSample {
  t: number;
  delta: number;
  lnRatio: number;
  lambdaMax: number;
}

export interface SimulationStateSnapshot {
  t: number;
  stepCount: number;
  delta: number;
  lnRatio: number;
  lambdaMax: number;
  primarySpeed: number;
  energyDriftRatio: number | null;
}

export class ChaosSimulation {
  readonly systemId: SystemId;
  params: ParamMap;
  dt: number;
  delta0: number;
  maxTrailLength: number;
  maxHistoryLength: number;
  renormSteps: number;

  t = 0;
  stepCount = 0;
  primary: number[];
  twin: number[];
  shadow: number[];

  primaryTrail: TrajectoryPoint[] = [];
  twinTrail: TrajectoryPoint[] = [];
  history: LyapunovSample[] = [];

  private benettinLogSum = 0;
  private benettinTime = 0;
  private stepsSinceRenorm = 0;
  private initialEnergy: number | null = null;

  constructor(
    systemId: SystemId,
    options?: {
      params?: ParamMap;
      dt?: number;
      delta0?: number;
      initialState?: number[];
      maxTrailLength?: number;
      maxHistoryLength?: number;
      renormSteps?: number;
    }
  ) {
    const cfg = SYSTEM_CONFIGS[systemId];
    this.systemId = systemId;
    this.params = { ...cfg.params, ...(options?.params ?? {}) };
    this.dt = options?.dt ?? cfg.defaultDt;
    this.delta0 = options?.delta0 ?? 1e-6;
    this.maxTrailLength = options?.maxTrailLength ?? 1800;
    this.maxHistoryLength = options?.maxHistoryLength ?? 480;
    this.renormSteps = options?.renormSteps ?? cfg.renormSteps;

    const base = [...(options?.initialState ?? cfg.initialState)];
    this.primary = [...base];
    this.twin = [...base];
    this.twin[0] += this.delta0;
    this.shadow = [...base];
    this.shadow[0] += this.delta0;

    if (systemId === 'double_pendulum') {
      this.initialEnergy = doublePendulumEnergy(this.primary, this.params).total;
    }

    this.recordPoint();
  }

  resetTwin(): void {
    this.twin = [...this.primary];
    this.twin[0] += this.delta0;
    this.twinTrail = [];
    this.shadow = [...this.primary];
    this.shadow[0] += this.delta0;
    this.benettinLogSum = 0;
    this.benettinTime = 0;
    this.stepsSinceRenorm = 0;
    this.history = [];
    this.recordPoint(false);
  }

  private recordPoint(pushPrimary = true): void {
    const deriv = createDerivative(this.systemId, this.params);
    const speed = vecNorm(deriv(this.primary, this.t));
    if (pushPrimary) {
      this.primaryTrail.push({
        pos: stateTo3D(this.systemId, this.primary, this.params),
        speed,
      });
      if (this.primaryTrail.length > this.maxTrailLength) {
        this.primaryTrail.shift();
      }
    }

    const twinSpeed = vecNorm(deriv(this.twin, this.t));
    this.twinTrail.push({
      pos: stateTo3D(this.systemId, this.twin, this.params),
      speed: twinSpeed,
    });
    if (this.twinTrail.length > this.maxTrailLength) {
      this.twinTrail.shift();
    }
  }

  step(count = 1): SimulationStateSnapshot {
    const deriv = createDerivative(this.systemId, this.params);

    for (let i = 0; i < count; i++) {
      this.primary = stepRK4(deriv, this.primary, this.dt, this.t);
      this.twin = stepRK4(deriv, this.twin, this.dt, this.t);
      this.shadow = stepRK4(deriv, this.shadow, this.dt, this.t);
      this.t += this.dt;
      this.stepCount += 1;
      this.stepsSinceRenorm += 1;

      if (this.stepsSinceRenorm >= this.renormSteps) {
        const dist = vecDistance(this.shadow, this.primary);
        const safeDist = Math.max(dist, 1e-18);
        this.benettinLogSum += Math.log(safeDist / this.delta0);
        this.benettinTime += this.stepsSinceRenorm * this.dt;

        // Rescale shadow perturbation back onto the sphere of radius delta0 around primary
        const scale = this.delta0 / safeDist;
        for (let d = 0; d < this.shadow.length; d++) {
          this.shadow[d] = this.primary[d] + (this.shadow[d] - this.primary[d]) * scale;
        }
        this.stepsSinceRenorm = 0;
      }

      this.recordPoint();
    }

    const delta = vecDistance(this.primary, this.twin);
    const lnRatio = Math.log(Math.max(delta, 1e-18) / this.delta0);
    const lambdaMax = this.benettinTime > 0 ? this.benettinLogSum / this.benettinTime : 0;

    this.history.push({ t: this.t, delta, lnRatio, lambdaMax });
    if (this.history.length > this.maxHistoryLength) {
      this.history.shift();
    }

    const primarySpeed = vecNorm(deriv(this.primary, this.t));
    let energyDriftRatio: number | null = null;
    if (this.systemId === 'double_pendulum' && this.initialEnergy !== null) {
      const currentEnergy = doublePendulumEnergy(this.primary, this.params).total;
      energyDriftRatio = Math.abs(currentEnergy - this.initialEnergy) / Math.max(Math.abs(this.initialEnergy), 1e-12);
    }

    return {
      t: this.t,
      stepCount: this.stepCount,
      delta,
      lnRatio,
      lambdaMax,
      primarySpeed,
      energyDriftRatio,
    };
  }

  getSnapshot(): SimulationStateSnapshot {
    const deriv = createDerivative(this.systemId, this.params);
    const delta = vecDistance(this.primary, this.twin);
    const lnRatio = Math.log(Math.max(delta, 1e-18) / this.delta0);
    const lambdaMax = this.benettinTime > 0 ? this.benettinLogSum / this.benettinTime : 0;
    const primarySpeed = vecNorm(deriv(this.primary, this.t));
    let energyDriftRatio: number | null = null;
    if (this.systemId === 'double_pendulum' && this.initialEnergy !== null) {
      const currentEnergy = doublePendulumEnergy(this.primary, this.params).total;
      energyDriftRatio = Math.abs(currentEnergy - this.initialEnergy) / Math.max(Math.abs(this.initialEnergy), 1e-12);
    }
    return {
      t: this.t,
      stepCount: this.stepCount,
      delta,
      lnRatio,
      lambdaMax,
      primarySpeed,
      energyDriftRatio,
    };
  }
}

/**
 * Pure utility for offline Benettin maximal Lyapunov exponent estimation over N steps.
 */
export function estimateBenettinLyapunov(
  systemId: SystemId,
  params: ParamMap,
  options?: {
    dt?: number;
    steps?: number;
    warmupSteps?: number;
    renormSteps?: number;
    delta0?: number;
    initialState?: number[];
  }
): number {
  const cfg = SYSTEM_CONFIGS[systemId];
  const dt = options?.dt ?? cfg.defaultDt;
  const steps = options?.steps ?? 4000;
  const warmupSteps = options?.warmupSteps ?? 500;
  const renormSteps = options?.renormSteps ?? cfg.renormSteps;
  const delta0 = options?.delta0 ?? 1e-6;
  const deriv = createDerivative(systemId, params);

  let y = [...(options?.initialState ?? cfg.initialState)];
  for (let i = 0; i < warmupSteps; i++) {
    y = stepRK4(deriv, y, dt, i * dt);
  }

  let shadow = [...y];
  shadow[0] += delta0;
  let logSum = 0;
  let totalTime = 0;

  for (let i = 0; i < steps; i++) {
    const t = (warmupSteps + i) * dt;
    y = stepRK4(deriv, y, dt, t);
    shadow = stepRK4(deriv, shadow, dt, t);

    if ((i + 1) % renormSteps === 0) {
      const d = Math.max(vecDistance(shadow, y), 1e-18);
      logSum += Math.log(d / delta0);
      totalTime += renormSteps * dt;
      const scale = delta0 / d;
      for (let k = 0; k < shadow.length; k++) {
        shadow[k] = y[k] + (shadow[k] - y[k]) * scale;
      }
    }
  }

  return totalTime > 0 ? logSum / totalTime : 0;
}
