import type { LyapunovSample } from '../math/lyapunov.ts';

export class LyapunovChart {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 400;
  private height = 160;
  private dpr = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('2D canvas context unavailable for Lyapunov chart');
    }
    this.ctx = ctx;
    this.resize();
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(120, Math.floor(rect.width));
    this.height = Math.max(80, Math.floor(rect.height));
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
  }

  render(history: readonly LyapunovSample[], lambdaMax: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, this.width, this.height);

    const padL = 40;
    const padR = 12;
    const padT = 18;
    const padB = 22;
    const plotW = Math.max(20, this.width - padL - padR);
    const plotH = Math.max(20, this.height - padT - padB);

    // Grid lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    for (let g = 0; g <= 4; g++) {
      const y = padT + (plotH * g) / 4;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();
    }

    let minY = -1;
    let maxY = 16;
    if (history.length > 0) {
      let lo = Infinity;
      let hi = -Infinity;
      for (const pt of history) {
        if (pt.lnRatio < lo) lo = pt.lnRatio;
        if (pt.lnRatio > hi) hi = pt.lnRatio;
      }
      minY = Math.min(-1, Math.floor(lo - 1));
      maxY = Math.max(minY + 4, Math.ceil(hi + 1));
    }

    const toY = (val: number) =>
      padT + plotH * (1 - (val - minY) / Math.max(1e-6, maxY - minY));

    // Zero line (delta == delta0)
    const zeroY = toY(0);
    if (zeroY >= padT && zeroY <= padT + plotH) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(padL, zeroY);
      ctx.lineTo(padL + plotW, zeroY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Y-axis labels
    ctx.fillStyle = '#64748b';
    ctx.font = '10px ui-monospace, SFMono-Regular, Consolas, monospace';
    ctx.fillText(maxY.toFixed(0), 6, padT + 7);
    ctx.fillText(((minY + maxY) / 2).toFixed(0), 6, padT + plotH * 0.5 + 3);
    ctx.fillText(minY.toFixed(0), 6, padT + plotH);

    if (history.length >= 2) {
      const t0 = history[0].t;
      const t1 = Math.max(t0 + 1e-6, history[history.length - 1].t);

      // Theoretical linear growth slope lambdaMax * (t - t0) clipped to chart
      if (lambdaMax > 0.005) {
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        const yStart = toY(0);
        const yEnd = toY(lambdaMax * (t1 - t0));
        ctx.moveTo(padL, Math.max(padT, Math.min(padT + plotH, yStart)));
        ctx.lineTo(padL + plotW, Math.max(padT, Math.min(padT + plotH, yEnd)));
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Main ln(delta / delta0) curve
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < history.length; i++) {
        const pt = history[i];
        const x = padL + ((pt.t - t0) / (t1 - t0)) * plotW;
        const y = toY(pt.lnRatio);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Time axis label
      ctx.fillStyle = '#64748b';
      ctx.fillText(`t=${t0.toFixed(1)}s`, padL, this.height - 6);
      const endLabel = `t=${t1.toFixed(1)}s`;
      ctx.fillText(endLabel, padL + plotW - endLabel.length * 6, this.height - 6);
    }

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 10px ui-monospace, SFMono-Regular, Consolas, monospace';
    ctx.fillText('ln(δ(t) / δ₀)', padL + 4, 12);

    ctx.fillStyle = lambdaMax >= 0 ? '#10b981' : '#94a3b8';
    const lamText = `λ_max ≈ ${lambdaMax.toFixed(3)} s⁻¹`;
    ctx.fillText(lamText, this.width - lamText.length * 6.4 - 10, 12);

    ctx.restore();
  }
}
