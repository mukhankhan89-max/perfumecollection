import React, { useEffect, useRef } from 'react';
import { HERO_ANIMATION_PRODUCTS } from '../data/heroAnimationData';

interface HeroPerfumeCanvasProps {
  className?: string;
}

interface LoadedItem {
  im: HTMLImageElement;
  bl: HTMLCanvasElement;
  rf: HTMLCanvasElement;
  w: number;
  h: number;
  tint: [number, number, number];
}

const HOLD = 1.5;
const MOVE = 1.5;
const W = 720;
const H = 900;
const HZ = 620;
const N = HERO_ANIMATION_PRODUCTS.length;
const STEP = HOLD + MOVE; // 3.0s
const T = N * STEP; // 18.0s

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, f: number) => a + (b - a) * f;

// Deterministic seed random generator matching user script
let seed = 11;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const ST = Array.from({ length: 46 }, () => ({
  x: rnd() * W,
  w: 8 + rnd() * 60,
  a: 0.012 + rnd() * 0.03,
  z: 0.2 + rnd(),
}));

const P = Array.from({ length: 80 }, () => ({
  x: rnd() * W,
  y: rnd() * H,
  v: 6 + rnd() * 22,
  r: 0.5 + rnd() * 1.3,
  ph: rnd() * 6.28,
  a: 5 + rnd() * 16,
}));

const BK = Array.from({ length: 12 }, () => ({
  x: rnd() * W,
  y: rnd() * H,
  v: 4 + rnd() * 8,
  r: 10 + rnd() * 24,
  ph: rnd() * 6.28,
}));

// Scroll keyframes along track (u = distance from center)
const KX = [-430, -340, -235, 0, 235, 340, 430];
const KS = [0.2, 0.3, 0.47, 1, 0.47, 0.3, 0.2];
const KA = [0, 0, 0.72, 1, 0.72, 0, 0];

const key = (a: number[], u: number) => {
  const i = Math.min(5, Math.max(0, Math.floor(u + 3)));
  return lerp(a[i], a[i + 1], u + 3 - i);
};

// Global cache for preprocessed items so re-mounts are instant
let cachedItemsPromise: Promise<LoadedItem[]> | null = null;

function loadItems(): Promise<LoadedItem[]> {
  if (cachedItemsPromise) return cachedItemsPromise;

  cachedItemsPromise = Promise.all(
    HERO_ANIMATION_PRODUCTS.map(
      (p) =>
        new Promise<LoadedItem>((resolve) => {
          const im = new Image();
          const fallback = () => {
            const fallbackCv = document.createElement('canvas');
            fallbackCv.width = 100;
            fallbackCv.height = 100;
            resolve({ im, bl: fallbackCv, rf: fallbackCv, w: 100, h: 100, tint: p.tint });
          };

          im.onload = () => {
            const w = im.width || 300;
            const h = im.height || 400;

            // Pre-render downscaled blur canvas
            const bl = document.createElement('canvas');
            bl.width = Math.max(1, Math.ceil(w / 9));
            bl.height = Math.max(1, Math.ceil(h / 9));
            const b = bl.getContext('2d');
            if (b) {
              b.imageSmoothingQuality = 'high';
              b.drawImage(im, 0, 0, bl.width, bl.height);
            }

            // Pre-render floor reflection canvas with gradient fade
            const rf = document.createElement('canvas');
            rf.width = w;
            rf.height = h;
            const r = rf.getContext('2d');
            if (r) {
              r.scale(1, -1);
              r.drawImage(im, 0, -h);
              r.setTransform(1, 0, 0, 1, 0, 0);
              r.globalCompositeOperation = 'destination-out';
              const g = r.createLinearGradient(0, 0, 0, h * 0.6);
              g.addColorStop(0, 'rgba(0,0,0,0.62)');
              g.addColorStop(1, 'rgba(0,0,0,1)');
              r.fillStyle = g;
              r.fillRect(0, 0, w, h);
            }

            resolve({ im, bl, rf, w, h, tint: p.tint });
          };

          im.onerror = fallback;
          im.src = p.src;
        })
    )
  );

  return cachedItemsPromise;
}

