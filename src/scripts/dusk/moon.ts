import type { Layout, Presence } from '@/scripts/dusk/evening';
import { clamp, cssNum, cssText, seededRandom, smooth } from '@/scripts/dusk/util';

export interface MoonDeps {
  /** `.sky`: the moon's custom properties are set on it */
  sky: HTMLElement;
  layout: Layout;
  presence: Presence;
  rm: MediaQueryList;
  horizonFor: (m: number) => number;
}

export interface Moon {
  /** how far the moon has risen for this scroll, 0 to 1 */
  up(): number;
  /** places the moon for the current scroll; true while it is on its way up */
  place(): boolean;
  /** keeps the moon following the scroll for `ms` more milliseconds */
  wake(ms: number): void;
  /** drops a pending frame (the tab hid, or the motion preference changed) */
  cancel(): void;
}

/**
 * Sets the sky's moon properties for a rise of `up` (0 behind the land, 1 at rest a third of the way
 * up the last sky, `hz5` tall) on a viewport `W` wide. The moon's centre sits --luna-by above the live
 * horizon (below it, hidden by the land, until it rises).
 */
export function placeMoon(sky: HTMLElement, up: number, W: number, hz5: number): void {
  const r = cssNum('--luna-d', 96) / 2;
  const by = -r - 2 + up * (hz5 * cssNum('--luna-rest', 0.3333) + r + 2);
  sky.style.setProperty('--luna-up', up.toFixed(3));
  sky.style.setProperty('--luna-by', `${by.toFixed(1)}px`);
  sky.style.setProperty(
    '--luna-cx',
    up > 0 ? `${Math.round(W * cssNum('--luna-x-frac', 0.68))}px` : '-999px',
  );
  sky.style.setProperty('--luna-halo', `${Math.round(r + cssNum('--luna-dim-w', 40))}px`);
}

/* ---------- the disc ---------- */

/** Hermite step of `v` from `a` (0) to `b` (1). */
const step = (a: number, b: number, v: number): number => smooth(v, a, b);

