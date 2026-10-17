import type { Layout, Presence } from '@/scripts/dusk/evening';
import { clamp, cssNum, cssText, seededRandom, smooth } from '@/scripts/dusk/util';

/** One of the sky's mills, as a roost: its element and the sails' rotation from `Sky.astro`. */
export interface RoostMill {
  el: Element;
  /** the big mill: 64-unit sails on a hub at (60,73); a small one: 56-unit sails on (60,75) */
  big: boolean;
  /** the sails' rotation in degrees */
  rot: number;
}

export interface FlockDeps {
  ctx: CanvasRenderingContext2D;
  layout: Layout;
  presence: Presence;
  rm: MediaQueryList;
  mobileQ: MediaQueryList;
  /** `#roost [data-wire]`, in order: the ledger's hairlines the birds roost on */
  wires: Element[];
  /** the roost section: its title rising from the fold releases the word */
  roostSection: Element;
  /** the mills in the sky, the big one first: the rest of the flock roosts on their sails and caps */
  mills: RoostMill[];
}

export interface Flock {
  /** seeds every bird: its keys, its place in the stream or the E, the lit ones and the roost plan */
  seed(): void;
  /** seeds once; a later resize keeps the flock where it is and re-lays the landscape roosts */
  seedIfFresh(): void;
  /** the word must be re-rastered before the next frame: the page was re-measured, or the real font arrived */
  invalidateWord(): void;
  rasterWord(): void;
  /** the resting E birds move straight to their (re-rastered) points: used when the real font arrives */
  snapEarly(): void;
  /** a jump (a nav click, a dragged scrollbar): fast-forward the evening so no bird is caught mid-air over text */
  settle(): void;
  /** reduced motion: the still state for this scroll position, drawn once */
  still(): void;
  /** reduced motion: one `still()` on the next frame, then `after`, coalescing a burst of scroll events */
  stillSoon(after: () => void): void;
  draw(): void;
  /** starts the frame loop if it is not running: it runs every frame while the tab is visible and the canvas on screen */
  run(): void;
  /** drops a pending frame (the tab hid, or the motion preference changed) */
  cancel(): void;
  pointer(x: number, y: number): void;
  pointerLeft(): void;
}

/** A point of the rastered word, with the outward normal at the glyph's edge (zero inside). */
interface WordPoint {
  x: number;
  y: number;
  nx: number;
  ny: number;
}

interface Bird {
  /** its index: a stray's drift phase */
  i: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** arrival target */
  ax: number;
  ay: number;
  /** its place along the arriving stream, 0 at the far end and 1 near the word: its phase in the band's slow wave */
  sf: number;
  /** its point in the word, and the key that picks it */
  pt: WordPoint | null;
  wKey: number;
  /** perch slot: which hairline, and where along it */
  wireI: number;
  wireF: number;
  /** its landscape roost: a slot in the reeds or on a mill, and its own small offset from it */
  rI: number;
  rjx: number;
  rjy: number;
  perched: boolean;
  lit: boolean;
  /** no landing before this time: a hop goes up and comes straight back down */
  hopT: number;
  /** stays on the ledger; everyone else roosts in the landscape */
  stay: boolean;
  /** seconds after the roost begins before it peels off toward its roost */
  delay: number;
  /** already condensed into the E at the top of the page */
  early: boolean;
  /** a perched bird's height and the way it faces (most face the text) */
  bsz: number;
  bfc: number;
  /** on the wing: its size (its tier of --bird-h), its wingbeat phase (0 to 1) and rate (beats a second), and the time a glide ends */
  u: number;
  ph: number;
  rate: number;
  glide: number;
  /** the word is a flock, not a stamp: the offset from its glyph point, its kind (0 core, 1 fringe, 2 stray) and the keys that set them */
  jx: number;
  jy: number;
  kind: 0 | 1 | 2;
  jKey: number;
  jKey2: number;
  jKey3: number;
  /** its grid cell this frame */
  cell: number;
}

interface Phases {
  arrive: number;
  wordW: number;
  roost: number;
  hold: number;
}

interface Point {
  x: number;
  y: number;
}

// a perched starling at unit height, feet at the origin, bill toward +x: tail, back, nape, crown, bill, throat, breast, belly, feet, vent
const BIRD: readonly Point[] = [
  { x: -0.62, y: 0.08 },
  { x: -0.44, y: 0.26 },
  { x: -0.16, y: 0.6 },
  { x: 0.1, y: 0.84 },
  { x: 0.24, y: 0.98 },
  { x: 0.38, y: 0.94 },
  { x: 0.62, y: 0.8 },
  { x: 0.4, y: 0.72 },
  { x: 0.4, y: 0.46 },
  { x: 0.26, y: 0.2 },
  { x: 0.1, y: 0.04 },
  { x: -0.1, y: 0.04 },
  { x: -0.3, y: 0.1 },
  { x: -0.56, y: 0 },
];

/**
 * A starling on the wing, seen from below at unit length, heading +x: the head at +0.5 and the tail at -0.5 on the
 * axis, and one wing (mirrored for the other) as its wrist, its tip and the trailing edge where it meets the body.
 * Four of them make a wingbeat: wings up (narrow, swept back), level at the top of the downstroke, down (forward),
 * level again on the upstroke.
 */
interface Wing {
  wx: number;
  wy: number;
  tx: number;
  ty: number;
  ix: number;
  iy: number;
}
const WING_UP: Wing = { wx: 0.12, wy: 0.14, tx: -0.45, ty: 0.46, ix: -0.3, iy: 0.14 };
const WING_LEVEL: Wing = { wx: 0.1, wy: 0.16, tx: -0.1, ty: 0.72, ix: -0.3, iy: 0.22 };
const WING_DOWN: Wing = { wx: 0.1, wy: 0.16, tx: 0.1, ty: 0.58, ix: -0.28, iy: 0.2 };
const WING_BACK: Wing = { wx: 0.1, wy: 0.16, tx: -0.26, ty: 0.68, ix: -0.3, iy: 0.2 };
const WING: readonly Wing[] = [WING_UP, WING_LEVEL, WING_DOWN, WING_BACK];
const HEAD = 0.5;
const TAIL = -0.5;

