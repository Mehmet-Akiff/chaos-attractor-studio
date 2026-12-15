import type { ChaosSimulation, TrajectoryPoint } from '../math/lyapunov.ts';
import { doublePendulumBobs, SYSTEM_CONFIGS } from '../math/systems.ts';

export interface CameraState {
  yaw: number;
  pitch: number;
  distance: number;
  autoRotate: boolean;
}

interface ProjectedPoint {
  sx: number;
  sy: number;
  depth: number;
  speed: number;
}

export class Viewport3D {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 800;
  private height = 600;
  private dpr = 1;

  camera: CameraState = {
    yaw: 0.72,
    pitch: 0.38,
    distance: 62,
    autoRotate: true,
  };

  private dragging = false;
  private lastX = 0;
  private lastY = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('2D canvas context unavailable');
    }
    this.ctx = ctx;
    this.bindInput();
    this.resize();
  }

  private bindInput(): void {
    this.canvas.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.canvas.setPointerCapture(e.pointerId);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.camera.yaw += dx * 0.007;
      this.camera.pitch = Math.max(-1.45, Math.min(1.45, this.camera.pitch + dy * 0.007));
    });

    const stopDrag = (e: PointerEvent) => {
      if (this.dragging) {
        this.dragging = false;
        try {
          this.canvas.releasePointerCapture(e.pointerId);
        } catch {
          // ignore if not captured
        }
      }
    };
    this.canvas.addEventListener('pointerup', stopDrag);
    this.canvas.addEventListener('pointercancel', stopDrag);

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const factor = e.deltaY > 0 ? 1.09 : 0.91;
        this.camera.distance = Math.max(2.2, Math.min(220, this.camera.distance * factor));
      },
      { passive: false }
    );
  }

  resetCamera(systemId: keyof typeof SYSTEM_CONFIGS): void {
    const cfg = SYSTEM_CONFIGS[systemId];
    this.camera.yaw = systemId === 'double_pendulum' ? 0.45 : 0.72;
    this.camera.pitch = systemId === 'double_pendulum' ? 0.25 : 0.38;
    this.camera.distance = cfg.cameraDistance;
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(100, Math.floor(rect.width));
    this.height = Math.max(100, Math.floor(rect.height));
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
  }

  private project(
    pt: readonly [number, number, number],
    center: readonly [number, number, number],
    scale: number
  ): { sx: number; sy: number; depth: number } | null {
    const x0 = (pt[0] - center[0]) * scale;
    const y0 = (pt[1] - center[1]) * scale;
    const z0 = (pt[2] - center[2]) * scale;

    // Rotate around Z (yaw) then X (pitch) so Z-up mathematical systems feel natural
    const cy = Math.cos(this.camera.yaw);
    const sy = Math.sin(this.camera.yaw);
    const cp = Math.cos(this.camera.pitch);
    const sp = Math.sin(this.camera.pitch);

    const x1 = x0 * cy - y0 * sy;
    const y1 = x0 * sy + y0 * cy;
    const z1 = z0;

    const y2 = y1 * cp - z1 * sp;
    const z2 = y1 * sp + z1 * cp;

    const camZ = this.camera.distance + y2;
    if (camZ <= 0.4) return null;

    const focal = Math.min(this.width, this.height) * 1.15;
    const sx = this.width * 0.5 + (x1 * focal) / camZ;
    const syScreen = this.height * 0.5 - (z2 * focal) / camZ;
    return { sx, sy: syScreen, depth: camZ };
  }

  private drawAxes(center: readonly [number, number, number], scale: number, axisLen: number): void {
    const ctx = this.ctx;
    const origin = this.project(center, center, scale);
    if (!origin) return;

    const axes: Array<{ vec: [number, number, number]; label: string; color: string }> = [
      { vec: [center[0] + axisLen, center[1], center[2]], label: 'X', color: 'rgba(34, 211, 238, 0.35)' },
      { vec: [center[0], center[1] + axisLen, center[2]], label: 'Y', color: 'rgba(168, 85, 247, 0.35)' },
      { vec: [center[0], center[1], center[2] + axisLen], label: 'Z', color: 'rgba(16, 185, 129, 0.35)' },
    ];

    ctx.save();
    ctx.lineWidth = 1;
    ctx.font = '11px ui-monospace, SFMono-Regular, Consolas, monospace';
    for (const ax of axes) {
      const tip = this.project(ax.vec, center, scale);
      if (!tip) continue;
      ctx.strokeStyle = ax.color;
      ctx.beginPath();
      ctx.moveTo(origin.sx, origin.sy);
      ctx.lineTo(tip.sx, tip.sy);
      ctx.stroke();
      ctx.fillStyle = ax.color;
      ctx.fillText(ax.label, tip.sx + 4, tip.sy + 4);
    }
    ctx.restore();
  }

  private drawTrail(
    trail: readonly TrajectoryPoint[],
    center: readonly [number, number, number],
    scale: number,
    palette: 'primary' | 'twin'
  ): ProjectedPoint | null {
    const n = trail.length;
    if (n < 2) return null;

    const projected: Array<ProjectedPoint | null> = new Array(n);
    let maxSpeed = 1e-6;
    for (let i = 0; i < n; i++) {
      if (trail[i].speed > maxSpeed) maxSpeed = trail[i].speed;
    }

    for (let i = 0; i < n; i++) {
      const p = this.project(trail[i].pos, center, scale);
      projected[i] = p ? { ...p, speed: trail[i].speed } : null;
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Draw in small color-batched chunks for high 60 FPS throughput
    const chunkSize = 12;
    for (let i = 0; i < n - 1; i += chunkSize) {
      const end = Math.min(n - 1, i + chunkSize);
      const pStart = projected[i];
      if (!pStart) continue;

      const ageNorm = i / n;
      const alpha = 0.08 + 0.88 * Math.pow(ageNorm, 1.45);
      const speedNorm = Math.min(1, pStart.speed / maxSpeed);

      if (palette === 'primary') {
        const hue = 188 + speedNorm * 95; // cyan (188) -> electric violet (283)
        const light = 54 + speedNorm * 16;
        ctx.strokeStyle = `hsla(${hue.toFixed(0)}, 92%, ${light.toFixed(0)}%, ${alpha.toFixed(3)})`;
      } else {
        const hue = 350 + speedNorm * 34; // coral-rose (350) -> amber (24)
        const light = 56 + speedNorm * 14;
        ctx.strokeStyle = `hsla(${(hue % 360).toFixed(0)}, 95%, ${light.toFixed(0)}%, ${(alpha * 0.85).toFixed(3)})`;
      }

      ctx.lineWidth = palette === 'primary' ? 1.1 + ageNorm * 1.4 : 0.9 + ageNorm * 1.0;
      ctx.beginPath();
      let started = false;
      for (let j = i; j <= end; j++) {
        const pj = projected[j];
        if (!pj) {
          started = false;
          continue;
        }
        if (!started) {
          ctx.moveTo(pj.sx, pj.sy);
          started = true;
        } else {
          ctx.lineTo(pj.sx, pj.sy);
        }
      }
      ctx.stroke();
    }

    const head = projected[n - 1];
    if (head) {
      const glow = ctx.createRadialGradient(head.sx, head.sy, 0, head.sx, head.sy, 14);
      if (palette === 'primary') {
        glow.addColorStop(0, 'rgba(34, 211, 238, 0.95)');
        glow.addColorStop(0.4, 'rgba(168, 85, 247, 0.45)');
        glow.addColorStop(1, 'rgba(34, 211, 238, 0)');
      } else {
        glow.addColorStop(0, 'rgba(251, 146, 60, 0.95)');
        glow.addColorStop(0.4, 'rgba(244, 63, 94, 0.45)');
        glow.addColorStop(1, 'rgba(244, 63, 94, 0)');
      }
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(head.sx, head.sy, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = palette === 'primary' ? '#e0faff' : '#ffe4e6';
      ctx.beginPath();
      ctx.arc(head.sx, head.sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return head;
  }

  private drawDoublePendulumInset(sim: ChaosSimulation): void {
    const ctx = this.ctx;
    const boxSize = Math.min(185, Math.floor(Math.min(this.width, this.height) * 0.3));
    if (boxSize < 90) return;

    const x0 = this.width - boxSize - 16;
    const y0 = 16;

    ctx.save();
    ctx.fillStyle = 'rgba(7, 11, 20, 0.82)';
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x0, y0, boxSize, boxSize, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 10px ui-monospace, SFMono-Regular, Consolas, monospace';
    ctx.fillText('RIG OVERLAY (A vs B)', x0 + 10, y0 + 16);

    const cx = x0 + boxSize * 0.5;
    const cy = y0 + boxSize * 0.52;
    const totalLen = (sim.params.L1 ?? 1) + (sim.params.L2 ?? 1);
    const pxScale = (boxSize * 0.36) / Math.max(totalLen, 0.5);

    const drawRig = (state: readonly number[], stroke: string, bobFill: string, alpha: number) => {
      const bobs = doublePendulumBobs(state, sim.params);
      const p1x = cx + bobs.x1 * pxScale;
      const p1y = cy - bobs.y1 * pxScale;
      const p2x = cx + bobs.x2 * pxScale;
      const p2y = cy - bobs.y2 * pxScale;

      ctx.globalAlpha = alpha;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.stroke();

      ctx.fillStyle = bobFill;
      ctx.beginPath();
      ctx.arc(p1x, p1y, 4, 0, Math.PI * 2);
      ctx.arc(p2x, p2y, 4.8, 0, Math.PI * 2);
      ctx.fill();
    };

    // Twin rig first, primary on top
    drawRig(sim.twin, '#f43f5e', '#fb923c', 0.82);
    drawRig(sim.primary, '#22d3ee', '#a855f7', 0.98);

    ctx.globalAlpha = 1;
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  render(sim: ChaosSimulation, showTwin: boolean, dtFrame: number): void {
    if (this.camera.autoRotate && !this.dragging) {
      this.camera.yaw += 0.18 * dtFrame;
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Background radial scientific glow
    const bg = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.48,
      20,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.72
    );
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(0.55, '#090e1a');
    bg.addColorStop(1, '#050811');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.width, this.height);

    const cfg = SYSTEM_CONFIGS[sim.systemId];
    const axisLen = sim.systemId === 'lorenz' ? 20 : sim.systemId === 'rossler' ? 10 : 1.6;
    this.drawAxes(cfg.center, cfg.scale, axisLen);

    let twinHead: ProjectedPoint | null = null;
    if (showTwin) {
      twinHead = this.drawTrail(sim.twinTrail, cfg.center, cfg.scale, 'twin');
    }
    const primaryHead = this.drawTrail(sim.primaryTrail, cfg.center, cfg.scale, 'primary');

    if (showTwin && primaryHead && twinHead) {
      const distPx = Math.hypot(primaryHead.sx - twinHead.sx, primaryHead.sy - twinHead.sy);
      if (distPx > 4) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.32)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(primaryHead.sx, primaryHead.sy);
        ctx.lineTo(twinHead.sx, twinHead.sy);
        ctx.stroke();
        ctx.restore();
      }
    }

    if (sim.systemId === 'double_pendulum') {
      this.drawDoublePendulumInset(sim);
    }

    // Subtle HUD hint
    ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
    ctx.font = '11px ui-monospace, SFMono-Regular, Consolas, monospace';
    ctx.fillText('Drag to orbit · Scroll to zoom', 14, this.height - 14);

    ctx.restore();
  }
}
