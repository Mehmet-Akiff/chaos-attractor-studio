import './style.css';
import { ChaosSimulation } from './math/lyapunov.ts';
import { SYSTEM_CONFIGS, type ParamMap, type SystemId } from './math/systems.ts';
import { LyapunovChart } from './render/lyapunov_chart.ts';
import { Viewport3D } from './render/viewport3d.ts';

function getEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing DOM element #${id}`);
  return el as T;
}

const viewportCanvas = getEl<HTMLCanvasElement>('viewport-canvas');
const lyapunovCanvas = getEl<HTMLCanvasElement>('lyapunov-canvas');
const systemTitle = getEl<HTMLElement>('system-title');
const systemSubtitle = getEl<HTMLElement>('system-subtitle');
const equationsBar = getEl<HTMLElement>('equations-bar');
const paramsContainer = getEl<HTMLElement>('params-container');
const simStatus = getEl<HTMLElement>('sim-status');
const btnToggle = getEl<HTMLButtonElement>('btn-toggle');
const btnReset = getEl<HTMLButtonElement>('btn-reset');
const btnReseedTwin = getEl<HTMLButtonElement>('btn-reseed-twin');
const btnDefaults = getEl<HTMLButtonElement>('btn-defaults');
const btnCamReset = getEl<HTMLButtonElement>('btn-cam-reset');
const chkTwin = getEl<HTMLInputElement>('chk-twin');
const chkOrbit = getEl<HTMLInputElement>('chk-orbit');
const sliderSpeed = getEl<HTMLInputElement>('slider-speed');
const valSpeed = getEl<HTMLElement>('val-speed');

const metTime = getEl<HTMLElement>('met-time');
const metDelta = getEl<HTMLElement>('met-delta');
const metLn = getEl<HTMLElement>('met-ln');
const metLambda = getEl<HTMLElement>('met-lambda');
const metSpeed = getEl<HTMLElement>('met-speed');
const metEnergy = getEl<HTMLElement>('met-energy');
const metEnergyBox = getEl<HTMLElement>('metric-energy-box');

const viewport = new Viewport3D(viewportCanvas);
const chart = new LyapunovChart(lyapunovCanvas);

let currentSystem: SystemId = 'lorenz';
let currentParams: ParamMap = { ...SYSTEM_CONFIGS.lorenz.params };
let sim = new ChaosSimulation(currentSystem, { params: currentParams });
let running = true;
let speedMultiplier = 1.0;

function renderEquations(): void {
  const cfg = SYSTEM_CONFIGS[currentSystem];
  equationsBar.innerHTML = '';
  for (const eq of cfg.equations) {
    const span = document.createElement('span');
    span.textContent = eq;
    equationsBar.appendChild(span);
  }
}

function renderParamSliders(): void {
  const cfg = SYSTEM_CONFIGS[currentSystem];
  paramsContainer.innerHTML = '';

  for (const spec of cfg.paramSpecs) {
    const group = document.createElement('div');
    group.className = 'slider-group';

    const labelRow = document.createElement('div');
    labelRow.className = 'slider-label';

    const labelText = document.createElement('span');
    labelText.textContent = spec.label;

    const valueEl = document.createElement('strong');
    const curVal = currentParams[spec.key] ?? spec.defaultValue;
    valueEl.textContent = curVal.toFixed(spec.step < 0.05 ? 2 : 2);

    labelRow.appendChild(labelText);
    labelRow.appendChild(valueEl);

    const input = document.createElement('input');
    input.type = 'range';
    input.min = String(spec.min);
    input.max = String(spec.max);
    input.step = String(spec.step);
    input.value = String(curVal);

    input.addEventListener('input', () => {
      const nextVal = Number(input.value);
      currentParams[spec.key] = nextVal;
      sim.params[spec.key] = nextVal;
      valueEl.textContent = nextVal.toFixed(spec.step < 0.05 ? 2 : 2);
    });

    group.appendChild(labelRow);
    group.appendChild(input);
    paramsContainer.appendChild(group);
  }
}

function selectSystem(systemId: SystemId, resetCamera = true): void {
  currentSystem = systemId;
  const cfg = SYSTEM_CONFIGS[systemId];
  currentParams = { ...cfg.params };
  sim = new ChaosSimulation(systemId, { params: currentParams });

  systemTitle.textContent = cfg.name;
  systemSubtitle.textContent = cfg.subtitle;
  metEnergyBox.style.display = systemId === 'double_pendulum' ? 'flex' : 'none';

  document.querySelectorAll<HTMLButtonElement>('.tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.system === systemId);
  });

  if (resetCamera) {
    viewport.resetCamera(systemId);
  }

  renderEquations();
  renderParamSliders();
}

document.querySelectorAll<HTMLButtonElement>('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    const id = tab.dataset.system as SystemId | undefined;
    if (id && id in SYSTEM_CONFIGS) {
      selectSystem(id, true);
    }
  });
});

btnToggle.addEventListener('click', () => {
  running = !running;
  btnToggle.textContent = running ? 'Pause' : 'Resume';
  simStatus.textContent = running ? 'RUNNING' : 'PAUSED';
  simStatus.className = `status-dot ${running ? 'running' : 'paused'}`;
});

btnReset.addEventListener('click', () => {
  sim = new ChaosSimulation(currentSystem, { params: { ...currentParams } });
});

btnReseedTwin.addEventListener('click', () => {
  sim.resetTwin();
});

btnDefaults.addEventListener('click', () => {
  selectSystem(currentSystem, false);
});

btnCamReset.addEventListener('click', () => {
  viewport.resetCamera(currentSystem);
});

chkOrbit.addEventListener('change', () => {
  viewport.camera.autoRotate = chkOrbit.checked;
});

sliderSpeed.addEventListener('input', () => {
  speedMultiplier = Number(sliderSpeed.value);
  valSpeed.textContent = `${speedMultiplier.toFixed(2).replace(/\.00$/, '.0')}×`;
});

window.addEventListener('resize', () => {
  viewport.resize();
  chart.resize();
});

selectSystem('lorenz', true);

let lastTime = performance.now();
function frame(now: number): void {
  const dtFrame = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  if (running) {
    const baseSteps = SYSTEM_CONFIGS[currentSystem].stepsPerFrame;
    const steps = Math.max(1, Math.round(baseSteps * speedMultiplier));
    sim.step(steps);
  }

  const snap = sim.getSnapshot();
  metTime.textContent = `${snap.t.toFixed(2)} s`;
  metDelta.textContent = snap.delta.toExponential(2);
  metLn.textContent = snap.lnRatio.toFixed(2);
  metLambda.textContent = `${snap.lambdaMax.toFixed(3)} s⁻¹`;
  metLambda.className = `metric-val ${snap.lambdaMax > 0.01 ? 'emerald' : 'cyan'}`;
  metSpeed.textContent = snap.primarySpeed.toFixed(2);

  if (snap.energyDriftRatio !== null) {
    metEnergy.textContent = snap.energyDriftRatio.toExponential(2);
  }

  viewport.render(sim, chkTwin.checked, dtFrame);
  chart.render(sim.history, snap.lambdaMax);

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