function renderBottle(
  ctx: CanvasRenderingContext2D,
  it: LoadedItem,
  u: number,
  t: number,
  bell: number,
  cam: number
) {
  const sc = key(KS, u);
  const al = key(KA, u);
  if (al <= 0.01) return;

  const x = W / 2 + key(KX, u) + cam * sc * 16;
  const base = HZ + 20 + 60 * sc;
  const k = 0.92 * sc;
  const dw = it.w * k;
  const dh = it.h * k;
  const bm = clamp(Math.max(bell * 0.7, 0.3 * clamp(Math.abs(u))));
  const [r, g, b] = it.tint;

  // Floor radial tint glow
  const gl = ctx.createRadialGradient(x, base, 0, x, base, 230 * sc);
  gl.addColorStop(0, `rgba(${r},${g},${b},${0.3 * al})`);
  gl.addColorStop(1, `rgba(${r},${g},${b},0)`);

  ctx.save();
  ctx.translate(x, base);
  ctx.scale(1, 0.2);
  ctx.translate(-x, -base);
  ctx.fillStyle = gl;
  ctx.fillRect(x - 240 * sc, base - 240 * sc, 480 * sc, 480 * sc);
  ctx.restore();

  // Floor reflection
  ctx.save();
  ctx.globalAlpha = al * 0.9;
  ctx.drawImage(it.rf, x - dw / 2, base + 2, dw, dh);
  ctx.restore();

  // Bottle image with smooth motion / DOF blur blending
  ctx.save();
  ctx.globalAlpha = al * (1 - bm);
  ctx.drawImage(it.im, x - dw / 2, base - dh, dw, dh);
  ctx.globalAlpha = al * bm;
  ctx.drawImage(it.bl, x - dw / 2 - 6, base - dh - 6, dw + 12, dh + 12);
  ctx.restore();
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  t: number,
  items: LoadedItem[]
) {
  if (!items || items.length === 0) return;
  const numItems = items.length;

  // Ensure positive modulo for time t and item index k
  const safeT = ((t % T) + T) % T;
  const k = ((Math.floor(safeT / STEP) % numItems) + numItems) % numItems;
  const nextK = (k + 1) % numItems;

  const p = clamp((safeT % STEP - HOLD) / MOVE);
  const pe = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const s = k + pe;
  const bell = Math.pow(Math.sin(Math.PI * p), 2);
  const cam = Math.sin(safeT * 0.55);

  const a = items[k]?.tint ?? [255, 185, 85];
  const b = items[nextK]?.tint ?? [255, 235, 215];
  const tn = [0, 1, 2].map((i) => lerp(a[i], b[i], pe));

  // Stage background gradient matching original animation
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0b0c0d');
  g.addColorStop(0.62, '#181a1b');
  g.addColorStop(0.7, '#0a0a0a');
  g.addColorStop(1, '#030303');
  ctx.globalAlpha = 1;
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Ethereal stage light beams
  ST.forEach((q) => {
    const x = (((q.x - s * 60 * q.z) % (W + 80)) + W + 80) % (W + 80) - 40;
    ctx.fillStyle = `rgba(255,255,255,${q.a})`;
    ctx.fillRect(x, 0, q.w, HZ);
  });

  // Ambient radial glow colored by current active fragrance tint
  const sp = ctx.createRadialGradient(W / 2, 360, 10, W / 2, 360, 330);
  sp.addColorStop(0, `rgba(${tn[0]},${tn[1]},${tn[2]},0.20)`);
  sp.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sp;
  ctx.fillRect(0, 0, W, H);

  // Horizon radial light
  ctx.save();
  ctx.translate(W / 2, HZ);
  ctx.scale(2.3, 0.2);
  const hg = ctx.createRadialGradient(0, 0, 0, 0, 0, 300);
  hg.addColorStop(0, 'rgba(255,250,240,0.75)');
  hg.addColorStop(0.35, `rgba(${tn[0]},${tn[1]},${tn[2]},0.22)`);
  hg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hg;
  ctx.fillRect(-300, -300, 600, 600);
  ctx.restore();

  // Horizon line
  const ln = ctx.createLinearGradient(0, 0, W, 0);
  ln.addColorStop(0, 'rgba(255,255,255,0)');
  ln.addColorStop(0.5, 'rgba(255,248,235,0.8)');
  ln.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = ln;
  ctx.fillRect(0, HZ - 1, W, 2);

  // Floor subtle sheen
  const fl = ctx.createLinearGradient(0, HZ, 0, H);
  fl.addColorStop(0, 'rgba(255,255,255,0.07)');
  fl.addColorStop(0.4, 'rgba(0,0,0,0.25)');
  fl.addColorStop(1, 'rgba(0,0,0,0.70)');
  ctx.fillStyle = fl;
  ctx.fillRect(0, HZ, W, H - HZ);

  // Bottles on the scroll track (sorted back to front)
  const L = items
    .map((it, i) => ({ it, u: ((((i - s + numItems * 10 + 3) % numItems) + numItems) % numItems) - 3 }))
    .filter((o) => !!o.it)
    .sort((x, y) => key(KS, x.u) - key(KS, y.u));
  L.forEach((o) => renderBottle(ctx, o.it, o.u, safeT, bell, cam));

  // Foreground bottle sweep during scroll transitions
  if (bell > 0.01) {
    const sweepIdx = ((k + 3) % numItems + numItems) % numItems;
    const it = items[sweepIdx];
    if (it) {
      const dh = it.h * 0.92 * 2.7;
      const dw = it.w * 0.92 * 2.7;
      const x = lerp(W / 2 + 620, W / 2 - 640, p);
      ctx.save();
      ctx.globalAlpha = bell * 0.55;
      ctx.drawImage(it.bl, x - dw / 2, 1010 - dh, dw, dh);
      ctx.restore();
    }
  }

  // Golden dust particles and bokeh
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  BK.forEach((q) => {
    const y = (((q.y - q.v * safeT) % (H + 60)) + H + 60) % (H + 60) - 30;
    const x = q.x + Math.sin(safeT * 0.4 + q.ph) * 18;
    const r = ctx.createRadialGradient(x, y, 0, x, y, q.r);
    r.addColorStop(0, 'rgba(255,235,200,0.08)');
    r.addColorStop(1, 'rgba(255,235,200,0)');
    ctx.fillStyle = r;
    ctx.fillRect(x - q.r, y - q.r, q.r * 2, q.r * 2);
  });

  P.forEach((q) => {
    const y = (((q.y - q.v * safeT) % (H + 20)) + H + 20) % (H + 20) - 10;
    const x = q.x + Math.sin(safeT * 0.8 + q.ph) * q.a;
    const tw = 0.25 + 0.75 * Math.abs(Math.sin(safeT * 1.5 + q.ph));
    ctx.fillStyle = `rgba(255,240,215,${0.7 * tw})`;
    ctx.beginPath();
    ctx.arc(x, y, q.r, 0, 6.283);
    ctx.fill();
  });
  ctx.restore();

  // Outer stage vignette
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.8);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.65)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

export function HeroPerfumeCanvas({ className = '' }: HeroPerfumeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let animId: number;
    let isCancelled = false;

    loadItems().then((items) => {
      if (isCancelled || !canvasRef.current || !items || items.length === 0) return;
      const cv = canvasRef.current;
      const ctx = cv.getContext('2d');
      if (!ctx) return;

      let baseTime = 0;
      let lastTime: number | null = null;

      const loop = (now: number) => {
        if (lastTime === null) {
          lastTime = now;
        }
        const delta = Math.max(0, Math.min(0.1, (now - lastTime) / 1000));
        baseTime += delta;
        lastTime = now;
        drawFrame(ctx, baseTime, items);
        animId = requestAnimationFrame(loop);
      };

      animId = requestAnimationFrame(loop);
    });

    return () => {
      isCancelled = true;
      if (animId) cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      className={`select-none pointer-events-none ${className}`}
      style={{
        aspectRatio: '720/900',
      }}
      aria-hidden="true"
    />
  );
}
