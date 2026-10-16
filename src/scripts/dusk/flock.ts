import type { Layout, Presence } from '@/scripts/dusk/evening';
import { clamp, cssNum, cssText, smooth } from '@/scripts/dusk/util';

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
}

export interface Flock {
  /** seeds every bird: its keys, its place in the stream or the E, the lit ones and the roost plan */
  seed(): void;
  /** seeds once; a later resize keeps the flock where it is */
  seedIfFresh(): void;
  /** the word must be re-rastered before the next frame: the horizon moved, or the real font arrived */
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
  /** keeps the flock animating for `ms` more milliseconds */
  wake(ms: number): void;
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
  /** its point in the word, and the key that picks it */
  pt: WordPoint | null;
  wKey: number;
  /** perch slot: which hairline, and where along it */
  wireI: number;
  wireF: number;
  perched: boolean;
  lit: boolean;
  /** no landing before this time: a hop goes up and comes straight back down */
  hopT: number;
  /** stays on the ledger; everyone else moves on and roosts out of view */
  stay: boolean;
  /** already condensed into the E at the top of the page */
  early: boolean;
  /** a perched bird's height and the way it faces (most face the text) */
  bsz: number;
  bfc: number;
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

const CELL = 26;

/** The boids: a stream that writes "Eric" over the sky, then roosts on the ledger's hairlines. */
export function createFlock({
  ctx,
  layout,
  presence,
  rm,
  mobileQ,
  wires,
  roostSection,
}: FlockDeps): Flock {
  const COL_DARK = cssText('--color-sil', '#0b0a14'); // a bird against the sky
  const COL_SLATE = cssText('--color-roost', '#334155'); // a bird perched on the land
  const COL_LIT = cssText('--color-lit', '#ffa640'); // the few lit ones
  const ROOST_H = cssNum('--roost-h', 12);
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
      pt: null,
      wKey: 0,
      wireI: 0,
      wireF: 0,
      perched: false,
      lit: false,
      hopT: 0,
      stay: false,
      early: false,
      bsz: 0,
      bfc: 1,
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
  let mouseX = -1e4;
  let mouseY = -1e4;
  let tNow = 0;
  let rafId = 0;
  let last = 0;
  let wakeUntil = 0;
  let lastHop = 0;
  let seeded = false;

  // the neighbour grid: birds sorted into cells by counting sort, rebuilt every step
  let cellStart = new Int32Array(1);
  const cellItems: Bird[] = birds.slice();

  function seed(): void {
    const m = mobileQ.matches;
    for (const b of birds) {
      b.early = Math.random() < EARLY;
      b.wKey = Math.random();
      b.jKey = Math.random();
      b.jKey2 = Math.random();
      b.jKey3 = Math.random();
    }
    if (wordDirty) rasterWord();
    else assignWord();
    const { W, H, hz } = layout;
    const zone = layout.clockZone;
    // the stream enters top right, under the clock's corner; a quarter of the flock has already condensed into the E
    const x0 = W * 1.04;
    const y0 = m ? H * 0.12 : H * 0.06;
    // it ends over "ri", clear of the E
    const x1 = W * 0.6;
    const y1 = m ? hz * 0.5 : hz * 0.45;
    for (const b of birds) {
      b.perched = false;
      b.stay = false;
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
      const f = Math.random() ** 0.75;
      const spread = 24 + f * (m ? 110 : 250);
      b.x = x0 + (x1 - x0) * f + (Math.random() - 0.5) * spread;
      b.y = y0 + (y1 - y0) * f + (Math.random() - 0.5) * spread * 0.7;
      if (b.y < zone.b && b.x > zone.l) b.y = zone.b + Math.random() * 30;
      const sp = 70 + Math.random() * 50;
      const ang = Math.atan2(y1 - y0, x1 - x0) + (Math.random() - 0.5) * 0.5;
      b.vx = Math.cos(ang) * sp;
      b.vy = Math.sin(ang) * sp;
      const g = Math.random() ** 0.7;
      const gs = 20 + g * (m ? 90 : 220);
      b.ax = x0 - W * 0.02 + (x1 - x0 + W * 0.02) * g + (Math.random() - 0.5) * gs;
      b.ay = y0 + H * 0.04 + (y1 - y0) * g + (Math.random() - 0.5) * gs * 0.6;
    }
    // the roost: one or two uneven clusters per hairline, densest under "Experience" and thinning role by role until the
    // last rule holds one or two birds; sitting in the right half of the rule, toward the row's figure; one lit bird in
    // about half the clusters, never two. Everyone else moves on and roosts out of view.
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
  }

  function rasterWord(): void {
    const { W, hz } = layout;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = hz;
    const g = c.getContext('2d');
    if (!g) {
      wordDirty = false;
      return;
    }
    const size = Math.min(W * cssNum('--word-w', 0.4), hz * 0.78);
    g.font = `700 ${size}px "IBM Plex Sans Condensed", "Arial Narrow", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#fff';
    // the word sits up and to the right of center so the big mill clears the E
    const dx = cssNum('--word-dx', 0);
    const dy = cssNum('--word-dy', 0);
    const cx = W * 0.5 + dx;
    g.fillText('Eric', cx, hz - Math.max(22, hz * 0.09) - dy);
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
        b.ax = p.x + ox;
        b.ay = p.y + oy;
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
  // feet just above the 1px rule, with a little jitter along it; a bird that moved on roosts out of view, top right
  function perchPos(b: Bird, out: Point): void {
    const r = b.stay ? wireRects[b.wireI] : undefined;
    if (!r) {
      out.x = layout.W * 1.12 + b.wireF * layout.W * 0.2;
      out.y = -40 - b.wireF * 160;
      return;
    }
    out.x = r.left + 2 + b.wireF * (r.width - 4);
    out.y = r.top - layout.perchLift;
  }
  const tmp: Point = { x: 0, y: 0 };

  function step(dt: number, wordW: number, roost: number, arrive: number, hold: number): void {
    buildGrid();
    const { W, hz, perchLift } = layout;
    const m = mobileQ.matches;
    const sepBase = m ? 5 : 9;
    const sepR = sepBase - (sepBase - (m ? 3.2 : 4.5)) * wordW;
    const sepR2 = sepR * sepR;
    const maxSp = arrive > 0 ? 125 : 120 + wordW * 320 + roost * 240;
    const minSp = 24;
    const { x: czx, y: czy, r: czr } = layout.clockZone;
    const czr2 = czr * czr;
    for (const b of birds) {
      if (b.perched) {
        perchPos(b, tmp);
        b.x = tmp.x;
        b.y = tmp.y;
        if (roost === 0) {
          b.perched = false;
          b.vy = -80;
          b.vx = (Math.random() - 0.5) * 60;
        } else continue;
      }
      // targets; an early bird holds its point in the E until the word is released
      const wW = b.early ? Math.max(wordW, hold * 0.9) : wordW;
      let tx: number;
      let ty: number;
      let k: number;
      let leaving = false;
      if (roost > 0) {
        const r = b.stay ? wireRects[b.wireI] : undefined;
        if (r && usable(r)) {
          tx = r.left + 2 + b.wireF * (r.width - 4);
          ty = r.top - perchLift;
          k = 2.6 * roost + 1.2 * (1 - roost);
        } else {
          // not its wire, or none in view: it moves on with the flock and roosts out of view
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
      } else if (wW > 0 && b.pt) {
        tx = b.pt.x + b.jx;
        ty = b.pt.y + b.jy;
        k = 0.5 + wW * 6;
        if (b.kind === 2) {
          // a stray drifts, never quite settling
          k *= 0.35;
          tx += Math.cos(tNow * 0.6 + b.i) * 6;
          ty += Math.sin(tNow * 0.5 + b.i * 1.3) * 5;
        }
      } else {
        tx = b.ax;
        ty = b.ay;
        k = 0.35 + arrive * 1.3;
      }
      const dx = tx - b.x;
      const dy = ty - b.y;
      const dist = Math.hypot(dx, dy) + 0.001;
      // final approach: no flocking, no wander, just settle
      const landing =
        (roost > 0 && !leaving && dist < 48) ||
        (wW > 0.5 && roost === 0 && b.kind !== 2 && dist < (b.early ? 30 : 14));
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
      } else if (roost > 0 && dist >= 48) {
        const kk = Math.min(9000, 1800 + dist * 6);
        fx += (dx / dist) * kk;
        fy += (dy / dist) * kk;
      } else {
        fx += dx * k;
        fy += dy * k;
      }
      if (roost > 0 && !leaving && dist < 7 && performance.now() > b.hopT) {
        b.perched = true;
        b.x = tx;
        b.y = ty;
        b.vx = 0;
        b.vy = 0;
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
      // the clock's corner: the same repulsor, so the time stays bird-free
      const kx = b.x - czx;
      const ky = b.y - czy;
      const kd2 = kx * kx + ky * ky;
      if (kd2 < czr2) {
        const f = ((1 - Math.sqrt(kd2) / czr) * 900) / Math.sqrt(kd2 + 1);
        fx += kx * f;
        fy += ky * f;
      }
      // wander
      if (!landing) {
        fx += (Math.random() - 0.5) * 60;
        fy += (Math.random() - 0.5) * 60;
      }
      // keep the flock in the sky before it roosts
      if (roost === 0) {
        if (b.y > hz - 14) fy -= (b.y - (hz - 14)) * 9;
        if (b.y < 8) fy += (8 - b.y) * 6;
        if (b.x < 6) fx += 40;
        if (b.x > W - 6 && arrive === 0) fx -= 40;
      }
      b.vx += fx * dt;
      b.vy += fy * dt;
      // damping as the word forms, so it condenses instead of orbiting
      if (wW > 0 && roost === 0) {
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
        : roost > 0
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

  // every bird is a crisp flat silhouette: a small triangle on the wing, dark against the sky; a perched starling, slate on the land; a few lit; nothing translucent
  function draw(): void {
    const { W, H, hz } = layout;
    clear();
    const { l: zl, t: zt, rgt: zr, b: zb } = layout.clockZone;
    for (let pass = 0; pass < 3; pass++) {
      ctx.fillStyle = pass === 0 ? COL_DARK : pass === 1 ? COL_SLATE : COL_LIT;
      ctx.beginPath();
      for (const b of birds) {
        const x = b.x;
        const y = b.y;
        if (b.perched) {
          // a perched starling: a recognisable silhouette, its size and facing its own
          if (y < hz + 2 || y > H + 6) continue;
          if (pass !== (b.lit ? 2 : 1)) continue;
          const s = b.bsz;
          const f = b.bfc;
          let first = true;
          for (const p of BIRD) {
            if (first) {
              ctx.moveTo(x + p.x * f * s, y - p.y * s);
              first = false;
            } else ctx.lineTo(x + p.x * f * s, y - p.y * s);
          }
          ctx.closePath();
          continue;
        }
        if (x < -8 || x > W + 8 || y < -8 || y > H + 8) continue;
        if (y < zb && y > zt && x > zl && x < zr) continue; // never over the clock
        if (pass !== (b.lit ? 2 : y < hz ? 0 : 1)) continue;
        const a = Math.atan2(b.vy, b.vx);
        const c = Math.cos(a) * SZ;
        const s = Math.sin(a) * SZ;
        ctx.moveTo(x + c * 4, y + s * 4);
        ctx.lineTo(x - c * 3 - s * 2.3, y - s * 3 + c * 2.3);
        ctx.lineTo(x - c * 3 + s * 2.3, y - s * 3 - c * 2.3);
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

  function wiresVisible(): boolean {
    return wireRects.some((r) => r.bottom > layout.hz - 20 && r.top < layout.H + 40);
  }

  function allPerched(): boolean {
    for (const b of birds) if (!b.perched) return false;
    return true;
  }

  function frame(now: number): void {
    rafId = 0;
    if (presence.hidden || !presence.onscreen) return;
    const dt = Math.min(0.045, last ? (now - last) / 1000 : 0.016);
    last = now;
    tNow = now / 1000;
    if (wordDirty) rasterWord();
    const ph = phases();
    if (ph.roost > 0) {
      // an occasional shuffle on the wire: a few px up and straight back down
      if (now - lastHop > 900 && Math.random() < 0.4) {
        lastHop = now;
        const b = birds[(Math.random() * N) | 0];
        if (b?.perched && b.y > layout.hz + 8) {
          b.perched = false;
          b.vy = -26 - Math.random() * 14;
          b.vx = (Math.random() - 0.5) * 24;
          b.hopT = now + 220;
        }
      }
    }
    step(dt, ph.wordW, ph.roost, ph.arrive, ph.hold);
    if (ph.roost > 0 && !wiresVisible() && allPerched()) {
      clear();
      return;
    }
    draw();
    // keep going while someone is scrolling or pointing, or while birds are still on the wing to a roost
    if (now < wakeUntil || (ph.roost > 0 && !allPerched())) rafId = requestAnimationFrame(frame);
  }

  function wake(ms: number): void {
    wakeUntil = Math.max(wakeUntil, performance.now() + ms);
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

  // the roost, fast-forwarded: every bird on a hairline, none on the wing over the text
  function roostAll(): void {
    for (const b of birds) {
      b.perched = true;
      perchPos(b, tmp);
      b.x = tmp.x;
      b.y = tmp.y;
      b.vx = 0;
      b.vy = 0;
    }
  }

  // reduced motion: still states, redrawn only as the page scrolls
  function still(): void {
    if (wordDirty) rasterWord();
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
        b.x = b.pt.x + b.jx + (Math.random() - 0.5) * 2;
        b.y = b.pt.y + b.jy + (Math.random() - 0.5) * 2;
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
      }
    },
    invalidateWord(): void {
      wordDirty = true;
    },
    rasterWord,
    snapEarly,
    settle,
    still,
    stillSoon,
    draw,
    wake,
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
