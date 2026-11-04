/**
 * The night's small motions, on one loop: the twinkles and the dimming.
 *
 * A twinkle is a plus-shaped spark on a star, painted on its own canvas under the stars (and under
 * the moon, the mills, the reeds and the flock): two bars through the star's centre, each a gradient
 * from the star's colour at the centre to nothing at the tips. It starts at a random orientation,
 * half size and invisible, grows to full size and 70% over the first second, shrinks and fades back
 * over the second, and turns a quarter clockwise the whole way. One starts every 1.2 to 2.5s on a
 * random star of the field or the constellation; any number can be alight at once, and they add
 * where they overlap.
 *
 * The dimming: four times as often, a star eases down by a random share of its brightness, up to
 * half, and back within a second, on its own opacity attribute, which is restored exactly after.
 *
 * The loop runs only while started (the wiring starts it while the stars are more than half out,
 * the tab is visible and motion is allowed) and sleeps when nothing is alight or due.
 */

import { cssText, smooth } from '@/scripts/dusk/util';

export interface Twinkle {
  /** starts the loop; nothing happens when it already runs or the document is hidden */
  start(): void;
  /** stops the loop, clears the canvas and puts every dimmed star back to its own brightness */
  stop(): void;
}

export interface TwinkleElements {
  /** `svg.field`: the background stars, in the canvas's own pixels */
  field: SVGSVGElement;
  /** `.stars svg.chart`: the constellation, in its own box inside the canvas's */
  chart: SVGSVGElement;
  /** `canvas.twinkles`: the field's box, under the stars */
  canvas: HTMLCanvasElement;
  /** the phone layout, for the sparks' size */
  mobileQ: MediaQueryList;
}

/** One star, with the circle to dim and its centre on the canvas. */
interface Star {
  c: SVGCircleElement;
  x: number;
  y: number;
  warm: boolean;
  /** a constellation star only shows at night and once the line has reached it */
  chart: boolean;
}

/** One twinkle: where it is, its colour, its starting angle and when it began. */
interface Spark {
  x: number;
  y: number;
  warm: boolean;
  rot: number;
  t0: number;
}

/** A star's own opacity, read once before the first dim touches it, with the attribute text to put back (null: none to put back). */
interface Base {
  o: number;
  oText: string | null;
}

/** One dimming: the circle, its base, how deep it goes (a share of the base) and when it began. */
interface Dim {
  c: SVGCircleElement;
  base: Base;
  depth: number;
  t0: number;
}

/** a new twinkle every 1.2 to 2.5s */
const GAP_MIN = 1200;
const GAP_SPAN = 1300;
/** each one lasts 2s: in over the first second, out over the second */
const SPARK_MS = 2000;
/** at its peak a spark's centre is this opaque */
const SPARK_PEAK = 0.7;
/** it turns this far clockwise over its life */
const SPARK_TURN = Math.PI / 2;
/** a bar of the plus at full size, and its width */
const BAR_LEN = 26;
const BAR_LEN_MOBILE = 20;
const BAR_W = 2;
/** the sprite's bitmap keeps this much around the bars, so their soft edges are never cut */
const PAD = 1;
/** a new dimming every 0.3 to 0.6s, four times as often as a twinkle */
const DIM_GAP_MIN = 300;
const DIM_GAP_SPAN = 300;
/** each one lasts a second */
const DIM_MS = 1000;
/** at most a star loses this share of its brightness */
const DIM_MAX = 0.5;

const num = (el: Element, name: string, fallback: number): number => {
  const v = parseFloat(el.getAttribute(name) ?? '');
  return Number.isNaN(v) ? fallback : v;
};

