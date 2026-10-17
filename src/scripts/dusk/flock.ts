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
  /**
   * the mills in the sky, the big one first: the murmuration gathers above and to the right of the big one, and the
   * rest of the flock roosts on their sails and caps
   */
  mills: RoostMill[];
}

export interface Flock {
  /** seeds every bird: its wingbeat and size, its place in the arriving stream, the lit ones and the roost plan */
  seed(): void;
  /** seeds once; a later resize keeps the flock where it is and re-lays the landscape roosts */
  seedIfFresh(): void;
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
  /** the falcon: the pointer, wherever it is, until it leaves */
  pointer(x: number, y: number): void;
  pointerLeft(): void;
  /** the falcon for a moment: where a finger tapped or dragged, for 1.5 s */
  tap(x: number, y: number): void;
}

interface Bird {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** its place in the arriving stream: how far along it (0 at the far end, 1 at the murmuration) and how far across */
  sf: number;
  lat: number;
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
  /** a perched bird's height and the way it faces (most face the text) */
  bsz: number;
  bfc: number;
  /** on the wing: its size (its tier of --bird-h), its wingbeat phase (0 to 1) and rate (beats a second), and the time a glide ends */
  u: number;
  ph: number;
  rate: number;
  glide: number;
  /** its wings' drawn span as a share of the full span: narrow while it banks; and its speed after the last step, for the turn rate */
  bank: number;
  spd: number;
  /** its grid cell this frame */
  cell: number;
}

