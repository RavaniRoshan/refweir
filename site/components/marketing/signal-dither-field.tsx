'use client';

import { useEffect, useRef } from 'react';

interface SignalDitherFieldProps {
  className?: string;
}

const BAYER_4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
] as const;

function drawDither(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  px: number,
  py: number,
) {
  ctx.clearRect(0, 0, w, h);

  const cell = 5;
  const cols = Math.ceil(w / cell);
  const rows = Math.ceil(h / cell);
  const t = time * 0.55;

  for (let r = 0; r < rows; r++) {
    const uvY = 1 - r / Math.max(rows, 1);
    const edgeMask = 0.35 + 0.65 * Math.max(0, Math.min(1, (1.05 - uvY) / 0.85));
    const bayerRow = BAYER_4[r & 3];

    for (let c = 0; c < cols; c++) {
      const uvX = c / Math.max(cols, 1);
      const ridgeA = Math.sin(uvX * 4.8 + t + uvY * 1.5) * 0.17;
      const ridgeB = Math.cos(uvX * 7.6 - t * 1.15 - uvY * 1.9) * 0.1;
      const wave = 0.46 + ridgeA + ridgeB;

      const dx = uvX - px;
      const dy = uvY - py;
      const pointerGlow = 0.28 * Math.exp(-(dx * dx + dy * dy) * 7.5);
      const field = Math.max(0, Math.min(1, 1 - Math.abs(uvY - wave) * 1.55 + pointerGlow));

      const threshold = bayerRow[c & 3] / 16;
      if (field * edgeMask * 0.82 > threshold) {
        const blend = uvX * 0.55 + field * 0.45;
        ctx.fillStyle = blend > 0.72 ? 'rgba(139, 110, 247, 0.58)' : 'rgba(79, 95, 213, 0.48)';
        ctx.fillRect(c * cell, r * cell, cell - 2, cell - 2);
      }
    }
  }
}

/**
 * Transparent 4x4 Bayer ordered-dither signal wave (`#4F5FD5` -> `#8B6EF7`)
 * drawn directly over `--plate` (`#2D2F46`). Renders one crisp static frame
 * under `prefers-reduced-motion: reduce` and pauses automatically when offscreen.
 */
export function SignalDitherField({ className }: SignalDitherFieldProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = mq.matches;
    let visible = true;
    let pointerX = 0.72;
    let pointerY = 0.42;
    let clock = 0;
    let raf = 0;
    let lastTs = -1;

    const sizeCanvas = () => {
      const rect = root.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      return { w, h };
    };

    const renderFrame = (t: number) => {
      const { w, h } = sizeCanvas();
      drawDither(ctx, w, h, t, pointerX, pointerY);
    };

    const tick = (now: number) => {
      if (reduced || !visible) {
        raf = 0;
        return;
      }
      const dt = lastTs < 0 ? 0 : Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      clock = (clock + dt) % 3600;
      renderFrame(clock);
      raf = window.requestAnimationFrame(tick);
    };

    const startOrStop = () => {
      renderFrame(clock);
      if (!reduced && visible && !raf) {
        lastTs = -1;
        raf = window.requestAnimationFrame(tick);
      } else if ((reduced || !visible) && raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const ro = new ResizeObserver(() => renderFrame(clock));
    ro.observe(root);

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              visible = entries[0]?.isIntersecting ?? true;
              startOrStop();
            },
            { threshold: 0.01 },
          )
        : null;
    io?.observe(root);

    const onPointerMove = (e: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerX = (e.clientX - rect.left) / rect.width;
      pointerY = 1 - (e.clientY - rect.top) / rect.height;
      if (reduced) renderFrame(clock);
    };

    const onMotionChange = () => {
      reduced = mq.matches;
      startOrStop();
    };

    root.addEventListener('pointermove', onPointerMove, { passive: true });
    mq.addEventListener('change', onMotionChange);

    startOrStop();

    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      ro.disconnect();
      io?.disconnect();
      root.removeEventListener('pointermove', onPointerMove);
      mq.removeEventListener('change', onMotionChange);
    };
  }, []);

  return (
    <div ref={rootRef} className={className} aria-hidden="true">
      <canvas ref={canvasRef} className="rw-dither-canvas" />
    </div>
  );
}
