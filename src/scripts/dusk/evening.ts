import { clamp, cssNum, pad, smooth } from '@/scripts/dusk/util';

/** The clock's corner: its centre and radius for the flock's gentle repulsor, its padded box for seeding clear of it. */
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
 * hz0/landH0: the fixed horizon the document is laid out on. hz/landH: the live horizon, which
 * follows the scroll continuously (stepped per moment under reduced motion).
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
  /** the nav's corner, kept mostly clear the same way */
  navZone: ClockZone;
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
    navZone: { x: -1e4, y: -1e4, r: 0, l: 0, t: 0, rgt: 0, b: 0 },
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
  /** `.clock`: the corner the birds keep mostly clear of */
  clockEl: Element;
  /** `.moments`: the nav, the other corner they keep mostly clear of */
  navEl: Element;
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

/** A moment flips when the scroll reaches this far below the fixed horizon of its rule. */
const FLIP = 0.45;
/** The horizon glides from one moment's to the next over this much land height of scroll, ending at the flip. */
const GLIDE = 0.9;
/**
 * A moment's rest, in land heights of scroll after its flip, before the glide to the next may begin: `--hold-<m>`,
 * 0 when unset. The night has one, so the constellation stays in full view for a stretch of scroll once it has
 * drawn in; its section is sized in CSS so the scroll distance exists (#night's min-height in Evening.astro).
 */
function holdAt(m: number): number {
  return Math.max(0, cssNum(`--hold-${m}`, 0));
}

export function createEvening(deps: EveningDeps): Evening {
  const {
    root,
    canvas,
    clock,
    clockEl,
    navEl,
    footEl,
    sections,
    navLinks,
    layout: L,
    rm,
    mobileQ,
  } = deps;

  const horizonFor = (m: number): number => horizonAt(m, L.H, mobileQ.matches);

  // the moment for a scroll position: the last one whose flip the scroll has passed
  function momentAt(sy: number): number {
    let moment = 0;
    L.tops.forEach((top, i) => {
      if (sy >= top - L.landH0 * FLIP) moment = i;
    });
    return moment;
  }

  // each moment's rest after its flip, read with the layout
  let holds: number[] = [];

  // the live horizon: a continuous value, blended between consecutive moments' horizons with a smoothstep over the
  // 0.9 land heights of scroll before each flip, so the sky glides rather than steps. A moment with a hold keeps its
  // horizon for that much scroll after its flip first: the glide to the next begins no earlier, and ends at the next
  // flip as always (so it shortens only if the section is shorter than the hold and the glide together, which the CSS
  // prevents). Reduced motion keeps the step.
  function horizonAtScroll(sy: number, moment: number): number {
    if (rm.matches) return horizonFor(moment);
    let hz = horizonFor(0);
    for (let i = 1; i < L.tops.length; i++) {
      const flip = (L.tops[i] ?? 0) - L.landH0 * FLIP;
      const rest = (L.tops[i - 1] ?? 0) - L.landH0 * FLIP + L.landH0 * (holds[i - 1] ?? 0);
      const start = Math.max(flip - L.landH0 * GLIDE, rest);
      const t = smooth(sy, start, Math.max(start + 1, flip));
      if (t <= 0) break;
      hz += (horizonFor(i) - hz) * t;
    }
    return Math.round(hz);
  }

  function setHorizon(px: number): void {
    if (px === L.hz) return;
    L.hz = px;
    L.landH = L.H - px;
    root.style.setProperty('--horizon', `${px}px`);
  }

  function measure(): void {
    L.W = window.innerWidth;
    L.H = window.innerHeight;
    L.hz0 = horizonFor(0);
    L.landH0 = L.H - L.hz0;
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
    holds = sections.map((_, i) => holdAt(i));
    L.docEnd = Math.max(1, root.scrollHeight - L.H);
    L.nightTop = Math.max(1, L.tops[4] ?? 0);
    root.style.setProperty('--night-y', `${L.nightTop}px`);
    L.sy = sy0;
    L.moment = momentAt(sy0);
    L.hz = -1;
    setHorizon(horizonAtScroll(sy0, L.moment));
    L.perchLift = cssNum('--perch-lift', 2);
    // the clock's corner: its box plus a margin, a gentle repulsor like the pointer
    const zone = cssNum('--clock-zone', 24);
    const zoneOf = (el: Element): ClockZone => {
      const cr = el.getBoundingClientRect();
      return {
        x: (cr.left + cr.right) / 2,
        y: (cr.top + cr.bottom) / 2,
        r: Math.hypot(cr.width, cr.height) / 2 + zone,
        l: cr.left - zone,
        t: cr.top - zone,
        rgt: cr.right + zone,
        b: cr.bottom + zone,
      };
    };
    L.clockZone = zoneOf(clockEl);
    L.navZone = zoneOf(navEl);
  }

  function evening(): void {
    L.sy = window.scrollY;
    const moment = momentAt(L.sy);
    L.moment = moment;
    const sun = rm.matches ? (STILL_SUN[moment] ?? 0) : clamp(1 - L.sy / L.nightTop, 0, 1);
    L.sun = sun;
    // the sky's --sun only under reduced motion or without scroll timelines: elsewhere the scroll-driven sunset in
    // Evening.astro computes the same value and outranks this inline one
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
    }
    setHorizon(horizonAtScroll(L.sy, moment));
  }

  return { horizonFor, measure, evening };
}