interface Phases {
  /** the ledger's first hairline rising into the land: the roost */
  roost: number;
  /** the scroll's approach to dusk, 1 from the second moment's flip on */
  dusk: number;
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
 * A starling on the wing, seen from below at unit length, heading +x: a short head and bill forward, a spindle body,
 * two pointed triangular wings and a short square tail behind. The body is fixed; only the wing tips move through
 * the four phases of a beat: wings up (short and swept back), level at the top of the downstroke, down (swept
 * forward), level again on the upstroke. The wings are the dominant shape, as on a real starling.
 */
interface Wing {
  tx: number;
  ty: number;
}
const WING_UP: Wing = { tx: -0.08, ty: 0.44 };
const WING_LEVEL: Wing = { tx: 0.04, ty: 0.82 };
const WING_DOWN: Wing = { tx: 0.18, ty: 0.7 };
const WING_BACK: Wing = { tx: -0.06, ty: 0.76 };
const WING: readonly Wing[] = [WING_UP, WING_LEVEL, WING_DOWN, WING_BACK];
/** the body's fixed points on one side (mirrored for the other), from the bill back to the tail corner */
const HEAD = 0.42;
const NECK_X = 0.3;
const NECK_Y = 0.07;
const SHOULDER_X = 0.18;
const SHOULDER_Y = 0.1;
const ARMPIT_X = -0.12;
const ARMPIT_Y = 0.12;
const TAIL_X = -0.52;
const TAIL_Y = 0.09;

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
/** how far along the stream the flock advances a second: the far end of the band arrives after 1 / STREAM_RATE s */
const STREAM_RATE = 0.16;
const TAU = Math.PI * 2;
/**
 * The target the murmuration follows: a point that flies at a constant speed (px/s) and turns at a rate that is itself
 * a slow random walk, bounded (rad/s) and relaxing toward 0 so straight runs happen; at a bound of its range it arcs
 * away along the bound rather than doubling back, turning up to TURN_HARD (tighter on a phone), see steerTarget.
 */
const TARGET_SP = 122;
const TARGET_SP_M = 72;
const TURN_MAX = 0.5;
const TURN_HARD = 1;
const TURN_HARD_M = 1.4;
const TURN_WALK = 0.4;
const TURN_RELAX = 0.3;
/** the murmuration's breath: the separation radius and the cohesion weight swing together by this share, on this period */
const PULSE_T = 8.5;
const PULSE_AMP = 0.3;
/**
 * the target's pull, px/s²: level beyond ATTRACT_R, so a body circling it at full speed keeps a tight orbit, and
 * easing off inside; about what the arriving band's place pulls with
 */
const ATTRACT = 120;
const ATTRACT_R = 40;
/** the arriving band's pull on a bird's place in it: a spring, px/s² a px, strongest at the far end */
const STREAM_K = 0.45;
/** a bird with this few in its cell is on the fringe and drawn into the body; with this many it is in the core */
const FRINGE_N = 3;
const CORE_N = 8;
/** the turning wave: every 2 to 5 s a core bird and its cell veer by this much, px/s, sideways */
const KICK = 130;
/** the falcon: birds flee within FALCON_R; within THREAT_R the flock closes and aligns for a second */
const FALCON_R = 70;
const THREAT_R = 140;
/** a finger's touch is the falcon for this long */
const TOUCH_S = 1.5;
/** the roost's flight speed, px/s: a bird flies to its perch however far it is, never faster */
const ROOST_SP = 340;
const ROOST_SP_M = 260;
/** off screen is allowed; past this share of the width outside the viewport a straggler is drawn back, px/s² a px */
const STRAY_AT = 0.25;
const STRAY_K = 0.5;
/** the neighbour grid reaches this share of the width beyond the viewport at the sides and above */
const GRID_MAR = 0.3;

/**
 * The boids: a stream that pours in from the right and flies as a murmuration over the sky until, at the roost, it
 * settles on the ledger's hairlines and in the landscape.
 */
export function createFlock({
  ctx,
  layout,
  presence,
  rm,
  mobileQ,
  wires,
  mills,
}: FlockDeps): Flock {
  const COL_DARK = cssText('--color-sil', '#0b0a14'); // a bird against the sky
  const COL_SLATE = cssText('--color-roost', '#334155'); // a bird perched on the land
  const COL_LIT = cssText('--color-lit', '#ffa640'); // the few lit ones
  const ROOST_H = cssNum('--roost-h', 12);
  const BIRD_H = cssNum('--bird-h', 7);
  const N = mobileQ.matches ? 900 : 3000;
  const SZ = mobileQ.matches ? 0.75 : 1;

  const birds: Bird[] = [];
  for (let i = 0; i < N; i++) {
    birds.push({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      sf: 0,
      lat: 0,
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
      bsz: 0,
      bfc: 1,
      u: BIRD_H * SZ,
      ph: 0,
      rate: 11,
      glide: 0,
      bank: 1,
      spd: 0,
      cell: 0,
    });
  }

  // the murmuration: the target it follows (its place, heading and turn rate, and the seeded random its turn walks
  // on), where the stream enters, the stream's normal (the band's slow wave runs across it), the body's centre last
  // frame, when the flock was seeded, and the next turning wave
  let atX = 0;
  let atY = 0;
  let atH = Math.PI;
  let atSide = 0;
  let atSpun = 0;
  let atK = 1.3;
  let atTurn = 0;
  let trnd = seededRandom(2718);
  let streamX0 = 0;
  let streamY0 = 0;
  let snx = 0;
  let sny = 1;
  let cenX = 0;
  let cenY = 0;
  let tSeed = 0;
  let kickT = 0;
  // the falcon: where the pointer or the last touch is, and until when; the flock's alarm, which fades over half a second
  let ptrX = -1e4;
  let ptrY = -1e4;
  let ptrUntil = 0;
  let threatT = 0;
  let threat = 0;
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
  // the big mill's centre, which the murmuration keeps above and to the right of
  let millCx = 0;

  // the neighbour grid: birds sorted into cells by counting sort, rebuilt every step
  let cellStart = new Int32Array(1);
  const cellItems: Bird[] = birds.slice();

  // the big mill's centre, from its box; without a mill, a little left of the middle
  function millCentre(): void {
    const r = bigMill?.el.getBoundingClientRect();
    millCx = r && r.width > 0 ? (r.left + r.right) / 2 : layout.W * 0.4;
  }

  // the target, at the seeding: above and to the right of the big mill, heading left and a little down into the sky,
  // flying straight
  function placeTarget(): void {
    trnd = seededRandom(2718);
    atX = millCx + layout.W * 0.13;
    atY = layout.hz * 0.36;
    atH = Math.PI - 0.1 - trnd() * 0.25;
    atTurn = 0;
    atSide = 0;
    atSpun = 0;
  }

  // the target flies on: at a constant speed, turning at a rate that random-walks slowly and relaxes toward 0, so it
  // traces long curves, loops and figures across the whole sky and runs straight now and then, never reversing. Its
  // range is inset from the sides by about the body's half-width (the body spreads some 150 px around it on a desktop
  // and 120 px on a phone), so the body reaches the edge of the screen and its leading edge may cross it on a turn
  // and come back, never the whole body; from the top by a quarter of the sky's live height, sinking as the sun sets
  // (to 45% of the sky by --sun 0.4) so the body gathers low over the reeds before the roost; and from the horizon by
  // 15% of the sky (12% on a phone).
  // A bound is met with a look-ahead: from the heading and the distance to it, the turn rate that arcs the target to
  // run along the bound just before it (an arc of radius sp / rate reaches (1 - |s|) radii further out, s the share
  // of the heading along the bound). The most pressing bound steers, up to TURN_HARD, toward the side along it the
  // heading leans to, unless that side has no room for the arc and the other has more; once the heading points
  // inward the walk has it again.
  function steerTarget(dt: number): void {
    const { W, hz, sun } = layout;
    const m = mobileQ.matches;
    // it idles while the stream pours in, so the body gathers and swirls where it arrives, then moves off over 8 s
    const sp =
      (m ? TARGET_SP_M : TARGET_SP) * (0.3 + 0.7 * Math.min(1, Math.max(0, tNow - tSeed - 3) / 8));
    const hard = m ? TURN_HARD_M : TURN_HARD;
    const r = sp / hard;
    const xLo = W * (m ? 0.15 : 0.09);
    const xHi = W - xLo;
    const yLo = hz * clamp((1 - sun) * (0.45 / 0.6), 0.25, 0.45);
    const yHi = hz * (m ? 0.88 : 0.85);
    atTurn += (trnd() * 2 - 1) * TURN_WALK * Math.sqrt(dt);
    atTurn -= atTurn * TURN_RELAX * dt;
    const hx = Math.cos(atH);
    const hy = Math.sin(atH);
    // how far the range reaches from the target along a direction
    const room = (tx: number, ty: number): number =>
      Math.min(
        tx > 0 ? (xHi - atX) / tx : tx < 0 ? (atX - xLo) / -tx : Infinity,
        ty > 0 ? (yHi - atY) / ty : ty < 0 ? (atY - yLo) / -ty : Infinity,
      );
    let need = 0;
    let nd = 0;
    // a bound at this distance ahead, with this inward normal
    const bound = (dist: number, nx: number, ny: number): void => {
      const out = -(hx * nx + hy * ny);
      if (out <= 0) return;
      const tx = -ny;
      const ty = nx;
      const s = hx * tx + hy * ty;
      // the two ways round: the arc reaches (1 - s) radii further out when it turns the way the heading leans and
      // (1 + s) when against it; the turning sense each is; and the room each has along the bound
      const rateOf = (sgn: number): number => (dist > 1 ? (sp * (1 - s * sgn)) / dist : hard);
      const senseOf = (sgn: number): number => {
        const cross = (hx * ty - hy * tx) * sgn;
        return cross > 0 ? 1 : cross < 0 ? -1 : atTurn >= 0 ? 1 : -1;
      };
      let sgn = Math.abs(s) > 0.2 ? Math.sign(s) : 1;
      const lean = room(tx * sgn, ty * sgn);
      const other = room(-tx * sgn, -ty * sgn);
      // the other way when this one is cramped, or when the target has wheeled this way for most of a turn already
      // and the other way has room for the arc: so it traces figures, not circles
      if (
        (lean < r && other > lean) ||
        (atSpun * senseOf(sgn) > 4 && other > r * 1.2 && rateOf(-sgn) <= hard)
      ) {
        sgn = -sgn;
      }
      const rate = rateOf(sgn);
      if (rate <= need) return;
      need = rate;
      nd = senseOf(sgn);
    };
    bound(atX - xLo, 1, 0);
    bound(xHi - atX, -1, 0);
    bound(atY - yLo, 0, 1);
    bound(yHi - atY, 0, -1);
    // the corners are cut off by a turn's radius, so the target meets a diagonal and arcs round rather than running
    // into a corner and turning back
    const c = r * 0.6;
    const q = Math.SQRT1_2;
    bound((atX - xLo + (atY - yLo) - c) * q, q, q);
    bound((xHi - atX + (atY - yLo) - c) * q, -q, q);
    bound((atX - xLo + (yHi - atY) - c) * q, q, -q);
    bound((xHi - atX + (yHi - atY) - c) * q, -q, -q);
    // a steer starts once clearing a bound would take an arc tighter than 3.3 turning radii (2 on a phone, whose
    // sky is only a few radii across) and keeps its turning sense until an arc of 5.5 radii would do (2.5 on a
    // phone: the heading points inward or nearly along the bound), so two bounds met at once never pull the target
    // to and fro and the walk is free in the open
    if (need > sp / (r * (atSide === 0 ? (m ? 2 : 3.3) : m ? 2.5 : 5.5))) {
      // each steer turns somewhat harder than it must, by a share drawn when it starts, so no two arcs are alike
      if (atSide === 0) {
        atSide = nd;
        atK = 1.15 + trnd() * 1.1;
      }
      const want = atSide * Math.min(hard, need * atK);
      if (atTurn * atSide < want * atSide) atTurn += (want - atTurn) * Math.min(1, 8 * dt);
    } else {
      atSide = 0;
    }
    // the walk alone never turns harder than TURN_MAX; a steer may, while it lasts
    atTurn = clamp(atTurn, -(atSide === 0 ? TURN_MAX : hard), atSide === 0 ? TURN_MAX : hard);
    // how far it has wheeled one way of late: a turn's worth fades over some 7 s
    atSpun += atTurn * dt - atSpun * 0.15 * dt;
    atH += atTurn * dt;
    if (atH > TAU) atH -= TAU;
    else if (atH < -TAU) atH += TAU;
    atX += Math.cos(atH) * sp * dt;
    atY += Math.sin(atH) * sp * dt;
    // a resize can leave it far outside: never more than a turn's radius beyond its range
    atX = clamp(atX, xLo - r, xHi + r);
    atY = clamp(atY, yLo - r, yHi + r);
  }

  function seed(): void {
    const m = mobileQ.matches;
    tSeed = performance.now() / 1000;
    tNow = tSeed;
    kickT = tSeed + 3;
    for (const b of birds) {
      // its wingbeat, 9 to 13 a second from its own phase, and its size: most small, a few large, so the flock has depth
      b.rate = 9 + Math.random() * 4;
      b.ph = Math.random();
      b.glide = 0;
      b.bank = 1;
      const tier = Math.random();
      b.u = BIRD_H * SZ * (tier < 0.6 ? 0.8 : tier < 0.9 ? 1 : 1.25);
      // when the roost begins it peels off with one of five groups, over 2.5 s
      b.delay = Math.min(2.5, ((Math.random() * 5) | 0) * 0.55 + Math.random() * 0.35);
    }
    const { W, hz } = layout;
    const zone = layout.clockZone;
    millCentre();
    placeTarget();
    cenX = atX;
    cenY = atY;
    // the stream: it enters from the right, high in the sky, and runs to the target, where the murmuration gathers.
    // A third of it is already in the sky; the rest pours in over the first five seconds.
    streamX0 = W * 1.3;
    streamY0 = hz * 0.2;
    const dx = atX - streamX0;
    const dy = atY - streamY0;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    snx = -uy;
    sny = ux;
    const heading = Math.atan2(uy, ux);
    // across the stream: wide where the band fans out of the distance, narrower as it arrives
    const lat0 = hz * (m ? 0.26 : 0.22);
    const lat1 = hz * 0.12;
    for (const b of birds) {
      b.perched = false;
      b.stay = false;
      b.rI = -1;
      b.lit = Math.random() < 0.025;
      b.bsz = ROOST_H * (0.85 + Math.random() * 0.35);
      b.bfc = Math.random() < 0.7 ? -1 : 1;
      // a band of starlings, not a line: three overlapping lobes along the stream, each a soft clump
      const lr = Math.random();
      const centre = lr < 0.3 ? 0.15 : lr < 0.65 ? 0.45 : 0.75;
      const f = clamp(centre + (Math.random() + Math.random() - 1) * 0.26, 0, 1);
      const lat = (Math.random() + Math.random() - 1) * (lat0 + (lat1 - lat0) * f);
      b.sf = f;
      b.lat = lat;
      b.x = streamX0 + dx * f + snx * lat;
      b.y = Math.max(8, streamY0 + dy * f + sny * lat);
      if (b.y < zone.b && b.x > zone.l) b.y = zone.b + Math.random() * 30;
      const sp = 150 + Math.random() * 70;
      const ang = heading + (Math.random() - 0.5) * 0.5;
      b.vx = Math.cos(ang) * sp;
      b.vy = Math.sin(ang) * sp;
      b.spd = sp;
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
  // so a resize re-lays the same bed. Heights are kept above the horizon, so the slots ride with the sky. The big
  // mill's centre is re-measured here too, for the target's seeding.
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
    millCentre();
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

  // the grid reaches GRID_MAR of the width beyond the viewport at the sides and above, where birds may fly; anything
  // farther out is clamped into the edge cells
  function buildGrid(): void {
    const { W, H } = layout;
    const mar = Math.ceil((W * GRID_MAR) / CELL) * CELL;
    const cols = Math.ceil((W + 2 * mar) / CELL) + 2;
    const rows = Math.ceil((H + mar + CELL * 2) / CELL) + 2;
    const nc = cols * rows;
    if (cellStart.length !== nc + 1) cellStart = new Int32Array(nc + 1);
    else cellStart.fill(0);
    for (const b of birds) {
      const cx = clamp(((b.x + mar + CELL) / CELL) | 0, 0, cols - 1);
      const cy = clamp(((b.y + mar + CELL) / CELL) | 0, 0, rows - 1);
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

  // the turning wave: every 2 to 5 s one bird in the core, and the birds in its cell, veer together; alignment
  // carries the turn on through their neighbours as a wave. Small enough that the body never scatters.
  function kick(): void {
    kickT = tNow + 2 + Math.random() * 3;
    for (let tries = 0; tries < 8; tries++) {
      const b = birds[(Math.random() * N) | 0];
      if (!b || b.perched) continue;
      const s = cellStart[b.cell] ?? 0;
      const e = cellStart[b.cell + 1] ?? 0;
      if (e - s < CORE_N - 2) continue;
      const side = Math.random() < 0.5 ? -KICK : KICK;
      for (let q = s; q < e && q < s + 9; q++) {
        const o = cellItems[q];
        if (!o || o.perched) continue;
        const sp = Math.hypot(o.vx, o.vy) || 1;
        const px = (-o.vy / sp) * side;
        const py = (o.vx / sp) * side;
        o.vx += px;
        o.vy += py;
      }
      return;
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

  function step(dt: number, roost: number, dusk: number): void {
    buildGrid();
    steerTarget(dt);
    const { W, H, hz, perchLift } = layout;
    const m = mobileQ.matches;
    // the murmuration's breath: separation and cohesion swing together, the body contracting into a dense core and
    // relaxing again; a fifth deeper at dusk, so the flock gathers low over the reeds before the roost takes it down
    const pulse = Math.sin((tNow * TAU) / PULSE_T) * PULSE_AMP * (1 + 0.2 * dusk);
    const sepR = (m ? 5 : 8) * (1 - pulse);
    const sepR2 = sepR * sepR;
    // a bird in the core spreads a little more, so the heart stays solid rather than a clot
    const sepCore2 = sepR2 * 1.15;
    // the falcon: the pointer, or where a finger was; for a second after it comes within reach the flock closes around
    // the threat and aligns, so a wave of evasion runs through the body and it reforms behind the pointer
    // only while the flock is on the wing: a pointer parked over a perch must not keep birds from landing
    const falcon = tNow < ptrUntil && roost === 0;
    const px = falcon ? ptrX : -1e4;
    const py = falcon ? ptrY : -1e4;
    threat = tNow < threatT ? 1 : Math.max(0, threat - dt * 2);
    const alignW = 2.6 * (1 + 0.5 * threat);
    const cohW = 1.0 * (1 + pulse) * (1 + 0.2 * dusk) * (1 + 0.4 * threat);
    // the stream: from the entry back to the live target, so it pours toward wherever the murmuration is
    const ap = tNow - tSeed;
    const sdx = streamX0 - atX;
    const sdy = streamY0 - atY;
    const slen = Math.hypot(sdx, sdy) || 1;
    snx = -sdy / slen;
    sny = sdx / slen;
    const amp = H * STREAM_AMP;
    const wave = tNow * 0.8;
    // the murmuration's pace, faster while the stream pours in and a little while the falcon is near; the roost's
    // flight speed, however far the perch
    const maxSp = (m ? 125 : 165) * (1 + 0.25 * threat);
    const roostSp = m ? ROOST_SP_M : ROOST_SP;
    const minSp = m ? 35 : 45;
    // a starling cruises: on the wing the speed is pulled toward this each frame, so the body never stalls or sprints
    const cruise = m ? 105 : 140;
    // the target's pull, firmer on a phone, where the body is wider than the sky's turns and would otherwise slosh
    const attract = m ? ATTRACT * 1.3 : ATTRACT;
    const far = W * STRAY_AT;
    const { x: czx, y: czy, r: czr } = layout.clockZone;
    const czr2 = czr * czr;
    const { x: nzx, y: nzy, r: nzr } = layout.navZone;
    const nzr2 = nzr * nzr;
    const since = tNow - roostT0;
    if (roost === 0 && tNow >= kickT) kick();
    let gx = 0;
    let gy = 0;
    let gn = 0;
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
      // how far along the stream it is: its own place plus the flock's progress, 1 once it is in the murmuration
      const g = Math.min(1, b.sf + ap * STREAM_RATE);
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
      } else if (g < 1) {
        // its place in the band, which pours toward the attractor as one slow wave, narrowing as it arrives
        const back = 1 - g;
        const off = (amp * Math.sin(wave + b.sf * 4.5) + b.lat * (1 - 0.6 * g)) * back;
        tx = atX + sdx * back + snx * off;
        ty = atY + sdy * back + sny * off;
        k = STREAM_K + 1.3 * back;
      } else {
        // the target: a weak pull, so the body drifts and rolls as a whole without ever lining up
        tx = atX;
        ty = atY;
        k = 0;
      }
      const dx = tx - b.x;
      const dy = ty - b.y;
      const dist = Math.hypot(dx, dy) + 0.001;
      // final approach: no flocking, no wander, just settle
      const landing = rb > 0 && !leaving && dist < 48;
      let sx = 0;
      let sy2 = 0;
      let alx = 0;
      let aly = 0;
      let cx = 0;
      let cy = 0;
      let n = 0;
      const c = b.cell;
      const s = cellStart[c] ?? 0;
      const e0 = cellStart[c + 1] ?? 0;
      // how crowded its cell is: the core keeps a little more room, the fringe is drawn back into the body
      const cnt = e0 - s;
      const sep2 = cnt >= CORE_N ? sepCore2 : sepR2;
      const e = landing ? 0 : Math.min(e0, s + 9);
      for (let q = s; q < e; q++) {
        const o = cellItems[q];
        if (!o || o === b || o.perched) continue;
        const ox = o.x - b.x;
        const oy = o.y - b.y;
        const d2 = ox * ox + oy * oy + 0.01;
        if (d2 < sep2) {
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
      // its heading, for the forward-only rules below: a starling joins the birds ahead and beside it, never the ones
      // behind, so cohesion and the edge pull lose any component pointing backwards along the heading
      const hsp = Math.hypot(b.vx, b.vy) || 1;
      const hx = b.vx / hsp;
      const hy = b.vy / hsp;
      if (n) {
        const coh = cohW * (0.3 + 0.7 * g);
        let gx = (cx / n) * coh;
        let gy = (cy / n) * coh;
        const back = gx * hx + gy * hy;
        if (back < 0) {
          gx -= back * hx;
          gy -= back * hy;
        }
        fx += sx * 900 + (alx / n - b.vx) * alignW + gx;
        fy += sy2 * 900 + (aly / n - b.vy) * alignW + gy;
      }
      if (rb === 0 && cnt <= FRINGE_N) {
        let ex = (cenX - b.x) * 0.2;
        let ey = (cenY - b.y) * 0.2;
        const back = ex * hx + ey * hy;
        if (back < 0) {
          ex -= back * hx;
          ey -= back * hy;
        }
        fx += ex;
        fy += ey;
      }
      if (leaving) {
        fx += (dx / dist) * 700;
        fy += (dy / dist) * 700;
      } else if (rb > 0 && dist >= 48) {
        const kk = Math.min(9000, 1800 + dist * 6);
        fx += (dx / dist) * kk;
        fy += (dy / dist) * kk;
      } else if (k > 0) {
        fx += dx * k;
        fy += dy * k;
      } else {
        const f = (attract * Math.min(1, dist / ATTRACT_R)) / dist;
        let ax = dx * f;
        let ay = dy * f;
        // mostly sideways once the target is behind: a bird ahead of the body slows a little and arcs round rather
        // than braking and doubling back
        const back = ax * hx + ay * hy;
        if (back < 0) {
          ax -= back * hx * 0.6;
          ay -= back * hy * 0.6;
        }
        fx += ax;
        fy += ay;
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
      // the falcon: within reach it flees; within sight it edges away and the flock takes alarm. Gentle enough that
      // the body opens a modest hole around the pointer and flows around it rather than scattering
      const mx = b.x - px;
      const my = b.y - py;
      const md2 = mx * mx + my * my;
      if (md2 < THREAT_R * THREAT_R) {
        threatT = tNow + 1;
        const d = Math.sqrt(md2 + 1);
        const f =
          md2 < FALCON_R * FALCON_R
            ? ((1 - d / FALCON_R) * 800 + 53) / d
            : ((1 - d / THREAT_R) * 107) / d;
        fx += mx * f;
        fy += my * f;
      }
      // the clock's corner: a gentle repulsor, so the time stays mostly readable without a hole in the flock
      const kx = b.x - czx;
      const ky = b.y - czy;
      const kd2 = kx * kx + ky * ky;
      if (kd2 < czr2) {
        const f = ((1 - Math.sqrt(kd2) / czr) * 300) / Math.sqrt(kd2 + 1);
        fx += kx * f;
        fy += ky * f;
      }
      // and the nav's corner, the same way
      const nx = b.x - nzx;
      const ny = b.y - nzy;
      const nd2 = nx * nx + ny * ny;
      if (nd2 < nzr2) {
        const f = ((1 - Math.sqrt(nd2) / nzr) * 300) / Math.sqrt(nd2 + 1);
        fx += nx * f;
        fy += ny * f;
      }
      // wander
      if (!landing) {
        fx += (Math.random() - 0.5) * 60;
        fy += (Math.random() - 0.5) * 60;
      }
      // keep the flock off the land before it roosts: a soft bound above the horizon. The sides and the top are
      // open, a bird may fly off the screen and come back; only a straggler more than a quarter of the width out is
      // drawn back, very softly
      if (rb === 0) {
        if (b.y > hz - 14) fy -= (b.y - (hz - 14)) * 9;
        if (b.y > hz - 4) fy -= (b.y - (hz - 4)) * 60;
        if (b.x < -far) fx += (-far - b.x) * STRAY_K;
        else if (b.x > W + far) fx -= (b.x - W - far) * STRAY_K;
        if (b.y < -far) fy += (-far - b.y) * STRAY_K;
      }
      const ovx = b.vx;
      const ovy = b.vy;
      b.vx += fx * dt;
      b.vy += fy * dt;
      if (landing) {
        b.vx *= 0.7;
        b.vy *= 0.7;
        b.vx += dx * 2.2;
        b.vy += dy * 2.2;
      }
      let sp = Math.hypot(b.vx, b.vy);
      // on the wing, the murmuration's pace; in the roost, flight speed straight to the perch, easing in to land
      const cap = leaving
        ? roostSp
        : rb > 0
          ? Math.min(roostSp, 60 + dist * 7)
          : maxSp + 135 * (1 - g);
      if (sp > cap) {
        b.vx *= cap / sp;
        b.vy *= cap / sp;
        sp = cap;
      } else if (sp < minSp && !landing) {
        const s2 = sp || 1;
        b.vx *= minSp / s2;
        b.vy *= minSp / s2;
        sp = sp ? minSp : 0;
      }
      if (rb === 0 && sp > 0) {
        const k = 1 + (cruise / sp - 1) * Math.min(1, 1.5 * dt);
        b.vx *= k;
        b.vy *= k;
        sp *= k;
      }
      // banking: its turn this frame, from the cross product of its last and new headings (sin of the angle, no atan2),
      // narrows the drawn wingspan, so a turning bird shows a thin profile like a banking starling
      const turn = Math.abs(ovx * b.vy - ovy * b.vx) / (b.spd * sp + 1);
      b.spd = sp;
      b.bank = 0.55 + 0.45 * (1 - Math.min(1, turn / 0.12));
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      // and the horizon itself, which a bird bounces off rather than crossing: never over the land on the wing
      if (rb === 0 && b.y > hz - 2) {
        b.y = hz - 2;
        if (b.vy > 0) b.vy *= -0.5;
      }
      gx += b.x;
      gy += b.y;
      gn++;
    }
    if (gn) {
      cenX = gx / gn;
      cenY = gy / gn;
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
        // on the wing: the heading from its velocity, the wings from its beat, their span from its bank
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
        const pc = c * b.bank;
        const ps = s * b.bank;
        const w = WING[(b.ph * 4) | 0] ?? WING_LEVEL;
        // one side from the bill to the tail corner, then the other side back up to the bill
        ctx.moveTo(x + HEAD * c, y + HEAD * s);
        ctx.lineTo(x + NECK_X * c - NECK_Y * ps, y + NECK_X * s + NECK_Y * pc);
        ctx.lineTo(x + SHOULDER_X * c - SHOULDER_Y * ps, y + SHOULDER_X * s + SHOULDER_Y * pc);
        ctx.lineTo(x + w.tx * c - w.ty * ps, y + w.tx * s + w.ty * pc);
        ctx.lineTo(x + ARMPIT_X * c - ARMPIT_Y * ps, y + ARMPIT_X * s + ARMPIT_Y * pc);
        ctx.lineTo(x + TAIL_X * c - TAIL_Y * ps, y + TAIL_X * s + TAIL_Y * pc);
        ctx.lineTo(x + TAIL_X * c + TAIL_Y * ps, y + TAIL_X * s - TAIL_Y * pc);
        ctx.lineTo(x + ARMPIT_X * c + ARMPIT_Y * ps, y + ARMPIT_X * s - ARMPIT_Y * pc);
        ctx.lineTo(x + w.tx * c + w.ty * ps, y + w.tx * s - w.ty * pc);
        ctx.lineTo(x + SHOULDER_X * c + SHOULDER_Y * ps, y + SHOULDER_X * s - SHOULDER_Y * pc);
        ctx.lineTo(x + NECK_X * c + NECK_Y * ps, y + NECK_X * s - NECK_Y * pc);
      }
      ctx.fill();
    }
  }

  function phases(): Phases {
    const { H, landH0, sy } = layout;
    const t2 = layout.tops[1] ?? 0;
    // the scroll's approach to the second moment, complete at its flip
    const dusk = smooth(sy, t2 - landH0 * 1.1, t2 - landH0 * 0.45);
    wireRects = wires.map((w) => w.getBoundingClientRect());
    const firstWire = wireRects[0];
    // the ledger's first hairline rising into the (now wide) land
    const roost = firstWire ? smooth(H - firstWire.top, H * 0.1, H * 0.42) : 0;
    return { roost, dusk };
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
    step(dt, ph.roost, ph.dusk);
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

  // reduced motion: still states, redrawn only as the page scrolls. Before the roost, one murmuration frame: the
  // lobes seeded and flown for five seconds with no falcon, computed once for each horizon the sky steps to
  let stillHz = -1;
  function still(): void {
    const ph = phases();
    clear();
    if (ph.roost > 0) {
      stillHz = -1;
      roostAll();
      draw();
      return;
    }
    if (stillHz !== layout.hz) {
      stillHz = layout.hz;
      seed();
      const until = ptrUntil;
      ptrUntil = 0;
      const dt = 1 / 24;
      // seven seconds of flight, so the far end of the arriving stream is in the picture
      for (let i = 0; i < 170; i++) {
        tNow += dt;
        step(dt, 0, ph.dusk);
      }
      ptrUntil = until;
    }
    draw();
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
    const ph = phases();
    if (ph.roost > 0) {
      roostAll();
      return;
    }
    for (let i = 0; i < 50; i++) step(0.04, ph.roost, ph.dusk);
  }

  return {
    seed,
    seedIfFresh(): void {
      if (!seeded) {
        seed();
        seeded = true;
      } else layoutRoosts();
    },
    settle,
    still,
    stillSoon,
    draw,
    run,
    cancel,
    pointer(x: number, y: number): void {
      ptrX = x;
      ptrY = y;
      ptrUntil = Infinity;
    },
    pointerLeft(): void {
      ptrUntil = 0;
    },
    tap(x: number, y: number): void {
      ptrX = x;
      ptrY = y;
      ptrUntil = performance.now() / 1000 + TOUCH_S;
    },
  };
}