/**
 * A mill's geometry in its 120 by 140 viewBox (see Sky.astro): the hub and the sails' length; the lattice on each
 * spar's +x side, from its outer edge `latX0` at `latF0` of the length to `latX1` at `latF1`; the cap's cubic; and
 * how many perches a sail and the cap take.
 */
interface MillGeom {
  hubX: number;
  hubY: number;
  len: number;
  latF0: number;
  latX0: number;
  latF1: number;
  latX1: number;
  cap: readonly [number, number, number, number, number, number, number, number];
  nSail: number;
  nCap: number;
}
const BIG_GEOM: MillGeom = {
  hubX: 60,
  hubY: 73,
  len: 64,
  latF0: 18 / 64,
  latX0: 11.6,
  latF1: 61 / 64,
  latX1: 9.6,
  cap: [49.5, 81, 50, 67, 70, 67, 70.5, 81],
  nSail: 8,
  nCap: 6,
};
const SMALL_GEOM: MillGeom = {
  hubX: 60,
  hubY: 75,
  len: 56,
  latF0: 16 / 56,
  latX0: 10,
  latF1: 54 / 56,
  latX1: 8.4,
  cap: [50, 83, 51, 69, 69, 69, 70, 83],
  nSail: 4,
  nCap: 2,
};
const slotsOf = (g: MillGeom): number => g.nSail * 4 + g.nCap;
/** a perched bird's height in the landscape, as a share of --roost-h (the ledger's birds are drawn at the text's scale) */
const REED_SCALE = 0.62;
const MILL_SCALE = 0.5;

const CELL = 26;
/** the shares of the landscape roost: the reed bed, the big mill, the small mills */
const REED_SHARE = 0.55;
const BIG_SHARE = 0.3;
/** the arriving band's slow wave, as a share of the viewport height */
const STREAM_AMP = 0.06;

