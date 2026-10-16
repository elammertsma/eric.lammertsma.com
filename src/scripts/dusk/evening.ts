import { clamp, cssNum, pad } from '@/scripts/dusk/util';

/** The clock's corner as a bird-free zone: its centre and radius for the repulsor, its padded box for the draw cull. */
export interface ClockZone {
  x: number;
  y: number;
  r: number;
  l: number;
  t: number;
  rgt: number;
  b: number;
}

/**
 * The page's live metrics: written by `measure()` and the evening, read by the flock and the moon.
 * hz0/landH0: the fixed horizon the document is laid out on. hz/landH: the live horizon of the
 * active moment.
 */
export interface Layout {
  W: number;
  H: number;
  hz: number;
  hz0: number;
  landH: number;
  landH0: number;
  dpr: number;
  /** each moment's rule, in document pixels under the fixed horizon */
  tops: number[];
  nightTop: number;
  docEnd: number;
  perchLift: number;
  clockZone: ClockZone;
  sy: number;
  sun: number;
  moment: number;
}

/** Whether animating is worth anything: the tab is visible and the canvas is on screen. */
export interface Presence {
  hidden: boolean;
  onscreen: boolean;
}

export function createLayout(): Layout {
  return {
    W: 0,
    H: 0,
    hz: 0,
    hz0: 0,
    landH: 1,
    landH0: 1,
    dpr: 1,
    tops: [],
    nightTop: 1,
    docEnd: 1,
    perchLift: 2,
    clockZone: { x: -1e4, y: -1e4, r: 0, l: 0, t: 0, rgt: 0, b: 0 },
    sy: 0,
    sun: 1,
    moment: 0,
  };
}

export interface EveningElements {
  root: HTMLElement;
  /** `canvas#flock`: sized to the viewport by `measure()` */
  canvas: HTMLCanvasElement;
  /** `#clock`: the time */
  clock: HTMLElement;
  /** `.clock`: the corner the birds keep clear of */
  clockEl: Element;
  footEl: HTMLElement;
  /** `section[data-moment]`, in order */
  sections: Element[];
  /** `.moments a`, in the same order */
  navLinks: Element[];
}

export interface EveningDeps extends EveningElements {
  layout: Layout;
  rm: MediaQueryList;
  mobileQ: MediaQueryList;
  /** the word is rastered for the live horizon: called when that moves or the page is re-measured */
  invalidateWord: () => void;
}

export interface Evening {
  /** the horizon of moment `m` in pixels, from `--hz-<m>` */
  horizonFor(m: number): number;
  measure(): void;
  /** --sun, the clock, the active moment, the nav's aria-current and the live horizon, from the scroll position */
  evening(): void;
}

/** Reduced motion: the sun per moment, with no scroll-driven sunset to read it from. */
const STILL_SUN: readonly number[] = [1, 0.45, 0.2, 0, 0, 0];

/** The horizon of moment `m` in pixels for a viewport `H` tall: `--hz-<m>` is a vh value. */
export function horizonAt(m: number, H: number, mobile: boolean): number {
  const v = cssNum(`--hz-${m}`, mobile ? 40 : 62);
  return Math.round((H * v) / 100);
}

export function createEvening(deps: EveningDeps): Evening {
  const { root, canvas, clock, clockEl, footEl, sections, navLinks, layout: L, rm, mobileQ } = deps;

  const horizonFor = (m: number): number => horizonAt(m, L.H, mobileQ.matches);

  function setHorizon(m: number, force: boolean): void {
    root.style.setProperty('--horizon', `var(--hz-${m})`);
    const next = horizonFor(m);
    if (next !== L.hz || force) {
      L.hz = next;
      L.landH = L.H - L.hz;
      deps.invalidateWord();
    }
  }

  function measure(): void {
    L.W = window.innerWidth;
    L.H = window.innerHeight;
    L.hz0 = horizonFor(0);
    L.landH0 = L.H - L.hz0;
    setHorizon(L.moment, true);
    L.dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(L.W * L.dpr);
    canvas.height = Math.round(L.H * L.dpr);
    canvas.style.width = `${L.W}px`;
    canvas.style.height = `${L.H}px`;
    // so the last eyebrow stops --stop-pad under the horizon at the page's end
    root.style.setProperty('--foot-h', `${footEl.offsetHeight}px`);
    const sy0 = window.scrollY;
    L.tops = sections.map((s) =>
      Math.round((s.querySelector('.rule') ?? s).getBoundingClientRect().top + sy0 - L.hz0),
    );
    L.docEnd = Math.max(1, root.scrollHeight - L.H);
    L.nightTop = Math.max(1, L.tops[4] ?? 0);
    root.style.setProperty('--night-y', `${L.nightTop}px`);
    L.perchLift = cssNum('--perch-lift', 2);
    // the clock's corner is a bird-free zone: its box plus a margin, as a repulsor like the pointer
    const cr = clockEl.getBoundingClientRect();
    const zone = cssNum('--clock-zone', 24);
    L.clockZone = {
      x: (cr.left + cr.right) / 2,
      y: (cr.top + cr.bottom) / 2,
      r: Math.hypot(cr.width, cr.height) / 2 + zone,
      l: cr.left - zone,
      t: cr.top - zone,
      rgt: cr.right + zone,
      b: cr.bottom + zone,
    };
    deps.invalidateWord();
  }

  function evening(): void {
    L.sy = window.scrollY;
    let moment = 0;
    L.tops.forEach((top, i) => {
      if (L.sy >= top - L.landH0 * 0.45) moment = i;
    });
    L.moment = moment;
    const sun = rm.matches ? (STILL_SUN[moment] ?? 0) : clamp(1 - L.sy / L.nightTop, 0, 1);
    L.sun = sun;
    root.style.setProperty('--sun', sun.toFixed(4));
    // 17:42 at golden hour, 21:06 at nightfall, then on to 21:44 by the end of the page
    const mins =
      17 * 60 +
      42 +
      Math.round((1 - sun) * 204) +
      (sun === 0
        ? Math.round(clamp((L.sy - L.nightTop) / Math.max(1, L.docEnd - L.nightTop), 0, 1) * 38)
        : 0);
    const label = `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;
    if (clock.textContent !== label) clock.textContent = label;
    if (root.dataset.moment !== String(moment)) {
      root.dataset.moment = String(moment);
      navLinks.forEach((a, i) => {
        if (i === moment) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
      setHorizon(moment, false);
    }
  }

  return { horizonFor, measure, evening };
}
