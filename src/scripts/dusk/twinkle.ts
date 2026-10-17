/**
 * The twinkle: now and then one star, from the field or the constellation, brightens and swells for
 * about a second and settles back. Any number can be mid-twinkle at once. The loop runs only while
 * started (the wiring starts it when the stars are out, the tab is visible and motion is allowed) and
 * sleeps between twinkles instead of spinning frames.
 */

export interface Twinkle {
  /** starts the loop; nothing happens when it already runs or the document is hidden */
  start(): void;
  /** stops the loop and puts every star mid-twinkle back to its own size and brightness */
  stop(): void;
}

/** A star's own radius and opacity, read once from its attributes before the first twinkle touches it, with the attribute text to put back. */
interface Base {
  r: number;
  o: number;
  rText: string;
  oText: string;
}

interface Active {
  c: SVGCircleElement;
  base: Base;
  t0: number;
  dur: number;
}

/** a new twinkle every 1.2 to 2.5s */
const GAP_MIN = 1200;
const GAP_SPAN = 1300;
/** each one lasts 0.8 to 1.2s */
const DUR_MIN = 800;
const DUR_SPAN = 400;
/** at its peak a star is brighter by this (capped at 1) and wider by this share */
const O_UP = 0.5;
const R_UP = 0.6;

const num = (el: Element, name: string, fallback: number): number => {
  const v = parseFloat(el.getAttribute(name) ?? '');
  return Number.isNaN(v) ? fallback : v;
};

export function createTwinkle(field: SVGSVGElement, chart: SVGSVGElement): Twinkle {
  // keyed by element, so a star redrawn on resize is read afresh and a removed one is forgotten
  const base = new WeakMap<SVGCircleElement, Base>();
  const active: Active[] = [];
  let running = false;
  let raf = 0;
  let timer = 0;
  let nextAt = 0;

  function baseOf(c: SVGCircleElement): Base {
    let b = base.get(c);
    if (!b) {
      b = {
        r: num(c, 'r', 1),
        o: num(c, 'opacity', 1),
        rText: c.getAttribute('r') ?? '1',
        oText: c.getAttribute('opacity') ?? '1',
      };
      base.set(c, b);
    }
    return b;
  }

  function restore(a: Active): void {
    a.c.setAttribute('r', a.base.rText);
    a.c.setAttribute('opacity', a.base.oText);
  }

  // one random star of either sky, unless it is already twinkling
  function spawn(now: number): void {
    const stars = [...field.querySelectorAll('circle'), ...chart.querySelectorAll('circle')];
    const c = stars[Math.floor(Math.random() * stars.length)];
    if (!c || active.some((a) => a.c === c)) return;
    active.push({ c, base: baseOf(c), t0: now, dur: DUR_MIN + Math.random() * DUR_SPAN });
  }

  function frame(now: number): void {
    raf = 0;
    if (!running) return;
    if (now >= nextAt) {
      spawn(now);
      nextAt = now + GAP_MIN + Math.random() * GAP_SPAN;
    }
    for (let i = active.length - 1; i >= 0; i--) {
      const a = active[i];
      if (!a) continue;
      const t = (now - a.t0) / a.dur;
      if (t >= 1 || !a.c.isConnected) {
        restore(a);
        active.splice(i, 1);
        continue;
      }
      // up and back on one sine arch
      const e = Math.sin(Math.PI * t);
      a.c.setAttribute('opacity', Math.min(1, a.base.o + O_UP * e).toFixed(3));
      a.c.setAttribute('r', (a.base.r * (1 + R_UP * e)).toFixed(2));
    }
    if (active.length > 0) {
      raf = requestAnimationFrame(frame);
    } else {
      // nothing mid-twinkle: sleep until the next one is due
      timer = window.setTimeout(
        () => {
          timer = 0;
          if (running) raf = requestAnimationFrame(frame);
        },
        Math.max(0, nextAt - performance.now()),
      );
    }
  }

  function start(): void {
    if (running || document.hidden) return;
    running = true;
    nextAt = performance.now() + Math.random() * GAP_MIN;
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
    for (const a of active) restore(a);
    active.length = 0;
  }

  return { start, stop };
}