/** A hex colour (`#rrggbb`) as its three channels, or the fallback when it does not parse. */
function rgb(hex: string, fallback: [number, number, number]): [number, number, number] {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m?.[1]) return fallback;
  const v = parseInt(m[1], 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

/**
 * Seeded value noise over the unit square: a lattice of `cells` random values a side, read with a
 * smooth bilinear blend, in 0..1.
 */
function valueNoise(seed: number, cells: number): (u: number, v: number) => number {
  const rnd = seededRandom(seed);
  const n = cells + 1;
  const grid = new Float32Array(n * n);
  for (let i = 0; i < grid.length; i++) grid[i] = rnd();
  const at = (x: number, y: number): number => grid[y * n + x] ?? 0;
  return (u, v) => {
    const x = clamp(u, 0, 0.9999) * cells;
    const y = clamp(v, 0, 0.9999) * cells;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = step(0, 1, x - x0);
    const fy = step(0, 1, y - y0);
    const top = at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx;
    const bot = at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx;
    return top * (1 - fy) + bot * fy;
  };
}

/** The lit share of the disc's width: a waxing gibbous, its terminator an ellipse of this semi-axis (the dark side is the rest). */
const GIBBOUS = 0.76;

/**
 * How squarely the moon's limb faces the sun `deg` degrees round from the top, clockwise: the facing
 * drawMoon shades the disc by, at the rim. The terminator meets the limb at the poles, where it is 0;
 * it is positive on the lit left limb and negative on the night side, about -0.65 at its deepest.
 */
export function limbFacing(deg: number): number {
  return -Math.sqrt(1 - GIBBOUS * GIBBOUS) * Math.sin((deg * Math.PI) / 180);
}

/**
 * Draws the moon's disc once on a canvas inside `.luna`, sized --luna-d at the device's pixel ratio
 * (capped at 2): a waxing gibbous lit from the left, where the sun set. The disc is the warm highlight
 * with limb darkening over its outer 30%, maria as soft dark patches from two octaves of seeded value
 * noise with a soft threshold (about 7% contrast, no hard blots), a crisp slightly brighter 1px limb
 * line down the left edge, and a terminator on the right that darkens the rightmost eighth or so of
 * the disc smoothly into the night. Idempotent for one size; called again after a resize.
 */
export function drawMoon(sky: HTMLElement): void {
  const luna = sky.querySelector('.luna');
  if (!(luna instanceof HTMLElement)) return;
  let canvas = luna.querySelector('canvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    luna.appendChild(canvas);
  }
  const d = cssNum('--luna-d', 96);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const size = Math.max(8, Math.round(d * dpr));
  if (canvas.width === size && canvas.height === size) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.width = size;
  canvas.height = size;

  const hi = rgb(cssText('--color-hover', '#ffd8b8'), [255, 216, 184]);
  const limb = rgb(cssText('--c-luna-limb', '#c9a88f'), [201, 168, 143]);
  const dark: [number, number, number] = [26, 20, 32];
  // the maria's tint: the body's colour pulled a little toward a cool grey, then darkened
  const mare: [number, number, number] = [176, 160, 158];
  const noiseA = valueNoise(60319, 6);
  const noiseB = valueNoise(27113, 13);
  const sinA = -limbFacing(90);
  const half = size / 2;
  const R = half - 0.5;
  const img = ctx.createImageData(size, size);
  const px = img.data;
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const dx = (i + 0.5 - half) / R;
      const dy = (j + 0.5 - half) / R;
      const dist = Math.hypot(dx, dy);
      const alpha = clamp((1 - dist) * R + 0.5, 0, 1); // one device pixel of anti-aliasing at the limb
      if (alpha <= 0) continue;
      const z = Math.sqrt(Math.max(0, 1 - dist * dist));
      // the surface's facing toward a sun low on the left: 0 along the terminator, negative on the night side
      const lit = -dx * sinA + z * GIBBOUS;
      // the body: limb darkening over the outer 30% (most of it in the last 12%), a little darker toward the
      // terminator, the maria about 7% darker and a touch cooler, with soft edges
      const edge = step(0.7, 1, dist) ** 2.2;
      const turn = 0.86 + 0.14 * step(-0.05, 0.7, lit);
      const u = (dx + 1) / 2;
      const v = (dy + 1) / 2;
      const n = 0.55 * noiseA(u, v) + 0.45 * noiseB(u, v);
      const m = step(0.46, 0.72, n);
      const shade = 1 - step(-0.18, 0.05, lit);
      const o = (j * size + i) * 4;
      for (let k = 0; k < 3; k++) {
        const h = hi[k] ?? 0;
        const l = limb[k] ?? 0;
        const body = h * (1 - edge) + l * edge;
        const c = (body * (1 - 0.12 * m) + (mare[k] ?? 0) * 0.12 * m) * (1 - 0.05 * m) * turn;
        px[o + k] = Math.round(c * (1 - shade) + (dark[k] ?? 0) * shade);
      }
      px[o + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);

  // the lit limb: one crisp slightly brighter hairline down the left edge, fading out toward the poles
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.lineWidth = 1;
  ctx.lineCap = 'butt';
  const segs = 16;
  const a0 = Math.PI * 0.56;
  const a1 = Math.PI * 1.44;
  const rl = d / 2 - 0.9;
  for (let k = 0; k < segs; k++) {
    const f = (k + 0.5) / segs;
    const a = Math.min(0.6, 0.6 * Math.sin(Math.PI * f) ** 0.7 + 0.02);
    ctx.strokeStyle = `rgba(255, 242, 230, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(d / 2, d / 2, rl, a0 + ((a1 - a0) * k) / segs, a0 + ((a1 - a0) * (k + 1)) / segs);
    ctx.stroke();
  }
  ctx.restore();
}

/* ---------- the rise ---------- */

/** The moon over the last horizon: a disc whose rise is driven by the scroll through the moonrise moment. */
export function createMoon({ sky, layout, presence, rm, horizonFor }: MoonDeps): Moon {
  let raf = 0;
  let until = 0;
  let lastUp = -1;

  // how far the moon has risen for this scroll: from behind the land where the moonrise moment begins to a third of the
  // way up the last sky at the page's end. Reduced motion: up at 06, down before.
  function up(): number {
    const t5 = layout.tops[5];
    if (t5 === undefined) return 0;
    if (rm.matches) return layout.moment >= 5 ? 1 : 0;
    const stop = cssNum('--stop-pad', 72);
    const mStart = t5 - layout.landH0 * 0.45;
    const mSnap = Math.min(layout.docEnd, t5 + layout.hz0 - horizonFor(5) - stop);
    return smooth(layout.sy, mStart, Math.max(mStart + 1, mSnap));
  }

  function place(): boolean {
    const u = up();
    if (u !== lastUp) {
      lastUp = u;
      placeMoon(sky, u, layout.W, horizonFor(5));
    }
    return u > 0 && u < 1;
  }

  function frame(now: number): void {
    raf = 0;
    if (presence.hidden || !presence.onscreen) return;
    if (place() && now < until) raf = requestAnimationFrame(frame);
  }

  function wake(ms: number): void {
    until = Math.max(until, performance.now() + ms);
    if (!raf && !presence.hidden && presence.onscreen && !rm.matches) {
      raf = requestAnimationFrame(frame);
    }
  }

  function cancel(): void {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  return { up, place, wake, cancel };
}