/** The boids: a stream that writes "Eric" over the sky, then roosts on the ledger's hairlines and in the landscape. */
export function createFlock({
  ctx,
  layout,
  presence,
  rm,
  mobileQ,
  wires,
  roostSection,
  mills,
}: FlockDeps): Flock {
  const COL_DARK = cssText('--color-sil', '#0b0a14'); // a bird against the sky
  const COL_SLATE = cssText('--color-roost', '#334155'); // a bird perched on the land
  const COL_LIT = cssText('--color-lit', '#ffa640'); // the few lit ones
  const ROOST_H = cssNum('--roost-h', 12);
  const BIRD_H = cssNum('--bird-h', 7);
  const EARLY = cssNum('--early', 0.25); // the share of the flock already condensed into the E at the top of the page
  const STRAY = cssNum('--stray', 0.04); // the share of the word's birds that drift as strays near their letter
  const N = mobileQ.matches ? 900 : 3000;
  const SZ = mobileQ.matches ? 0.75 : 1;

  const birds: Bird[] = [];
  for (let i = 0; i < N; i++) {
    birds.push({
      i,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      ax: 0,
      ay: 0,
      sf: 0,
      pt: null,
      wKey: 0,
      wireI: 0,
      wireF: 0,
      rI: -1,
      rjx: 0,
      rjy: 0,
      perched: false,
      lit: false,
      hopT: 0,
      stay: false,
      delay: 0,
      early: false,
      bsz: 0,
      bfc: 1,
      u: BIRD_H * SZ,
      ph: 0,
      rate: 11,
      glide: 0,
      jx: 0,
      jy: 0,
      kind: 0,
      jKey: 0,
      jKey2: 0,
      jKey3: 0,
      cell: 0,
    });
  }

  // word points: all of them, those in the E, and those in "ric"
  let wordPts: WordPoint[] = [];
  let eIdx: WordPoint[] = [];
  let oIdx: WordPoint[] = [];
  let wordDirty = true;
  // the word is rastered once for the fixed horizon; these map a raster point to the live horizon's word, which
  // sits on the same baseline and takes the same share of the sky, so no scroll re-rasters it
  let rS = 1;
  let rB = 0;
  let rCx = 0;
  let wordWFrac = 0.4;
  let wordDy = 0;
  let wsc = 1;
  let wx0 = 0;
  let wy0 = 0;
  // the arriving stream's normal: the band's slow wave runs across it
  let snx = 0;
  let sny = 1;
  let mouseX = -1e4;
  let mouseY = -1e4;
  let tNow = 0;
  let rafId = 0;
  let last = 0;
  let lastHop = 0;
  let seeded = false;
  // the roost phase: when it began (birds peel off over the next 2.5 s), and whether the picture must be redrawn
  let roosting = false;
  let roostT0 = 0;
  let redraw = true;
  let lastSy = -1;
  let lastHz = -1;

  // the landscape roosts: x along the viewport, the height of the feet above the live horizon, and the size of a
  // bird perched there (smaller on the far mills). The reed slots come first, then the big mill's, then the small mills'.
  const rsX = new Float32Array(N + 128);
  const rsDy = new Float32Array(N + 128);
  const rsSz = new Float32Array(N + 128);
  let nRoost = 0;
  let nReed = 0;
  const bigMill = mills.find((m) => m.big);
  const nBig = bigMill ? slotsOf(BIG_GEOM) : 0;
  const nSmall = mills.filter((m) => !m.big).length * slotsOf(SMALL_GEOM);

  // the neighbour grid: birds sorted into cells by counting sort, rebuilt every step
  let cellStart = new Int32Array(1);
  const cellItems: Bird[] = birds.slice();

  // the word's size and baseline for a sky `hz` tall (see rasterWord), and the map from the raster to the live word
  const wordSize = (hz: number): number => Math.min(layout.W * wordWFrac, hz * 0.78);
  const wordBase = (hz: number): number => hz - Math.max(22, hz * 0.09) - wordDy;
  function wordFit(): void {
    wsc = wordSize(layout.hz) / Math.max(1, rS);
    wx0 = rCx * (1 - wsc);
    wy0 = wordBase(layout.hz) - rB * wsc;
  }

  function seed(): void {
    const m = mobileQ.matches;
    for (const b of birds) {
      b.early = Math.random() < EARLY;
      b.wKey = Math.random();
      b.jKey = Math.random();
      b.jKey2 = Math.random();
      b.jKey3 = Math.random();
      // its wingbeat, 9 to 13 a second from its own phase, and its size: most small, a few large, so the flock has depth
      b.rate = 9 + Math.random() * 4;
      b.ph = Math.random();
      b.glide = 0;
      const tier = Math.random();
      b.u = BIRD_H * SZ * (tier < 0.6 ? 0.8 : tier < 0.9 ? 1 : 1.25);
      // when the roost begins it peels off with one of five groups, over 2.5 s
      b.delay = Math.min(2.5, ((Math.random() * 5) | 0) * 0.55 + Math.random() * 0.35);
    }
    if (wordDirty) rasterWord();
    else {
      wordFit();
      assignWord();
    }
    const { W, H, hz } = layout;
    const zone = layout.clockZone;
    // the stream enters top right, under the clock's corner; a quarter of the flock has already condensed into the E
    const x0 = W * 1.04;
    const y0 = m ? H * 0.12 : H * 0.06;
    // it ends over "ri", clear of the E
    const x1 = W * 0.6;
    const y1 = m ? hz * 0.5 : hz * 0.45;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    snx = -uy;
    sny = ux;
    const lat0 = H * (m ? 0.1 : 0.17);
    const lat1 = H * (m ? 0.065 : 0.11);
    for (const b of birds) {
      b.perched = false;
      b.stay = false;
      b.rI = -1;
      b.lit = Math.random() < 0.025;
      b.bsz = ROOST_H * (0.85 + Math.random() * 0.35);
      b.bfc = Math.random() < 0.7 ? -1 : 1;
      if (b.early && b.pt) {
        b.x = b.ax + (Math.random() - 0.5) * 2;
        b.y = b.ay + (Math.random() - 0.5) * 2;
        b.vx = Math.random() - 0.5;
        b.vy = (Math.random() - 0.5) * 0.4;
        continue;
      }
      // a band of starlings, not a line: three overlapping lobes along the stream, each a soft clump, spread wider
      // across it toward the far end where the band fans out of the distance
      const lr = Math.random();
      const centre = lr < 0.3 ? 0.18 : lr < 0.65 ? 0.5 : 0.82;
      const f = clamp(centre + (Math.random() + Math.random() - 1) * 0.36, 0, 1);
      const lat = (Math.random() + Math.random() - 1) * (lat0 + (lat1 - lat0) * f);
      b.sf = f;
      b.x = x0 + dx * f + snx * lat;
      b.y = y0 + dy * f + sny * lat;
      if (b.y < zone.b && b.x > zone.l) b.y = zone.b + Math.random() * 30;
      const sp = 70 + Math.random() * 50;
      const ang = Math.atan2(uy, ux) + (Math.random() - 0.5) * 0.5;
      b.vx = Math.cos(ang) * sp;
      b.vy = Math.sin(ang) * sp;
      // where it settles once arrived: the same band, a little further along and lower, drawn slightly tighter
      const g = clamp(f + 0.06 + (Math.random() - 0.5) * 0.1, 0, 1);
      b.ax = x0 - W * 0.02 + dx * g + snx * lat * 0.85;
      b.ay = y0 + H * 0.04 + dy * g + sny * lat * 0.85;
    }
    // the roost: one or two uneven clusters per hairline, densest under "Experience" and thinning role by role until the
    // last rule holds one or two birds; sitting in the right half of the rule, toward the row's figure; one lit bird in
    // about half the clusters, never two. Everyone else roosts in the landscape.
    const plan: readonly (readonly [number, number, number])[] = m
      ? [
          [2, 5, 7],
          [1, 4, 5],
          [1, 3, 4],
          [1, 2, 3],
          [1, 1, 2],
        ]
      : [
          [2, 7, 10],
          [2, 5, 8],
          [1, 4, 6],
          [1, 3, 4],
          [1, 1, 2],
        ];
    const pitch = cssNum('--roost-pitch', 8);
    const slots: { k: number; f: number }[] = [];
    const litSlot = new Set<number>();
    plan.forEach(([nc, lo, hi], k) => {
      const wire = wires[k];
      if (!wire) return;
      const r = wire.getBoundingClientRect();
      const rw = r.width > 10 ? r.width : W - 40;
      const band = 0.46 / nc;
      const off = Math.random() * 0.03;
      for (let c = 0; c < nc; c++) {
        const count = lo + ((Math.random() * (hi - lo + 1)) | 0);
        const span = (count * pitch * 1.15) / rw;
        const f0 = 0.5 + off + band * c + Math.random() * Math.max(0, band - span - 0.02);
        const first = slots.length;
        let x = 0;
        for (let j = 0; j < count; j++) {
          slots.push({ k, f: f0 + x / rw });
          x += pitch * (0.7 + Math.random() * 0.7) + (Math.random() < 0.15 ? pitch : 0);
        }
        if (Math.random() < 0.5) litSlot.add(first + ((Math.random() * count) | 0));
      }
    });
    const stride = Math.max(1, Math.floor(N / Math.max(1, slots.length)));
    for (let j = 0; j < slots.length; j++) {
      const slot = slots[j];
      const b = birds[j * stride];
      if (!slot || !b) break;
      b.stay = true;
      b.wireI = slot.k;
      b.wireF = clamp(slot.f, 0, 1);
      b.lit = litSlot.has(j);
    }
    // the landscape: everyone else, roughly 55% to the reed bed, 30% to the big mill's sails and cap, 15% to the small
    // mills. A reed bird has a slot of its own; the mills' slots are shared, each bird a little off its own.
    nReed = 0;
    for (const b of birds) {
      if (b.stay) continue;
      const r = Math.random();
      let g = r < REED_SHARE ? 0 : r < REED_SHARE + BIG_SHARE ? 1 : 2;
      if (g === 1 && !nBig) g = nSmall ? 2 : 0;
      if (g === 2 && !nSmall) g = nBig ? 1 : 0;
      b.rI = -1 - g;
      if (g === 0) nReed++;
    }
    layoutRoosts();
    let iReed = 0;
    let kBig = 0;
    let kSmall = 0;
    for (const b of birds) {
      if (b.stay) continue;
      if (b.rI === -1) b.rI = iReed++;
      else if (b.rI === -2) b.rI = nReed + (kBig++ % Math.max(1, nBig));
      else b.rI = nReed + nBig + (kSmall++ % Math.max(1, nSmall));
      const sz = rsSz[b.rI] ?? 1;
      b.bsz *= sz;
      const shared = b.rI >= nReed;
      b.rjx = shared ? (Math.random() - 0.5) * 3 * sz : 0;
      b.rjy = shared ? -Math.random() * 2 * sz : 0;
    }
  }

  // the landscape's perches, from the live page: the reed bed along the full width, feet 2 to 6px above the horizon,
  // in dense clumps where the bed is thick and thinner between; the mills' sails and caps, from their boxes. Seeded,
  // so a resize re-lays the same bed. Heights are kept above the horizon, so the slots ride with the sky.
  function layoutRoosts(): void {
    const { W } = layout;
    const rnd = seededRandom(1717);
    let n = 0;
    const put = (x: number, dy: number, sz: number): void => {
      if (n >= rsX.length) return;
      rsX[n] = x;
      rsDy[n] = dy;
      rsSz[n] = sz;
      n++;
    };
    const nClump = 10 + ((rnd() * 5) | 0);
    const clumps: number[] = [];
    for (let j = 0; j < nClump; j++) clumps.push(rnd() * W);
    for (let j = 0; j < nReed; j++) {
      let x = rnd() * W;
      if (rnd() >= 0.15) {
        x = (clumps[(rnd() * nClump) | 0] ?? W / 2) + (rnd() + rnd() + rnd() - 1.5) * W * 0.04;
      }
      put(clamp(x, 6, W - 6), 2 + rnd() * 4, REED_SCALE);
    }
    const bigH = bigMill ? bigMill.el.getBoundingClientRect().height : cssNum('--mill-h', 124);
    if (bigMill) millSlots(bigMill, bigH, put);
    for (const mill of mills) if (!mill.big) millSlots(mill, bigH, put);
    nRoost = n;
    // the layer reaches from the horizon to the tallest perch plus a bird
    let top = 0;
    for (let j = 0; j < n; j++) top = Math.max(top, rsDy[j] ?? 0);
    layerH = Math.ceil(top + ROOST_H * 1.3 + layout.perchLift + 8);
    layerDirty = true;
  }

  // perches along the upper edge of each sail, from 35% to 95% of its length, and along the cap, in page pixels from
  // the mill's box. The lattice hangs on each spar's +x side: where that side faces up the birds sit on its outer edge,
  // else on the bare spar. A bird perched on a far mill is drawn to the mill's scale.
  function millSlots(
    mill: RoostMill,
    bigH: number,
    put: (x: number, dy: number, sz: number) => void,
  ): void {
    const g = mill.big ? BIG_GEOM : SMALL_GEOM;
    const r = mill.el.getBoundingClientRect();
    const s = r.height / 140;
    const sz = MILL_SCALE * clamp(r.height / Math.max(1, bigH), 0.5, 1);
    const at = (vx: number, vy: number): void => {
      put(r.left + vx * s, (140 - vy) * s, sz);
    };
    for (let k = 0; k < 4; k++) {
      const th = ((mill.rot + 90 * k) * Math.PI) / 180;
      const dx = Math.sin(th);
      const dy = -Math.cos(th);
      const latticeUp = dx < 0;
      const nx = latticeUp ? Math.cos(th) : -Math.cos(th);
      const ny = latticeUp ? Math.sin(th) : -Math.sin(th);
      for (let j = 0; j < g.nSail; j++) {
        const f = 0.35 + (0.6 * j) / (g.nSail - 1);
        const edge = latticeUp
          ? g.latX0 + ((g.latX1 - g.latX0) * (f - g.latF0)) / (g.latF1 - g.latF0)
          : 1;
        const off = edge + 0.6;
        at(g.hubX + dx * g.len * f + nx * off, g.hubY + dy * g.len * f + ny * off);
      }
    }
    const [x0, y0, x1, y1, x2, y2, x3, y3] = g.cap;
    for (let j = 0; j < g.nCap; j++) {
      const t = (j + 0.5) / g.nCap;
      const mt = 1 - t;
      const a = mt * mt * mt;
      const b = 3 * mt * mt * t;
      const c = 3 * mt * t * t;
      const d = t * t * t;
      at(a * x0 + b * x1 + c * x2 + d * x3, a * y0 + b * y1 + c * y2 + d * y3 - 0.6);
    }
  }

  // the word, rastered for the fixed horizon: its size is a share of that sky, its baseline a little above the reeds
  function rasterWord(): void {
    const W = Math.max(1, layout.W);
    const hz = Math.max(1, layout.hz0);
    wordWFrac = cssNum('--word-w', 0.4);
    wordDy = cssNum('--word-dy', 0);
    const c = document.createElement('canvas');
    c.width = W;
    c.height = hz;
    const g = c.getContext('2d');
    if (!g) {
      wordDirty = false;
      return;
    }
    const size = wordSize(hz);
    g.font = `700 ${size}px "IBM Plex Sans Condensed", "Arial Narrow", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#fff';
    // the word sits up and to the right of center so the big mill clears the E
    const dx = cssNum('--word-dx', 0);
    const cx = W * 0.5 + dx;
    const base = wordBase(hz);
    g.fillText('Eric', cx, base);
    const eMax = cx - g.measureText('Eric').width / 2 + g.measureText('E').width + 2; // the E's right edge
    const d = g.getImageData(0, 0, W, hz).data;
    const step = W > 800 ? 3 : 2;
    const al = (x: number, y: number): number =>
      x < 0 || y < 0 || x >= W || y >= hz ? 0 : (d[(y * W + x) * 4 + 3] ?? 0);
    const pts: WordPoint[] = [];
    const inE: WordPoint[] = [];
    const inRest: WordPoint[] = [];
    for (let y = 0; y < hz; y += step) {
      for (let x = 0; x < W; x += step) {
        if (al(x, y) <= 120) continue;
        // the outward normal where the glyph ends within 5px, so a fringe bird knows which way is out
        let nx = (al(x + 5, y) <= 120 ? 1 : 0) - (al(x - 5, y) <= 120 ? 1 : 0);
        let ny = (al(x, y + 5) <= 120 ? 1 : 0) - (al(x, y - 5) <= 120 ? 1 : 0);
        const nl = Math.hypot(nx, ny);
        if (nl) {
          nx /= nl;
          ny /= nl;
        }
        const p: WordPoint = { x, y, nx, ny };
        pts.push(p);
        (x < eMax ? inE : inRest).push(p);
      }
    }
    wordPts = pts;
    eIdx = inE;
    oIdx = inRest;
    rS = size;
    rB = base;
    rCx = cx;
    wordFit();
    assignWord();
    wordDirty = false;
  }

  // the early birds take points in the E; the rest fill the word so its density stays even. Each bird's key picks
  // its point, so a re-raster keeps it in the same place. An early bird's arrival target is its point, so it holds
  // the E from the first frame. Then the flock's looseness: every bird sits a little off its point; at the glyph's edge
  // most birds scatter outward 4 to 10px, thinning with distance, so the edge is soft while the core stays crisp; a few
  // percent are strays that drift within 40px of their letter.
  function assignWord(): void {
    const n = wordPts.length;
    if (!n) {
      for (const b of birds) b.pt = null;
      return;
    }
    const sE = eIdx.length / n;
    const pE = eIdx.length ? clamp((sE - EARLY) / (1 - EARLY), 0, 1) : 0;
    const at = (arr: WordPoint[], k: number): WordPoint | undefined =>
      arr[Math.min(arr.length - 1, (k * arr.length) | 0)];
    const lo = cssNum('--fringe-lo', 4);
    const hi = cssNum('--fringe-hi', 10);
    const fp = cssNum('--fringe-p', 0.6);
    const sr = cssNum('--stray-r', 40);
    const jit = cssNum('--jitter', 1.2);
    for (const b of birds) {
      const k = b.wKey;
      let p: WordPoint | undefined;
      if (b.early && eIdx.length) p = at(eIdx, k);
      else if (!oIdx.length || k < pE) p = at(eIdx, eIdx.length ? (k / Math.max(pE, 1e-6)) % 1 : 0);
      else p = at(oIdx, (k - pE) / (1 - pE));
      b.pt = p ?? null;
      if (!p) continue;
      const r1 = b.jKey;
      const r2 = b.jKey2;
      const r3 = b.jKey3;
      let ox = (r2 - 0.5) * 2 * jit;
      let oy = (r3 - 0.5) * 2 * jit;
      b.kind = 0;
      if (r1 < STRAY) {
        const a = r2 * 6.2832;
        const dd = sr * (0.35 + 0.65 * r3);
        ox = Math.cos(a) * dd;
        oy = Math.sin(a) * dd;
        b.kind = 2;
      } else if ((p.nx || p.ny) && r1 < STRAY + fp) {
        const dd = lo + (hi - lo) * r2 ** 1.6;
        const tw = (r3 - 0.5) * 4;
        ox = p.nx * dd - p.ny * tw;
        oy = p.ny * dd + p.nx * tw;
        b.kind = 1;
      }
      b.jx = ox;
      b.jy = oy;
      if (b.early) {
        b.ax = p.x * wsc + wx0 + ox;
        b.ay = p.y * wsc + wy0 + oy;
      }
    }
  }

  function snapEarly(): void {
    if (!wordPts.length || phases().arrive <= 0) return;
    for (const b of birds) {
      if (b.early && !b.perched) {
        b.x = b.ax;
        b.y = b.ay;
        b.vx = 0;
        b.vy = 0;
      }
    }
  }

  function buildGrid(): void {
    const { W, H } = layout;
    const cols = Math.ceil(W / CELL) + 2;
    const rows = Math.ceil((H + CELL * 2) / CELL) + 2;
    const nc = cols * rows;
    if (cellStart.length !== nc + 1) cellStart = new Int32Array(nc + 1);
    else cellStart.fill(0);
    for (const b of birds) {
      const cx = clamp(((b.x + CELL) / CELL) | 0, 0, cols - 1);
      const cy = clamp(((b.y + CELL) / CELL) | 0, 0, rows - 1);
      const c = cy * cols + cx;
      b.cell = c;
      cellStart[c + 1] = (cellStart[c + 1] ?? 0) + 1;
    }
    for (let c = 0; c < nc; c++) cellStart[c + 1] = (cellStart[c + 1] ?? 0) + (cellStart[c] ?? 0);
    const fill = cellStart.slice(0, nc);
    for (const b of birds) {
      const at = fill[b.cell] ?? 0;
      cellItems[at] = b;
      fill[b.cell] = at + 1;
    }
  }

  let wireRects: DOMRect[] = [];
  // a hairline is "in reach" when it is on the land now, or within one land-height below the fold
  function usable(r: DOMRect): boolean {
    return r.top >= layout.hz + 4 && r.top <= layout.H + layout.landH;
  }
  // feet just above the 1px rule, with a little jitter along it; or in the landscape, on its slot just above the live
  // horizon, so a perched bird rides with the sky
  function perchPos(b: Bird, out: Point): void {
    if (b.stay) {
      const r = wireRects[b.wireI];
      if (r) {
        out.x = r.left + 2 + b.wireF * (r.width - 4);
        out.y = r.top - layout.perchLift;
        return;
      }
    } else if (b.rI >= 0 && b.rI < nRoost) {
      out.x = (rsX[b.rI] ?? 0) + b.rjx;
      out.y = layout.hz - (rsDy[b.rI] ?? 0) - layout.perchLift + b.rjy;
      return;
    }
    // no perch of its own: out of view, top right
    out.x = layout.W * 1.12 + b.wireF * layout.W * 0.2;
    out.y = -40 - b.wireF * 160;
  }
  const tmp: Point = { x: 0, y: 0 };

  // a perched starling, feet at (x, y), `s` tall, facing `f`
  function perchedPoly(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    s: number,
    f: number,
  ): void {
    let first = true;
    for (const p of BIRD) {
      if (first) {
        g.moveTo(x + p.x * f * s, y - p.y * s);
        first = false;
      } else g.lineTo(x + p.x * f * s, y - p.y * s);
    }
    g.closePath();
  }

  // the landscape's perched birds live in a layer of their own, its bottom on the horizon, so a frame composes one
  // image wherever the sky's height puts it instead of filling thousands of overlapping silhouettes: a bird is added
  // when it lands and cut out when it hops; the layer is rebuilt whole only when the roosts are re-laid or emptied
  const layer = document.createElement('canvas');
  const lctx = layer.getContext('2d');
  let layerH = 1;
  let layerDirty = true;
  const layerY = (b: Bird): number => layerH - (rsDy[b.rI] ?? 0) - layout.perchLift + b.rjy;
  function layerBuild(): void {
    if (!lctx) return;
    layer.width = Math.max(1, Math.round(layout.W * layout.dpr));
    layer.height = Math.max(1, Math.round(layerH * layout.dpr));
    lctx.setTransform(layout.dpr, 0, 0, layout.dpr, 0, 0);
    lctx.fillStyle = COL_DARK;
    for (const b of birds) {
      if (!b.perched || b.stay) continue;
      lctx.beginPath();
      perchedPoly(lctx, b.x, layerY(b), b.bsz, b.bfc);
      lctx.fill();
    }
    layerDirty = false;
  }
  function layerAdd(b: Bird): void {
    if (!lctx || layerDirty) return;
    lctx.fillStyle = COL_DARK;
    lctx.beginPath();
    perchedPoly(lctx, b.x, layerY(b), b.bsz, b.bfc);
    lctx.fill();
  }
  // clears the bird's box and repaints the neighbours that reach into it, clipped to the box
  function layerCut(b: Bird): void {
    if (!lctx || layerDirty) return;
    const s = b.bsz;
    const y = layerY(b);
    const l = b.x - 0.7 * s - 1;
    const t = y - s - 1;
    const w = 1.4 * s + 2;
    const h = s + 2;
    lctx.save();
    lctx.beginPath();
    lctx.rect(l, t, w, h);
    lctx.clip();
    lctx.clearRect(l, t, w, h);
    lctx.fillStyle = COL_DARK;
    lctx.beginPath();
    for (const o of birds) {
      if (o === b || !o.perched || o.stay) continue;
      const oy = layerY(o);
      const os = 0.7 * o.bsz;
      if (o.x + os < l || o.x - os > l + w || oy < t || oy - o.bsz > t + h) continue;
      perchedPoly(lctx, o.x, oy, o.bsz, o.bfc);
    }
    lctx.fill();
    lctx.restore();
  }

  function step(dt: number, wordW: number, roost: number, arrive: number, hold: number): void {
    buildGrid();
    wordFit();
    const { W, H, hz, perchLift } = layout;
    const m = mobileQ.matches;
    const sepBase = m ? 5 : 9;
    const sepR = sepBase - (sepBase - (m ? 3.2 : 4.5)) * wordW;
    const sepR2 = sepR * sepR;
    const maxSp = arrive > 0 ? 125 : 120 + wordW * 320 + roost * 240;
    const minSp = 24;
    const { x: czx, y: czy, r: czr } = layout.clockZone;
    const czr2 = czr * czr;
    const amp = H * STREAM_AMP;
    const wave = tNow * 0.8;
    const since = tNow - roostT0;
    for (const b of birds) {
      if (b.perched) {
        perchPos(b, tmp);
        b.x = tmp.x;
        b.y = tmp.y;
        if (roost === 0) {
          b.perched = false;
          b.vy = -80;
          b.vx = (Math.random() - 0.5) * 60;
          layerDirty = true;
        } else continue;
      }
      // the wingbeat: four phases a beat; now and then a glide, wings level, for 0.3 to 0.8 s
      if (tNow >= b.glide) {
        b.ph += b.rate * dt;
        if (b.ph >= 1) {
          b.ph -= 1;
          if (Math.random() < 0.03) {
            b.glide = tNow + 0.3 + Math.random() * 0.5;
            b.ph = 0.3;
          }
        }
      }
      // its own roost phase: it peels off after its delay, so the flock leaves the sky in groups
      const rb = roost > 0 && since >= b.delay ? roost : 0;
      // targets; an early bird holds its point in the E until the word is released
      const wW = b.early ? Math.max(wordW, hold * 0.9) : wordW;
      let tx: number;
      let ty: number;
      let k: number;
      let leaving = false;
      if (rb > 0) {
        if (b.stay) {
          const r = wireRects[b.wireI];
          if (r && usable(r)) {
            tx = r.left + 2 + b.wireF * (r.width - 4);
            ty = r.top - perchLift;
            k = 2.6 * rb + 1.2 * (1 - rb);
          } else {
            // its wire is not in view: it moves on with the flock toward it
            leaving = true;
            perchPos(b, tmp);
            tx = tmp.x;
            ty = tmp.y;
            k = 0;
            if (b.x > W + 8 || b.y < -8) {
              b.perched = true;
              b.x = tx;
              b.y = ty;
              b.vx = 0;
              b.vy = 0;
              continue;
            }
          }
        } else {
          // its roost in the landscape: always in reach, in the fixed sky
          perchPos(b, tmp);
          tx = tmp.x;
          ty = tmp.y;
          k = 2.6 * rb + 1.2 * (1 - rb);
        }
      } else if (wW > 0 && b.pt) {
        tx = b.pt.x * wsc + wx0 + b.jx;
        ty = b.pt.y * wsc + wy0 + b.jy;
        k = 0.5 + wW * 6;
        if (b.kind === 2) {
          // a stray drifts, never quite settling
          k *= 0.35;
          tx += Math.cos(tNow * 0.6 + b.i) * 6;
          ty += Math.sin(tNow * 0.5 + b.i * 1.3) * 5;
        }
      } else {
        // its place in the band, which undulates as one slow wave across the stream
        const off = amp * Math.sin(wave + b.sf * 4.5);
        tx = b.ax + snx * off;
        ty = b.ay + sny * off;
        k = 0.35 + arrive * 1.3;
      }
      const dx = tx - b.x;
      const dy = ty - b.y;
      const dist = Math.hypot(dx, dy) + 0.001;
      // final approach: no flocking, no wander, just settle
      const landing =
        (rb > 0 && !leaving && dist < 48) ||
        (wW > 0.5 && rb === 0 && b.kind !== 2 && dist < (b.early ? 30 : 14));
      let sx = 0;
      let sy2 = 0;
      let alx = 0;
      let aly = 0;
      let cx = 0;
      let cy = 0;
      let n = 0;
      const c = b.cell;
      const s = cellStart[c] ?? 0;
      const e = landing ? 0 : Math.min(cellStart[c + 1] ?? 0, s + 9);
      for (let q = s; q < e; q++) {
        const o = cellItems[q];
        if (!o || o === b || o.perched) continue;
        const ox = o.x - b.x;
        const oy = o.y - b.y;
        const d2 = ox * ox + oy * oy + 0.01;
        if (d2 < sepR2) {
          sx -= ox / d2;
          sy2 -= oy / d2;
        }
        alx += o.vx;
        aly += o.vy;
        cx += ox;
        cy += oy;
        n++;
      }
      let fx = 0;
      let fy = 0;
      if (n) {
        const coh = 1.2 * (1 - arrive * 0.8);
        fx += sx * 900 + (alx / n - b.vx) * 1.4 + (cx / n) * coh;
        fy += sy2 * 900 + (aly / n - b.vy) * 1.4 + (cy / n) * coh;
      }
      if (leaving) {
        fx += (dx / dist) * 700;
        fy += (dy / dist) * 700;
      } else if (rb > 0 && dist >= 48) {
        const kk = Math.min(9000, 1800 + dist * 6);
        fx += (dx / dist) * kk;
        fy += (dy / dist) * kk;
      } else {
        fx += dx * k;
        fy += dy * k;
      }
      if (rb > 0 && !leaving && dist < 7 && performance.now() > b.hopT) {
        b.perched = true;
        b.x = tx;
        b.y = ty;
        b.vx = 0;
        b.vy = 0;
        if (!b.stay) layerAdd(b);
        continue;
      }
      // cursor: a gentle repulsor
      const mx = b.x - mouseX;
      const my = b.y - mouseY;
      const md2 = mx * mx + my * my;
      if (md2 < 110 * 110) {
        const f = ((1 - Math.sqrt(md2) / 110) * 520) / Math.sqrt(md2 + 1);
        fx += mx * f;
        fy += my * f;
      }
      // the clock's corner: a gentler one, so the time stays mostly readable without a hole in the flock
      const kx = b.x - czx;
      const ky = b.y - czy;
      const kd2 = kx * kx + ky * ky;
      if (kd2 < czr2) {
        const f = ((1 - Math.sqrt(kd2) / czr) * 300) / Math.sqrt(kd2 + 1);
        fx += kx * f;
        fy += ky * f;
      }
      // wander
      if (!landing) {
        fx += (Math.random() - 0.5) * 60;
        fy += (Math.random() - 0.5) * 60;
      }
      // keep the flock in the sky before it roosts
      if (rb === 0) {
        if (b.y > hz - 14) fy -= (b.y - (hz - 14)) * 9;
        if (b.y < 8) fy += (8 - b.y) * 6;
        if (b.x < 6) fx += 40;
        if (b.x > W - 6 && arrive === 0) fx -= 40;
      }
      b.vx += fx * dt;
      b.vy += fy * dt;
      // damping as the word forms, so it condenses instead of orbiting
      if (wW > 0 && rb === 0) {
        const damp = 1 - wW * Math.min(1, 40 / dist) * 0.12;
        b.vx *= damp;
        b.vy *= damp;
      }
      if (landing) {
        b.vx *= 0.7;
        b.vy *= 0.7;
        b.vx += dx * 2.2;
        b.vy += dy * 2.2;
      }
      const sp = Math.hypot(b.vx, b.vy);
      const cap = leaving
        ? 380
        : rb > 0
          ? Math.min(maxSp + Math.min(4200, Math.max(0, dist - 40) * 8), 60 + dist * 7)
          : maxSp;
      if (sp > cap) {
        b.vx *= cap / sp;
        b.vy *= cap / sp;
      } else if (sp < minSp && !(wW > 0.6 && dist < 12) && !landing) {
        const s2 = sp || 1;
        b.vx *= minSp / s2;
        b.vy *= minSp / s2;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
  }

  function clear(): void {
    ctx.setTransform(layout.dpr, 0, 0, layout.dpr, 0, 0);
    ctx.clearRect(0, 0, layout.W, layout.H);
  }

  // every bird is a crisp flat silhouette: on the wing, a body and two wings at its beat, dark against the sky and
  // slate over the land; perched, a starling, dark in the landscape and slate on the land; a few lit; nothing translucent
  function draw(): void {
    const { W, H, hz } = layout;
    clear();
    // the landscape roost: one image, its bottom on the live horizon
    if (layerDirty) layerBuild();
    if (nRoost && layer.width > 1) ctx.drawImage(layer, 0, hz - layerH, W, layerH);
    for (let pass = 0; pass < 3; pass++) {
      ctx.fillStyle = pass === 0 ? COL_DARK : pass === 1 ? COL_SLATE : COL_LIT;
      ctx.beginPath();
      for (const b of birds) {
        const x = b.x;
        const y = b.y;
        if (b.perched) {
          // a perched starling on a hairline: a recognisable silhouette, its size and facing its own, on the land only
          if (!b.stay || y < hz + 2 || y > H + 6) continue;
          if (pass !== (b.lit ? 2 : 1)) continue;
          perchedPoly(ctx, x, y, b.bsz, b.bfc);
          continue;
        }
        if (x < -10 || x > W + 10 || y < -10 || y > H + 10) continue;
        if (pass !== (b.lit ? 2 : y < hz ? 0 : 1)) continue;
        // on the wing: the heading from its velocity, the wings from its beat
        const u = b.u;
        let c = b.vx;
        let s = b.vy;
        const sp = Math.sqrt(c * c + s * s);
        if (sp > 1e-3) {
          c = (c / sp) * u;
          s = (s / sp) * u;
        } else {
          c = u;
          s = 0;
        }
        const w = WING[(b.ph * 4) | 0] ?? WING_LEVEL;
        ctx.moveTo(x + HEAD * c, y + HEAD * s);
        ctx.lineTo(x + w.wx * c - w.wy * s, y + w.wx * s + w.wy * c);
        ctx.lineTo(x + w.tx * c - w.ty * s, y + w.tx * s + w.ty * c);
        ctx.lineTo(x + w.ix * c - w.iy * s, y + w.ix * s + w.iy * c);
        ctx.lineTo(x + TAIL * c, y + TAIL * s);
        ctx.lineTo(x + w.ix * c + w.iy * s, y + w.ix * s - w.iy * c);
        ctx.lineTo(x + w.tx * c + w.ty * s, y + w.tx * s - w.ty * c);
        ctx.lineTo(x + w.wx * c + w.wy * s, y + w.wx * s - w.wy * c);
      }
      ctx.fill();
    }
  }

  function phases(): Phases {
    const { H, landH0, sy, moment } = layout;
    const t2 = layout.tops[1] ?? 0;
    const arrive = 1 - smooth(sy, t2 - landH0 * 1.3, t2 - landH0 * 0.9);
    const wordUp = smooth(sy, t2 - landH0 * 1.1, t2 - landH0 * 0.05);
    const sec3 = roostSection.getBoundingClientRect().top;
    wireRects = wires.map((w) => w.getBoundingClientRect());
    const firstWire = wireRects[0];
    // the ledger's title rising from the fold, or the sky closing for the roost
    const release = moment >= 2 ? 1 : smooth(H - sec3, H * 0.2, H * 0.5);
    // its first hairline rising into the (now wide) land
    const roost = firstWire ? smooth(H - firstWire.top, H * 0.1, H * 0.42) : 0;
    return { arrive, wordW: wordUp * (1 - release), roost, hold: 1 - release };
  }

  function allPerched(): boolean {
    for (const b of birds) if (!b.perched) return false;
    return true;
  }

  // every frame while the tab is visible and the canvas on screen; the only rest is when everyone is perched and
  // nothing has moved, when the picture cannot change
  function frame(now: number): void {
    rafId = 0;
    if (presence.hidden || !presence.onscreen || rm.matches) return;
    rafId = requestAnimationFrame(frame);
    const dt = Math.min(0.045, last ? (now - last) / 1000 : 0.016);
    last = now;
    tNow = now / 1000;
    if (wordDirty) {
      rasterWord();
      redraw = true;
    }
    const ph = phases();
    if (ph.roost > 0) {
      if (!roosting) {
        roosting = true;
        roostT0 = tNow;
      }
      // an occasional shuffle on the perch: a few px up and straight back down
      if (now - lastHop > 900 && Math.random() < 0.4) {
        lastHop = now;
        const b = birds[(Math.random() * N) | 0];
        if (b?.perched && (!b.stay || b.y > layout.hz + 8)) {
          if (!b.stay) layerCut(b);
          b.perched = false;
          b.vy = -26 - Math.random() * 14;
          b.vx = (Math.random() - 0.5) * 24;
          b.hopT = now + 220;
        }
      }
    } else roosting = false;
    const still = layout.sy === lastSy && layout.hz === lastHz && !redraw;
    lastSy = layout.sy;
    lastHz = layout.hz;
    redraw = false;
    if (still && ph.roost > 0 && allPerched()) return;
    step(dt, ph.wordW, ph.roost, ph.arrive, ph.hold);
    draw();
  }

  function run(): void {
    redraw = true;
    if (!rafId && !presence.hidden && presence.onscreen && !rm.matches) {
      last = 0;
      rafId = requestAnimationFrame(frame);
    }
  }

  function cancel(): void {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  // the roost, fast-forwarded: every bird on its perch, none on the wing over the text
  function roostAll(): void {
    for (const b of birds) {
      b.perched = true;
      perchPos(b, tmp);
      b.x = tmp.x;
      b.y = tmp.y;
      b.vx = 0;
      b.vy = 0;
    }
    layerDirty = true;
  }

  // reduced motion: still states, redrawn only as the page scrolls
  function still(): void {
    if (wordDirty) rasterWord();
    wordFit();
    const ph = phases();
    clear();
    if (ph.roost > 0) {
      roostAll();
      draw();
      return;
    }
    for (const b of birds) b.perched = false;
    if (ph.wordW > 0.5 && wordPts.length) {
      for (const b of birds) {
        if (!b.pt) continue;
        b.x = b.pt.x * wsc + wx0 + b.jx + (Math.random() - 0.5) * 2;
        b.y = b.pt.y * wsc + wy0 + b.jy + (Math.random() - 0.5) * 2;
        b.vx = Math.random() - 0.5;
        b.vy = (Math.random() - 0.5) * 0.4;
      }
      draw();
    } else if (ph.arrive > 0 || ph.wordW > 0) {
      seed();
      draw();
    }
  }

  function stillSoon(after: () => void): void {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      still();
      after();
    });
  }

  function settle(): void {
    if (wordDirty) rasterWord();
    const ph = phases();
    if (ph.roost > 0) {
      roostAll();
      return;
    }
    for (let i = 0; i < 50; i++) step(0.04, ph.wordW, ph.roost, ph.arrive, ph.hold);
  }

  return {
    seed,
    seedIfFresh(): void {
      if (!seeded) {
        seed();
        seeded = true;
      } else layoutRoosts();
    },
    invalidateWord(): void {
      wordDirty = true;
      redraw = true;
    },
    rasterWord,
    snapEarly,
    settle,
    still,
    stillSoon,
    draw,
    run,
    cancel,
    pointer(x: number, y: number): void {
      mouseX = x;
      mouseY = y;
    },
    pointerLeft(): void {
      mouseX = -1e4;
      mouseY = -1e4;
    },
  };
}
