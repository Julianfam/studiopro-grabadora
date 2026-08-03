import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

type Props = {
  samples: Float32Array;
  active?: boolean;
  className?: string;
};

export function Waveform({ samples, active, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width * dpr));
    const h = Math.max(1, Math.floor(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);
    const mid = h / 2;
    const n = samples.length || 1;
    const barW = w / n;

    // Soft blush gradient fill for bars
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (active) {
      grad.addColorStop(0, "#f0c8d6");
      grad.addColorStop(0.5, "#e8a4b8");
      grad.addColorStop(1, "#c9b0d4");
    } else {
      grad.addColorStop(0, "#d4a0b4");
      grad.addColorStop(1, "#a8889c");
    }
    const dim = active ? "rgba(224, 90, 122, 0.18)" : "rgba(58, 44, 52, 0.9)";

    ctx.fillStyle = dim;
    ctx.fillRect(0, mid - dpr, w, dpr * 2);

    ctx.fillStyle = grad;
    for (let i = 0; i < n; i++) {
      const v = samples[i] ?? 0;
      const amp = Math.max(dpr, v * mid * 0.95);
      const x = i * barW;
      const bw = Math.max(dpr, barW * 0.65);
      ctx.globalAlpha = 0.3 + v * 0.7;
      const radius = Math.min(bw / 2, 3 * dpr);
      roundRect(
        ctx,
        x + (barW - bw) / 2,
        mid - amp,
        bw,
        amp * 2,
        radius,
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }, [samples, active]);

  return (
    <canvas
      ref={canvasRef}
      className={cn("h-full w-full", className)}
      aria-hidden
    />
  );
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