/** `#rrggbb` as its channels, or null for any other form. */
function channels(hex: string): [number, number, number] | null {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  const h = m?.[1];
  if (!h) return null;
  const v = parseInt(h, 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

export function createTwinkle({ field, chart, canvas, mobileQ }: TwinkleElements): Twinkle {
  const ctx = canvas.getContext('2d');
  const cool = channels(cssText('--color-star', '#ffd8b8')) ?? [255, 216, 184];
  const warm = channels(cssText('--color-star-2', '#ffa640')) ?? [255, 166, 64];
  // keyed by element, so a star redrawn on resize is read afresh and a removed one is forgotten
  const base = new WeakMap<SVGCircleElement, Base>();
  let stars: Star[] = [];
  const sparks: Spark[] = [];
  const dims: Dim[] = [];
  // the layout the stars were read for: the viewport and pixel ratio the canvas was sized to
  let vw = 0;
  let vh = 0;
  let dpr = 1;
  let len = BAR_LEN;
  let coolS: HTMLCanvasElement | null = null;
  let warmS: HTMLCanvasElement | null = null;
  let running = false;
  let raf = 0;
  let timer = 0;
  let nextSpark = 0;
  let nextDim = 0;

  // the plus at full size and full strength, once per colour, on its own small bitmap at the device's pixel ratio: two bars
  // through the centre, each a gradient from nothing at one tip to the colour at the centre to nothing at the other. A
  // spark stamps it through its envelope, so one spark's centre peaks at exactly the peak, and sparks add where they overlap.
  function sprite([r, g, b]: [number, number, number]): HTMLCanvasElement | null {
    const c = document.createElement('canvas');
    const side = len + 2 * PAD;
    c.width = Math.ceil(side * dpr);
    c.height = c.width;
    const x = c.getContext('2d');
    if (!x) return null;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.translate(side / 2, side / 2);
    const grad = x.createLinearGradient(-len / 2, 0, len / 2, 0);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
    grad.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, 1)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    x.fillStyle = grad;
    x.fillRect(-len / 2, -BAR_W / 2, len, BAR_W);
    x.rotate(Math.PI / 2);
    x.fillRect(-len / 2, -BAR_W / 2, len, BAR_W);
    return c;
  }

  // sizes the canvas at the device's pixel ratio (capped at 2) and reads every star's centre once: the field's are in the
  // canvas's own pixels, the chart's in its viewBox, mapped through its box (xMinYMax meet) into the canvas's
  function layout(): void {
    vw = window.innerWidth;
    vh = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    len = mobileQ.matches ? BAR_LEN_MOBILE : BAR_LEN;
    const box = canvas.getBoundingClientRect();
    const pw = Math.max(1, Math.round(box.width * dpr));
    const ph = Math.max(1, Math.round(box.height * dpr));
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    coolS = sprite(cool);
    warmS = sprite(warm);
    const cb = chart.getBoundingClientRect();
    const vb = chart.viewBox.baseVal;
    const sc =
      vb.width > 0 && vb.height > 0 ? Math.min(cb.width / vb.width, cb.height / vb.height) : 1;
    const ox = cb.left - box.left;
    const oy = cb.top - box.top + (cb.height - (vb.height > 0 ? vb.height : cb.height) * sc);
    stars = [
      ...[...field.querySelectorAll('circle')].map((c) => ({
        c,
        x: num(c, 'cx', 0),
        y: num(c, 'cy', 0),
        warm: c.classList.contains('warm'),
        chart: false,
      })),
      ...[...chart.querySelectorAll<SVGCircleElement>('circle.st')].map((c) => ({
        c,
        x: num(c, 'cx', 0) * sc + ox,
        y: num(c, 'cy', 0) * sc + oy,
        warm: false,
        chart: true,
      })),
    ];
  }

  // the stars are read again when the viewport or the pixel ratio changed, or the skies were redrawn under them
  function stale(): boolean {
    return (
      stars.length === 0 ||
      vw !== window.innerWidth ||
      vh !== window.innerHeight ||
      dpr !== Math.min(window.devicePixelRatio || 1, 2) ||
      stars.some((s) => !s.c.isConnected)
    );
  }

  // a constellation star counts once its group is more than half drawn in
  function lit(c: SVGCircleElement): boolean {
    const g = c.parentElement;
    return !g || !g.hasAttribute('opacity') || num(g, 'opacity', 1) > 0.5;
  }

  // one random star of either sky that `taken` does not rule out; the constellation's only while it shows
  function pick(taken: (s: Star) => boolean): Star | undefined {
    if (stale()) layout();
    const host = chart.parentElement;
    const shows = (el: Element): boolean => parseFloat(getComputedStyle(el).opacity) > 0.5;
    const chartOn = (!host || shows(host)) && shows(chart);
    const pool = stars.filter((s) => (!s.chart || (chartOn && lit(s.c))) && !taken(s));
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function baseOf(c: SVGCircleElement): Base {
    let b = base.get(c);
    if (!b) {
      b = { o: num(c, 'opacity', 1), oText: c.getAttribute('opacity') };
      base.set(c, b);
    }
    return b;
  }

  function restore(d: Dim): void {
    if (d.base.oText === null) d.c.removeAttribute('opacity');
    else d.c.setAttribute('opacity', d.base.oText);
  }

  function spawnSpark(now: number): void {
    if (!ctx) return;
    const s = pick((st) => sparks.some((sp) => sp.x === st.x && sp.y === st.y));
    if (!s) return;
    sparks.push({ x: s.x, y: s.y, warm: s.warm, rot: Math.random() * Math.PI * 2, t0: now });
  }

  function spawnDim(now: number): void {
    const s = pick((st) => dims.some((d) => d.c === st.c));
    if (!s) return;
    dims.push({ c: s.c, base: baseOf(s.c), depth: Math.random() * DIM_MAX, t0: now });
  }

  // the sparks: each one's own square is cleared (its tips never pass half a bar from the centre), then every live one is
  // stamped, adding where they overlap. In over the first half: half size and clear to full size and the peak, on an ease;
  // out over the second: back again. A quarter turn clockwise over the whole.
  function paint(now: number): void {
    if (!ctx) {
      sparks.length = 0;
      return;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const half = len / 2 + PAD + 2;
    for (const s of sparks) ctx.clearRect(s.x - half, s.y - half, half * 2, half * 2);
    ctx.globalCompositeOperation = 'lighter';
    const side = len + 2 * PAD;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      if (!s) continue;
      const t = (now - s.t0) / SPARK_MS;
      if (t >= 1) {
        sparks.splice(i, 1);
        continue;
      }
      const e = t < 0.5 ? smooth(t, 0, 0.5) : 1 - smooth(t, 0.5, 1);
      const size = 0.5 + 0.5 * e;
      const img = s.warm ? warmS : coolS;
      if (!img) continue;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot + SPARK_TURN * t);
      ctx.scale(size, size);
      ctx.globalAlpha = SPARK_PEAK * e;
      ctx.drawImage(img, -side / 2, -side / 2, side, side);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  // the dims: down by the star's depth and back on one sine arch, then the attribute exactly as it was
  function dim(now: number): void {
    for (let i = dims.length - 1; i >= 0; i--) {
      const d = dims[i];
      if (!d) continue;
      const t = (now - d.t0) / DIM_MS;
      if (t >= 1 || !d.c.isConnected) {
        restore(d);
        dims.splice(i, 1);
        continue;
      }
      d.c.setAttribute('opacity', (d.base.o * (1 - d.depth * Math.sin(Math.PI * t))).toFixed(3));
    }
  }

  function frame(now: number): void {
    raf = 0;
    if (!running) return;
    if (now >= nextSpark) {
      spawnSpark(now);
      nextSpark = now + GAP_MIN + Math.random() * GAP_SPAN;
    }
    if (now >= nextDim) {
      spawnDim(now);
      nextDim = now + DIM_GAP_MIN + Math.random() * DIM_GAP_SPAN;
    }
    paint(now);
    dim(now);
    if (sparks.length > 0 || dims.length > 0) {
      raf = requestAnimationFrame(frame);
    } else {
      // nothing alight: sleep until the next one is due
      timer = window.setTimeout(
        () => {
          timer = 0;
          if (running) raf = requestAnimationFrame(frame);
        },
        Math.max(0, Math.min(nextSpark, nextDim) - performance.now()),
      );
    }
  }

  function clear(): void {
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function start(): void {
    if (running || document.hidden) return;
    running = true;
    layout();
    const now = performance.now();
    nextSpark = now + Math.random() * GAP_MIN;
    nextDim = now + Math.random() * DIM_GAP_MIN;
    raf = requestAnimationFrame(frame);
  }

  function stop(): void {
    if (!running) return;
    running = false;
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    if (timer) {
      clearTimeout(timer);
      timer = 0;
    }
    for (const d of dims) restore(d);
    dims.length = 0;
    sparks.length = 0;
    clear();
  }

  return { start, stop };
}
