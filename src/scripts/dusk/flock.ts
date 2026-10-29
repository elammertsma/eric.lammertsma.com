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
  /** its depth, px toward the viewer (0 is the plane of the perches), and its speed in depth */
  z: number;
  vz: number;
  /** its place in the arriving stream: how far along it (0 at the far end, 1 at the murmuration) and how far across */
  sf: number;
  lat: number;
  /** and how far in front of or behind the band's middle */
  zl: number;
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
  /** on the wing: its size at the perches' depth (about --bird-h), its wingbeat phase (0 to 1) and rate (beats a second), and the time a glide ends */
  u: number;
  ph: number;
  rate: number;
  glide: number;
  /** its wings' drawn span as a share of the full span: narrow while it banks; and its speed after the last step, for the turn rate */
  bank: number;
  spd: number;
  /** its grid cell this frame */
  cell: number;
  /** perched: the end of its flutter (0 when it is not fluttering), and no new flutter before this time */
  flutT: number;
  flutC: number;
  /**
   * on its way to its perch: how far it was when it set off (0 while it is not roosting), and how far it has grown from
   * its size on the wing toward its size on the perch, 0 to 1
   */
  rd0: number;
  gr: number;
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
// (traced clockwise, as the flutter's wing must be too, so the two fill as one under the nonzero rule)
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
 * The perched starling's wing when it flutters, seen from the side at the bird's scale: the near wing from its shoulder
 * on the back, FLAP_FRONT to FLAP_BACK, out to a tip that swings through four phases of a beat: raised over the back,
 * out and back, down behind the tail, out and back again.
 */
const FLAP_FRONT: Point = { x: 0.06, y: 0.64 };
const FLAP_BACK: Point = { x: -0.3, y: 0.46 };
const FLAP_TIP: readonly Point[] = [
  { x: -0.38, y: 1.55 },
  { x: -1.15, y: 0.92 },
  { x: -0.95, y: 0.12 },
  { x: -1.15, y: 0.92 },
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
 * a perched starling's bill-to-tail length per unit of its height, over a flying one's per unit of its length: a bird on
 * its way to its perch is drawn at this many times its perched height when it lands, so the two silhouettes are the same
 * length and the landing changes only its pose
 */
const PERCH_TO_WING =
  (Math.max(...BIRD.map((p) => p.x)) - Math.min(...BIRD.map((p) => p.x))) / (HEAD - TAIL_X);
/** a bird leaving its perch shrinks back to its size on the wing over this many seconds */
const SHRINK_S = 0.8;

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
/** a bird looks at no more than this many of its cell's birds */
const NEIGH = 12;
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
const TURN_MAX = 0.6;
const TURN_MAX_M = 0.7;
const TURN_HARD = 1.2;
const TURN_HARD_M = 1.2;
const TURN_WALK = 0.55;
/**
 * the target's aim: every AIM_MIN to AIM_MAX s a new intended turn rate, a straight run with probability AIM_STRAIGHT,
 * else a firm turn of AIM_LO to AIM_HI rad/s (firmer on a phone, whose sky a gentle turn would cross before it bent),
 * in the other sense than the last firm turn with probability AIM_ALT; the turn rate blends to it over AIM_BLEND s and
 * the walk jitters around it. After SPUN_FLIP rad wheeled one way at a bound, the steer flips sense when there is room.
 */
const AIM_MIN = 1.5;
const AIM_MAX = 5;
const AIM_STRAIGHT = 0.35;
const AIM_LO = 0.2;
const AIM_HI = 0.45;
const AIM_LO_M = 0.25;
const AIM_HI_M = 0.6;
const AIM_ALT = 0.75;
const AIM_BLEND = 0.35;
const SPUN_FLIP = 3;
/**
 * a bound steer starts when the target would meet a bound within STEER_IN s of straight flight and lasts until it has
 * STEER_OUT s of room ahead (less on a phone, whose sky is a few seconds across); it turns at least STEER_MIN rad/s; its
 * sense may switch once it has held SIDE_HOLD s, or at once when the other sense is SIDE_URGENT times easier
 */
const STEER_IN = 1.2;
const STEER_IN_M = 0.8;
const STEER_OUT = 2;
const STEER_OUT_M = 1;
const STEER_MIN = 0.35;
const SIDE_HOLD = 0.7;
const SIDE_URGENT = 0.25;
/** the murmuration's breath: the separation radius and the cohesion weight swing together by this share, on this period */
const PULSE_T = 8.5;
const PULSE_AMP = 0.3;
/**
 * The murmuration has depth: a body in three dimensions seen from the side, its birds flocking in depth as well as
 * across the sky, so birds in front and behind cross over one another rather than spacing out evenly on the screen
 * like a weave, and the body thickens and thins. A bird's depth z (px toward the viewer, 0 at the perches) scales it
 * by FOCAL / (FOCAL - z), in size and in where it is seen: in perspective about the body's centre, so a near part of
 * the body is wider as well as its birds larger, and the whole body grows as it comes toward the viewer and shrinks as
 * it goes away. It is also foreshortened while it flies toward or away from the viewer. The target ranges DEPTH px in
 * front and behind (less on a phone), the birds Z_OUT times that, pushed back beyond it as at the screen's edges.
 */
const DEPTH = 160;
const DEPTH_M = 90;
const FOCAL = 650;
const FOCAL_M = 380;
const Z_OUT = 1.25;
/**
 * the haze: a bird on the wing drawn at less than HAZE_FAR of its size at the perches is in the far third of the sky's
 * birds, under HAZE_MID in the middle, and is mixed that far toward HAZE, the dusk's violet-grey (the clouds' body)
 */
const HAZE = '#7a4f6e';
const HAZE_FAR = 0.92;
const HAZE_MID = 1.06;
/** the draw passes, far to near, then the land's birds and the lit ones */
const PASS_FAR = 0;
const PASS_MID = 1;
const PASS_NEAR = 2;
const PASS_SLATE = 3;
const PASS_LIT = 4;
/** `a` mixed `t` of the way toward `b`, both #rrggbb; `a` when it is not */
function mixHex(a: string, b: string, t: number): string {
  const ok = /^#[0-9a-f]{6}$/i;
  if (!ok.test(a) || !ok.test(b)) return a;
  let out = '#';
  for (let i = 1; i < 7; i += 2) {
    const va = parseInt(a.slice(i, i + 2), 16);
    const vb = parseInt(b.slice(i, i + 2), 16);
    out += Math.round(va + (vb - va) * t)
      .toString(16)
      .padStart(2, '0');
  }
  return out;
}
/** a bird flying straight at the viewer still shows this share of its length */
const FORE_MIN = 0.35;
/** the birds' room: the separation's reach in three dimensions, px (less on a phone), and its weight */
const SEP_R = 24;
const SEP_R_M = 16;
const SEP_W = 1800;
/** a neighbour more than this far in front or behind is in another layer of the body: it neither aligns nor coheres */
const Z_WIN = 60;
/**
 * the target's dive: its heading tips toward or away from the viewer by up to DIVE_MAX rad; every DIVE_MIN to
 * DIVE_MAX_T s a new aim, level with probability DIVE_LEVEL, blended over DIVE_BLEND s and bent back toward the middle
 * of its depth near either end. Tipped, it crosses the screen slower and the body strung out behind it foreshortens
 * into a dense, dark knot; level, it stretches out again
 */
const DIVE_MAX = 0.5;
const DIVE_MIN = 2;
const DIVE_MAX_T = 5;
const DIVE_LEVEL = 0.4;
const DIVE_BLEND = 0.8;
/**
 * the target's yaw: the plane it loops in turns about the vertical by up to YAW_MAX rad, so a run across the sky also
 * comes toward or goes away from the viewer and its loops are seen at a slant, the near side larger and wider than the
 * far; every YAW_MIN to YAW_MAX_T s a new aim, blended over YAW_BLEND s
 */
const YAW_MAX = 0.75;
const YAW_MIN = 3;
const YAW_MAX_T = 7;
const YAW_BLEND = 1.5;
/** the turning wave also tips its birds toward or away from the viewer, by up to KICK_Z px/s at its centre */
const KICK_Z = 90;
/**
 * the target's pull, px/s²: level beyond ATTRACT_R, so a body circling the target at full speed keeps a tight orbit (at
 * the cruise speed, v² / a is some 160 px: the body's centre wanders that far round the target; a firmer pull would
 * hold it closer but packs the body), and easing off inside; firmer on a phone, where the body is wider than the sky's
 * turns and would otherwise slosh; about what the arriving band's place pulls with
 */
const ATTRACT = 120;
const ATTRACT_M = 156;
const ATTRACT_R = 40;
/**
 * the target's leash: it flies at full pace while the body's centre is within LEASH px of it, and slackens beyond, to a
 * third of its pace, so a body flung wide by a turn catches up rather than being towed along a bound and off the screen
 */
const LEASH = 160;
/** the arriving band's pull on a bird's place in it: a spring, px/s² a px, strongest at the far end */
const STREAM_K = 0.45;
/** a bird with this few in its cell is on the fringe and drawn into the body; with this many it is in the core */
const FRINGE_N = 3;
const CORE_N = 8;
/**
 * the crowd packs: the more birds a cell holds on the screen, the closer a bird lets its neighbours come, down to
 * CROWD_MIN of its room (squared) at CROWD_N, so a dense part grows denser into a dark core and the body thins to its edges
 */
const CROWD_N = 24;
const CROWD_MIN = 0.35;
/** the turning wave: every KICK_MIN to KICK_MAX s the birds within KICK_R px of a core bird veer sideways, by KICK px/s at its centre */
const KICK = 130;
const KICK_R = 120;
const KICK_MIN = 1.5;
const KICK_MAX = 4;
/**
 * the ground: a bird on the wing is pushed up from GROUND_ZONE of the sky's height over the horizon, by GROUND_FIRM px/s²
 * at the reed tips and growing with the square of the way down
 */
const GROUND_ZONE = 0.2;
const GROUND_FIRM = 1500;
/**
 * a flutter: a perched bird beats its wings in place for FLUT_S s, then not again for FLUT_COOL s. One starts somewhere
 * about every FLUT_EVERY s, on a hairline bird with probability FLUT_HAIR, else in the landscape; and the pointer moving
 * within FLUT_R px of perched birds (a tap within FLUT_R_TAP) starts them there, at most FLUT_CAP at once. It hops up by
 * FLUT_HOP of its height; a reed bird, which sits in a crowd of silhouettes, by FLUT_HOP_REED, clear of them; a bird on
 * a mill, perched over the dark of the sails and cap, by FLUT_HOP_MILL, up against the sky
 */
const FLUT_S = 1;
const FLUT_COOL = 1.5;
const FLUT_EVERY = 3;
const FLUT_HAIR = 0.7;
const FLUT_R = 40;
const FLUT_R_TAP = 44;
const FLUT_CAP = 8;
const FLUT_HOP = 0.2;
const FLUT_HOP_REED = 1.1;
const FLUT_HOP_MILL = 2.2;
/** the falcon: birds flee within FALCON_R; within THREAT_R the flock closes and aligns for a second */
const FALCON_R = 70;
const THREAT_R = 140;
/** a finger's touch is the falcon for this long */
const TOUCH_S = 1.5;
/** the roost's flight speed, px/s: a bird flies to its perch however far it is, never faster */
const ROOST_SP = 340;
const ROOST_SP_M = 260;
/**
 * the screen's top and sides are open: a bird on the wing may fly off and come back, pushed back the more firmly the
 * farther out it is, by EDGE_FIRM px/s² at EDGE_ZONE px beyond the edge (EDGE_ZONE_M on a phone) and growing with the
 * square of the way out, so the body's edge crosses the screen's and curves back out of sight while its heart never
 * leaves
 */
const EDGE_ZONE = 150;
const EDGE_ZONE_M = 100;
const EDGE_FIRM = 700;
/** the neighbour grid reaches this share of the width beyond the viewport at the sides and above */
const GRID_MAR = 0.3;

/**
 * The boids: a stream that pours in from the right and flies as a murmuration over the sky, a body in three
 * dimensions seen from the side, until, at the roost, it settles on the ledger's hairlines and in the landscape.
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
  // the sky's birds farther off, a step and two steps into the evening's haze
  const PASS_FILL = [
    mixHex(COL_DARK, HAZE, 0.3),
    mixHex(COL_DARK, HAZE, 0.15),
    COL_DARK,
    COL_SLATE,
    COL_LIT,
  ];
  const ROOST_H = cssNum('--roost-h', 12);
  const BIRD_H = cssNum('--bird-h', 7);
  const REED_H = cssNum('--reed-h', 22);
  const N = mobileQ.matches ? 550 : 1500;
  const SZ = mobileQ.matches ? 0.75 : 1;

  const birds: Bird[] = [];
  for (let i = 0; i < N; i++) {
    birds.push({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      z: 0,
      vz: 0,
      sf: 0,
      lat: 0,
      zl: 0,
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
      flutT: 0,
      flutC: 0,
      rd0: 0,
      gr: 0,
    });
  }

  // the murmuration: the target it follows (its place, heading and turn rate, and the seeded random its turn walks
  // on), where the stream enters, the stream's normal (the band's slow wave runs across it), the body's centre last
  // frame, when the flock was seeded, and the next turning wave
  let atX = 0;
  let atY = 0;
  let atH = Math.PI;
  let atSide = 0;
  let atSideT = 0;
  let atSpun = 0;
  let atK = 1.3;
  let atTurn = 0;
  // the target's aim: the turn rate it is heading for, when the next one is drawn, and the sense of the last firm turn
  let atAim = 0;
  let atAimT = 0;
  let atAimSense = 1;
  // its depth, its dive (the tip of its heading toward the viewer), the dive it is heading for and when the next is drawn
  let atZ = 0;
  let atDive = 0;
  let atDiveAim = 0;
  let atDiveT = 0;
  // and the yaw of the plane it loops in, the yaw it is heading for, and when the next is drawn
  let atYaw = 0;
  let atYawAim = 0;
  let atYawT = 0;
  let trnd = seededRandom(2718);
  let streamX0 = 0;
  let streamY0 = 0;
  let snx = 0;
  let sny = 1;
  let cenX = 0;
  let cenY = 0;
  let cenZ = 0;
  let tSeed = 0;
  let kickT = 0;
  // the sky's height at the last step: when it changes, the birds in the sky keep their height as a share of it
  let stepHz = 0;
  // the flutters: when the next random one starts, how many are going, and a pointer that moved since the last frame
  // (the flutters it starts are found once a frame, not once an event) with its reach
  let flutNext = 0;
  let nFlut = 0;
  let ptrFlut = false;
  let ptrR = FLUT_R;
  // the ledger's birds, for the flutters to pick from
  const stayBirds: Bird[] = [];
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
    atAim = 0;
    atAimT = tNow + 3;
    atZ = 0;
    atDive = 0;
    atDiveAim = 0;
    atDiveT = tNow + 4;
    atYaw = 0;
    atYawAim = 0;
    atYawT = tNow + 3;
  }

  // the target flies on: at a constant speed, turning at a rate that aims, every 1.5 to 5 s, at a new intended rate (a
  // straight run, or a firm turn to either side, more often the other side than the last) and random-walks around it,
  // so it traces S-curves, figures and straight runs across the whole sky, never reversing and never one loop. Its
  // range is inset from the sides by 14% of the width (the body spreads some 150 px around the target on a desktop and
  // swings wider when the target turns about), so the body reaches the edge of the screen and its leading edge may
  // cross it on a turn and come back, never the whole body; from the top by a third of the sky's live height, sinking
  // as the sun sets (to 45% of the sky by --sun 0.4) so the body gathers low over the reeds before the roost; and from
  // the horizon by 22% of the sky (18% on a phone), so the body's centre never sits on the ground. The range holds the
  // body's centre as well as the target: the body wanders up to some 160 px round the target (see ATTRACT) and swings
  // wider through a turn, so each bound is measured from whichever of the two is nearer it, and a body hanging above
  // or beside the target turns it away in time.
  // A bound is met with a look-ahead: from the heading and the distance to each bound ahead, the turn rate either
  // sense would need to arc the target along the bound just before it; the sense the bounds ask less of steers, up to
  // TURN_HARD, and a steer that has held a moment switches sense when the other is clearly easier or once it has
  // wheeled most of a turn, so in a sky only a few turning radii tall the target weaves along the band and traces
  // figures rather than wheeling in a circle; with room ahead again the aim has it.
  function steerTarget(dt: number): void {
    const { W, hz, sun } = layout;
    const m = mobileQ.matches;
    // it idles while the stream pours in, so the body gathers and swirls where it arrives, then moves off over 8 s; and
    // it slackens on the leash while the body's centre is far behind
    const lag = Math.hypot(cenX - atX, cenY - atY, cenZ - atZ);
    const sp3 =
      (m ? TARGET_SP_M : TARGET_SP) *
      (0.3 + 0.7 * Math.min(1, Math.max(0, tNow - tSeed - 3) / 8)) *
      clamp(1.5 - (0.5 * lag) / LEASH, 0.35, 1);
    // the yaw and the dive: each a fresh aim now and then, bent back toward the middle of the depth near either end (the
    // yaw by the sense that carries the target's run across the sky back). Across the sky the target flies at what
    // they leave of its pace
    const zr = m ? DEPTH_M : DEPTH;
    if (tNow >= atDiveT) {
      atDiveT = tNow + DIVE_MIN + trnd() * (DIVE_MAX_T - DIVE_MIN);
      atDiveAim = trnd() < DIVE_LEVEL ? 0 : (trnd() * 2 - 1) * DIVE_MAX;
    }
    if (tNow >= atYawT) {
      atYawT = tNow + YAW_MIN + trnd() * (YAW_MAX_T - YAW_MIN);
      atYawAim = (trnd() * 2 - 1) * YAW_MAX;
    }
    const zq = clamp(atZ / zr, -1, 1);
    const zq3 = zq * zq * zq;
    const across = Math.cos(atH);
    const diveTo = clamp(atDiveAim - 1.5 * DIVE_MAX * zq3, -DIVE_MAX, DIVE_MAX);
    atDive += (diveTo - atDive) * Math.min(1, dt / DIVE_BLEND);
    const yawTo = clamp(atYawAim - 2 * YAW_MAX * zq3 * Math.sign(across), -YAW_MAX, YAW_MAX);
    atYaw += (yawTo - atYaw) * Math.min(1, dt / YAW_BLEND);
    // the depth it gains a px across the screen, from the yaw
    const tilt = across * Math.sin(atYaw);
    const sp = (sp3 * Math.cos(atDive)) / Math.hypot(1, tilt);
    atZ = clamp(atZ + (sp * tilt + sp3 * Math.sin(atDive)) * dt, -zr, zr);
    const hard = m ? TURN_HARD_M : TURN_HARD;
    const r = sp / hard;
    const xLo = W * (m ? 0.22 : 0.14);
    const xHi = W - xLo;
    const yLo = hz * clamp((1 - sun) * (0.45 / 0.6), 0.34, 0.45);
    const yHi = hz * (m ? 0.82 : 0.78);
    if (tNow >= atAimT) {
      atAimT = tNow + AIM_MIN + trnd() * (AIM_MAX - AIM_MIN);
      if (trnd() < AIM_STRAIGHT) atAim = 0;
      else {
        if (trnd() < AIM_ALT) atAimSense = -atAimSense;
        const lo = m ? AIM_LO_M : AIM_LO;
        const hi = m ? AIM_HI_M : AIM_HI;
        atAim = atAimSense * (lo + trnd() * (hi - lo));
      }
    }
    atTurn += (trnd() * 2 - 1) * TURN_WALK * Math.sqrt(dt);
    // the aim has the rate while no bound does
    if (atSide === 0) atTurn += (atAim - atTurn) * Math.min(1, dt / AIM_BLEND);
    const hx = Math.cos(atH);
    const hy = Math.sin(atH);
    // the target and the body's centre together: their nearest approach to each bound
    const bxLo = Math.min(atX, cenX);
    const bxHi = Math.max(atX, cenX);
    const byLo = Math.min(atY, cenY);
    const byHi = Math.max(atY, cenY);
    // how far the range reaches from them along a direction
    const room = (tx: number, ty: number): number =>
      Math.min(
        tx > 0 ? (xHi - bxHi) / tx : tx < 0 ? (bxLo - xLo) / -tx : Infinity,
        ty > 0 ? (yHi - byHi) / ty : ty < 0 ? (byLo - yLo) / -ty : Infinity,
      );
    // what each turning sense would have to do: for every bound ahead, the rate an arc of sp / rate needs to run along
    // it just before it, turning toward the side the heading leans to ((1 - s) radii further out, s the share of the
    // heading along the bound) or against it ((1 + s) radii). The most pressing bound sets each sense's need; the
    // corners' diagonals make the sense that turns into a corner the dearer one. A bound already crossed (by the
    // target, or by the body hanging out past it) asks for a turn inward whatever the heading, firmer the more the
    // heading points out and nothing once it points well in, least of the sense that brings it round the short way.
    let needCw = 0;
    let needCcw = 0;
    const bound = (dist: number, nx: number, ny: number): void => {
      const inw = hx * nx + hy * ny;
      if (dist > 1) {
        if (inw >= 0) return;
        const tx = -ny;
        const ty = nx;
        const s = hx * tx + hy * ty;
        // the sense that turns toward the tangent, from the cross of heading and tangent
        const cross = hx * ty - hy * tx;
        const toward = cross > 0 || (cross === 0 && atTurn >= 0) ? 1 : -1;
        const along = (sp * (1 - s)) / dist;
        const against = (sp * (1 + s)) / dist;
        if (toward > 0) {
          needCw = Math.max(needCw, along);
          needCcw = Math.max(needCcw, against);
        } else {
          needCcw = Math.max(needCcw, along);
          needCw = Math.max(needCw, against);
        }
        return;
      }
      const need = hard * clamp(0.5 - inw, 0, 2);
      if (need <= 0) return;
      const towardIn = hx * ny - hy * nx > 0 ? 1 : -1;
      if (towardIn > 0) {
        needCw = Math.max(needCw, need);
        needCcw = Math.max(needCcw, need + hard);
      } else {
        needCcw = Math.max(needCcw, need);
        needCw = Math.max(needCw, need + hard);
      }
    };
    bound(bxLo - xLo, 1, 0);
    bound(xHi - bxHi, -1, 0);
    bound(byLo - yLo, 0, 1);
    bound(yHi - byHi, 0, -1);
    // the corners are cut off by a turn's radius, so the target meets a diagonal and arcs round rather than running
    // into a corner and turning back
    const c = r * 0.9;
    const q = Math.SQRT1_2;
    bound((bxLo - xLo + (byLo - yLo) - c) * q, q, q);
    bound((xHi - bxHi + (byLo - yLo) - c) * q, -q, q);
    bound((bxLo - xLo + (yHi - byHi) - c) * q, q, -q);
    bound((xHi - bxHi + (yHi - byHi) - c) * q, -q, -q);
    // the sky is wide and short: the sense that flattens a steep heading is favoured a little, so the target runs
    // along the band rather than across it
    if (Math.abs(hy) > 0.3) {
      if (hx * hy < 0) needCw *= 0.85;
      else needCcw *= 0.85;
    }
    // the target itself inside its range: room to wheel the other way
    const inside = atX >= xLo && atX <= xHi && atY >= yLo && atY <= yHi;
    const needOf = (side: number): number => (side > 0 ? needCw : needCcw);
    // a steer starts once clearing the bounds would take an arc tighter than 3.3 turning radii (1.3 on a phone, whose
    // sky is only a few radii across) or a bound lies within STEER_IN s of straight flight, and lasts until there is
    // STEER_OUT s of room ahead. Its sense is the one the bounds ask less of; once it has held SIDE_HOLD s it switches
    // when the other sense is clearly easier (the bound now pressing leans that way), or when it has wheeled most of
    // a turn and the other sense can do it, so it traces figures, not circles. The aim is free in the open.
    const ahead = room(hx, hy) / sp;
    const tight = Math.min(needCw, needCcw) > sp / (r * (m ? 1.3 : 3.3));
    const steerIn = m ? STEER_IN_M : STEER_IN;
    const steerOut = m ? STEER_OUT_M : STEER_OUT;
    if (atSide === 0 ? tight || ahead < steerIn : tight || ahead < steerOut) {
      let side = needCw <= needCcw ? 1 : -1;
      const held = tNow - atSideT > SIDE_HOLD;
      if (atSide === 0) {
        if (atSpun * side > SPUN_FLIP && inside && needOf(-side) <= hard * 0.8) side = -side;
      } else if (held && atSpun * atSide > SPUN_FLIP && inside && needOf(-atSide) <= hard * 0.8) {
        side = -atSide;
      } else if (needOf(side) >= needOf(atSide) * (held ? 0.6 : SIDE_URGENT)) {
        side = atSide;
      }
      // each steer turns somewhat harder than it must, by a share drawn when it starts, so no two arcs are alike
      if (side !== atSide) {
        atSide = side;
        atSideT = tNow;
        atK = 1.15 + trnd() * 1.1;
      }
      const want = atSide * clamp(needOf(atSide) * atK, STEER_MIN, hard);
      if (atTurn * atSide < want * atSide) atTurn += (want - atTurn) * Math.min(1, 8 * dt);
    } else if (atSide !== 0) {
      // a steer over: a fresh aim for the new leg, more likely than not the other way
      atAimSense = atSide;
      atAimT = tNow;
      atSide = 0;
    }
    // the walk alone never turns harder than TURN_MAX; a steer may, while it lasts
    const free = m ? TURN_MAX_M : TURN_MAX;
    atTurn = clamp(atTurn, -(atSide === 0 ? free : hard), atSide === 0 ? free : hard);
    // how far it has wheeled one way of late: a turn's worth fades over some 7 s
    atSpun += atTurn * dt - atSpun * 0.15 * dt;
    atH += atTurn * dt;
    if (atH > TAU) atH -= TAU;
    else if (atH < -TAU) atH += TAU;
    atX += Math.cos(atH) * sp * dt;
    atY += Math.sin(atH) * sp * dt;
    // a resize can leave it far outside: never more than a turn's radius beyond its range, and never down to the
    // horizon, where it would lead the body into the ground (a short sky's band is less than a turn tall)
    atX = clamp(atX, xLo - r, xHi + r);
    atY = clamp(atY, yLo - r, Math.min(yHi + r, hz * 0.9));
  }

  // the arriving band's depth at `f` along it (0 at the far end, 1 at the murmuration) for a bird `zl` off its middle:
  // the far end deep in the distance, the band as thick as the body where it arrives
  function streamZ(f: number, zl: number): number {
    const zr = mobileQ.matches ? DEPTH_M : DEPTH;
    return atZ + (-zr - atZ) * (1 - f) + zl * (0.4 + 0.6 * (1 - f));
  }

  function seed(): void {
    const m = mobileQ.matches;
    tSeed = performance.now() / 1000;
    tNow = tSeed;
    kickT = tSeed + 3;
    flutNext = tSeed + 2;
    nFlut = 0;
    stepHz = layout.hz;
    for (const b of birds) {
      b.flutT = 0;
      b.flutC = 0;
      // its wingbeat, 4.5 to 6.5 a second from its own phase (a real starling beats faster, but on a screen four wing
      // phases at ten a second strobe rather than flap), and its size, a little its own (its depth does the rest)
      b.rate = 4.5 + Math.random() * 2;
      b.ph = Math.random();
      b.glide = 0;
      b.bank = 1;
      b.u = BIRD_H * SZ * (0.82 + Math.random() * 0.18);
      // when the roost begins it peels off with one of five groups, over 2.5 s
      b.delay = Math.min(2.5, ((Math.random() * 5) | 0) * 0.55 + Math.random() * 0.35);
    }
    const { W, hz } = layout;
    const zone = layout.clockZone;
    millCentre();
    placeTarget();
    cenX = atX;
    cenY = atY;
    cenZ = atZ;
    // the stream: it enters from the right, high in the sky and far off, and runs to the target, where the murmuration
    // gathers. A third of it is already in the sky; the rest pours in over the first five seconds.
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
    const zr = m ? DEPTH_M : DEPTH;
    for (const b of birds) {
      b.perched = false;
      b.stay = false;
      b.rI = -1;
      b.rd0 = 0;
      b.gr = 0;
      b.lit = Math.random() < 0.012;
      b.bsz = ROOST_H * (0.85 + Math.random() * 0.35);
      b.bfc = Math.random() < 0.7 ? -1 : 1;
      // a band of starlings, not a line: three overlapping lobes along the stream, each a soft clump
      const lr = Math.random();
      const centre = lr < 0.3 ? 0.15 : lr < 0.65 ? 0.45 : 0.75;
      const f = clamp(centre + (Math.random() + Math.random() - 1) * 0.26, 0, 1);
      const lat = (Math.random() + Math.random() - 1) * (lat0 + (lat1 - lat0) * f);
      b.sf = f;
      b.lat = lat;
      // and deep: from the far end of the band, out of the distance, up to the target's depth
      b.zl = (Math.random() + Math.random() - 1) * zr * 0.8;
      b.z = streamZ(f, b.zl);
      b.vz = 0;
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
    stayBirds.length = 0;
    for (const b of birds) if (b.stay) stayBirds.push(b);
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

  // the turning wave: every 1.5 to 4 s one bird in the core and every bird within KICK_R of it veer together, to one
  // side or the other and tipping toward or away from the viewer, hardest at the centre and fading to the rim;
  // alignment carries the turn on through their neighbours, so a wave of turning runs through the body and folds it
  // in depth. Small enough that the body never scatters.
  function kick(): void {
    kickT = tNow + KICK_MIN + Math.random() * (KICK_MAX - KICK_MIN);
    for (let tries = 0; tries < 8; tries++) {
      const b = birds[(Math.random() * N) | 0];
      if (!b || b.perched) continue;
      const s = cellStart[b.cell] ?? 0;
      const e = cellStart[b.cell + 1] ?? 0;
      if (e - s < CORE_N - 2) continue;
      const side = Math.random() < 0.5 ? -KICK : KICK;
      const tip = (Math.random() * 2 - 1) * KICK_Z;
      const r2 = KICK_R * KICK_R;
      for (const o of birds) {
        if (o.perched) continue;
        const ox = o.x - b.x;
        const oy = o.y - b.y;
        const d2 = ox * ox + oy * oy;
        if (d2 >= r2) continue;
        const sp = Math.hypot(o.vx, o.vy) || 1;
        const w = 1 - d2 / r2;
        const f = (side * w) / sp;
        const px = -o.vy * f;
        const py = o.vx * f;
        o.vx += px;
        o.vy += py;
        o.vz += tip * w;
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
  // the same bird fluttering: its wing at phase `ph` of a beat, as a second subpath traced in the body's sense (the tip
  // may fall either side of the shoulder line, so the shoulder's two points are taken in the order that keeps it so)
  function flapPoly(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    s: number,
    f: number,
    ph: number,
  ): void {
    perchedPoly(g, x, y, s, f);
    const tip = FLAP_TIP[(ph * 4) | 0] ?? FLAP_TIP[0];
    if (!tip) return;
    const cross =
      (FLAP_BACK.x - FLAP_FRONT.x) * (tip.y - FLAP_FRONT.y) -
      (FLAP_BACK.y - FLAP_FRONT.y) * (tip.x - FLAP_FRONT.x);
    const a = cross < 0 ? FLAP_FRONT : FLAP_BACK;
    const b = cross < 0 ? FLAP_BACK : FLAP_FRONT;
    g.moveTo(x + a.x * f * s, y - a.y * s);
    g.lineTo(x + b.x * f * s, y - b.y * s);
    g.lineTo(x + tip.x * f * s, y - tip.y * s);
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
      if (!b.perched || b.stay || b.flutT > tNow) continue;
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
      if (o === b || !o.perched || o.stay || o.flutT > tNow) continue;
      const oy = layerY(o);
      const os = 0.7 * o.bsz;
      if (o.x + os < l || o.x - os > l + w || oy < t || oy - o.bsz > t + h) continue;
      perchedPoly(lctx, o.x, oy, o.bsz, o.bfc);
    }
    lctx.fill();
    lctx.restore();
  }

  // a flutter: a perched bird beats its wing in place for a second, drawn live (a landscape bird is cut out of the layer
  // until it settles back in), then it is a perched silhouette again; not while it is fluttering or cooling down
  function flutter(b: Bird): boolean {
    if (b.flutT > tNow || tNow < b.flutC) return false;
    b.flutT = tNow + FLUT_S;
    b.flutC = tNow + FLUT_S + FLUT_COOL;
    if (!b.stay) layerCut(b);
    nFlut++;
    return true;
  }
  // a perched bird where it can be seen: in the landscape, or on a hairline that is on the land and on screen
  function seen(b: Bird): boolean {
    return b.perched && (!b.stay || (b.y > layout.hz + 2 && b.y < layout.H));
  }
  // a random flutter on a hairline bird that can be seen (one of the few, so they are listed and one is drawn), or on
  // a landscape bird (one of thousands, so a few draws find one); each says whether it found one
  const seenStay: Bird[] = [];
  function flutterHair(): boolean {
    seenStay.length = 0;
    for (const b of stayBirds) if (seen(b) && b.flutT <= tNow && tNow >= b.flutC) seenStay.push(b);
    const b = seenStay[(Math.random() * seenStay.length) | 0];
    return b !== undefined && flutter(b);
  }
  function flutterLand(): boolean {
    for (let tries = 0; tries < 12; tries++) {
      const b = birds[(Math.random() * N) | 0];
      if (b && !b.stay && seen(b) && flutter(b)) return true;
    }
    return false;
  }
  // the flutters a frame starts: about one every 3 s somewhere, on a hairline bird 70% of the time, else in the
  // landscape (the other place when the chosen one has no bird to spare, so the rate holds); and, when the pointer has
  // moved (or a finger tapped), the perched birds within its reach, a few at most
  function flutters(): void {
    if (tNow >= flutNext) {
      flutNext = tNow + FLUT_EVERY * (0.5 + Math.random());
      if (Math.random() < FLUT_HAIR) {
        if (!flutterHair()) flutterLand();
      } else if (!flutterLand()) flutterHair();
    }
    if (!ptrFlut) return;
    ptrFlut = false;
    const r2 = ptrR * ptrR;
    for (const b of birds) {
      if (nFlut >= FLUT_CAP) break;
      if (!b.perched) continue;
      const dx = b.x - ptrX;
      const dy = b.y - b.bsz * 0.5 - ptrY;
      if (dx * dx + dy * dy < r2 && seen(b)) flutter(b);
    }
  }

  // the sky resized (the horizon follows the scroll): every bird on the wing in the sky keeps its height as a share of
  // the sky's, and so do the target, the body's centre and the stream's entry; a perched bird rides with its perch, and a
  // bird over the land keeps its place over the text
  function rescale(hzOld: number, hzNew: number): void {
    const k = hzNew / hzOld;
    for (const b of birds) if (!b.perched && b.y < hzOld) b.y *= k;
    atY *= k;
    cenY *= k;
    streamY0 *= k;
  }

  function step(dt: number, roost: number, dusk: number): void {
    const { W, H, hz, perchLift } = layout;
    if (stepHz > 0 && hz !== stepHz) rescale(stepHz, hz);
    stepHz = hz;
    buildGrid();
    steerTarget(dt);
    const m = mobileQ.matches;
    // the murmuration's breath: separation and cohesion swing together, the body contracting into a dense core and
    // relaxing again; a fifth deeper at dusk, so the flock gathers low over the reeds before the roost takes it down
    const pulse = Math.sin((tNow * TAU) / PULSE_T) * PULSE_AMP * (1 + 0.2 * dusk);
    const sepR = (m ? SEP_R_M : SEP_R) * (1 - pulse);
    const sepR2 = sepR * sepR;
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
    const attract = m ? ATTRACT_M : ATTRACT;
    const edge = m ? EDGE_ZONE_M : EDGE_ZONE;
    const zr = m ? DEPTH_M : DEPTH;
    const focal = m ? FOCAL_M : FOCAL;
    const { x: czx, y: czy, r: czr } = layout.clockZone;
    const czr2 = czr * czr;
    const { x: nzx, y: nzy, r: nzr } = layout.navZone;
    const nzr2 = nzr * nzr;
    const since = tNow - roostT0;
    // the ground's push begins this far over the horizon and is firm at the reed tips
    const zone = hz * GROUND_ZONE;
    const zoneFirm = Math.max(1, zone - REED_H);
    if (roost === 0 && tNow >= kickT) kick();
    let gx = 0;
    let gy = 0;
    let gz = 0;
    let gn = 0;
    let nf = 0;
    for (const b of birds) {
      if (b.perched) {
        perchPos(b, tmp);
        b.x = tmp.x;
        b.y = tmp.y;
        if (roost === 0) {
          b.perched = false;
          b.flutT = 0;
          b.vy = -80;
          b.vx = (Math.random() - 0.5) * 60;
          layerDirty = true;
        } else {
          // a flutter ending: a perched silhouette again, back in the layer if it lives there
          if (b.flutT > tNow) nf++;
          else if (b.flutT) {
            b.flutT = 0;
            if (!b.stay) layerAdd(b);
          }
          continue;
        }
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
      // a perch is at depth 0
      let tz = 0;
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
              b.z = 0;
              b.vx = 0;
              b.vy = 0;
              b.vz = 0;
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
        tz = streamZ(g, b.zl);
        k = STREAM_K + 1.3 * back;
      } else {
        // the target: a weak pull, so the body drifts and rolls as a whole without ever lining up
        tx = atX;
        ty = atY;
        tz = atZ;
        k = 0;
      }
      const dx = tx - b.x;
      const dy = ty - b.y;
      const dz = tz - b.z;
      // across the screen: the roost's flight, its landing and its growth go by this
      const dist = Math.hypot(dx, dy) + 0.001;
      // on its way in it grows from its size on the wing to its size on the perch, eased over the whole flight from the
      // distance it set off at (never shrinking if a scroll moves its perch away); back on the wing it shrinks again
      if (rb > 0 && !leaving) {
        if (b.rd0 <= 0) b.rd0 = dist;
        const kk = clamp(1 - dist / b.rd0, 0, 1);
        b.gr = Math.max(b.gr, kk * kk * (3 - 2 * kk));
      } else if (rb === 0) {
        b.rd0 = 0;
        if (b.gr > 0) b.gr = Math.max(0, b.gr - dt / SHRINK_S);
      }
      // final approach: no flocking, no wander, just settle
      const landing = rb > 0 && !leaving && dist < 48;
      let sx = 0;
      let sy2 = 0;
      let sz = 0;
      let alx = 0;
      let aly = 0;
      let alz = 0;
      let cx = 0;
      let cy = 0;
      let cz = 0;
      let n = 0;
      const c = b.cell;
      const s = cellStart[c] ?? 0;
      const e0 = cellStart[c + 1] ?? 0;
      // how crowded its cell is on the screen: a crowd packs closer, the fringe is drawn back into the body
      const cnt = e0 - s;
      const sep2 =
        sepR2 * (1 - (1 - CROWD_MIN) * clamp((cnt - FRINGE_N) / (CROWD_N - FRINGE_N), 0, 1));
      const e = landing ? 0 : Math.min(e0, s + NEIGH);
      for (let q = s; q < e; q++) {
        const o = cellItems[q];
        if (!o || o === b || o.perched) continue;
        // its neighbours are the birds of its cell in its own layer of the body; the separation is in three
        // dimensions, so a bird in front of another is no crowd
        const oz = o.z - b.z;
        if (oz > Z_WIN || oz < -Z_WIN) continue;
        const ox = o.x - b.x;
        const oy = o.y - b.y;
        const d2 = ox * ox + oy * oy + oz * oz + 0.01;
        if (d2 < sep2) {
          sx -= ox / d2;
          sy2 -= oy / d2;
          sz -= oz / d2;
        }
        alx += o.vx;
        aly += o.vy;
        alz += o.vz;
        cx += ox;
        cy += oy;
        cz += oz;
        n++;
      }
      let fx = 0;
      let fy = 0;
      let fz = 0;
      // its heading, for the forward-only rules below: a starling joins the birds ahead and beside it, never the ones
      // behind, so cohesion and the edge pull lose any component pointing backwards along the heading
      const hsp = Math.hypot(b.vx, b.vy, b.vz) || 1;
      const hx = b.vx / hsp;
      const hy = b.vy / hsp;
      const hd = b.vz / hsp;
      if (n) {
        const coh = cohW * (0.3 + 0.7 * g);
        let gx = (cx / n) * coh;
        let gy = (cy / n) * coh;
        let gz = (cz / n) * coh;
        const back = gx * hx + gy * hy + gz * hd;
        if (back < 0) {
          gx -= back * hx;
          gy -= back * hy;
          gz -= back * hd;
        }
        fx += sx * SEP_W + (alx / n - b.vx) * alignW + gx;
        fy += sy2 * SEP_W + (aly / n - b.vy) * alignW + gy;
        fz += sz * SEP_W + (alz / n - b.vz) * alignW + gz;
      }
      if (rb === 0 && cnt <= FRINGE_N) {
        let ex = (cenX - b.x) * 0.2;
        let ey = (cenY - b.y) * 0.2;
        let ez = (cenZ - b.z) * 0.2;
        const back = ex * hx + ey * hy + ez * hd;
        if (back < 0) {
          ex -= back * hx;
          ey -= back * hy;
          ez -= back * hd;
        }
        fx += ex;
        fy += ey;
        fz += ez;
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
        fz += dz * k;
      } else {
        const d3 = Math.hypot(dist, dz);
        const f = (attract * Math.min(1, d3 / ATTRACT_R)) / d3;
        let ax = dx * f;
        let ay = dy * f;
        let az = dz * f;
        // mostly sideways once the target is behind: a bird ahead of the body slows a little and arcs round rather
        // than braking and doubling back
        const back = ax * hx + ay * hy + az * hd;
        if (back < 0) {
          ax -= back * hx * 0.6;
          ay -= back * hy * 0.6;
          az -= back * hd * 0.6;
        }
        fx += ax;
        fy += ay;
        fz += az;
      }
      if (rb > 0 && !leaving && dist < 7 && performance.now() > b.hopT) {
        b.perched = true;
        b.x = tx;
        b.y = ty;
        b.z = 0;
        b.vx = 0;
        b.vy = 0;
        b.vz = 0;
        if (!b.stay) layerAdd(b);
        continue;
      }
      // where it is seen on the screen, in perspective about the body's centre (see draw): the falcon, the corners, the
      // ground and the screen's edges go by this
      const pz = focal / (focal - b.z);
      const pk = pz + (1 - pz) * b.gr;
      const seenX = cenX + (b.x - cenX) * pk;
      const seenY = cenY + (b.y - cenY) * pk;
      // the falcon: within reach it flees; within sight it edges away and the flock takes alarm. Gentle enough that
      // the body opens a modest hole around the pointer and flows around it rather than scattering
      const mx = seenX - px;
      const my = seenY - py;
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
      const kx = seenX - czx;
      const ky = seenY - czy;
      const kd2 = kx * kx + ky * ky;
      if (kd2 < czr2) {
        const f = ((1 - Math.sqrt(kd2) / czr) * 300) / Math.sqrt(kd2 + 1);
        fx += kx * f;
        fy += ky * f;
      }
      // and the nav's corner, the same way
      const nx = seenX - nzx;
      const ny = seenY - nzy;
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
        fz += (Math.random() - 0.5) * 60;
      }
      // keep the flock off the land before it roosts: the ground pushes a bird up from a fifth of the sky over the
      // horizon, gently at first and growing with the square of the way down, firm at the reed tips, so a bird that dips
      // curves away well above the reeds rather than bouncing off a line. The sides and the top are open: a bird in the
      // murmuration may fly off the screen and come back, pushed back the same way the farther out it is, so the body's
      // edge crosses the screen's and turns back out of sight (the arriving stream is still on its way in)
      if (rb === 0) {
        const over = seenY - (hz - zone);
        if (over > 0) {
          const q = over / zoneFirm;
          fy -= GROUND_FIRM * q * q;
        }
        if (g >= 1) {
          const outX = seenX < 0 ? -seenX : seenX > W ? seenX - W : 0;
          if (outX > 0) {
            const q = Math.min(2, outX / edge);
            fx += (seenX < 0 ? 1 : -1) * EDGE_FIRM * q * q;
          }
          if (seenY < 0) {
            const q = Math.min(2, -seenY / edge);
            fy += EDGE_FIRM * q * q;
          }
        }
        // and the depth, the same way beyond its range
        const zOut = Math.abs(b.z) - zr * Z_OUT;
        if (zOut > 0) {
          const q = Math.min(2, zOut / (zr * 0.3));
          fz -= Math.sign(b.z) * EDGE_FIRM * q * q;
        }
      } else {
        // in the roost it comes to the perches' depth over its flight
        fz = -b.z * 9 - b.vz * 6;
      }
      const ovx = b.vx;
      const ovy = b.vy;
      b.vx += fx * dt;
      b.vy += fy * dt;
      b.vz += fz * dt;
      if (landing) {
        b.vx *= 0.7;
        b.vy *= 0.7;
        b.vx += dx * 2.2;
        b.vy += dy * 2.2;
      }
      // on the wing, the murmuration's pace, in three dimensions; in the roost, flight speed across the screen straight
      // to the perch, easing in to land
      const flying = rb === 0;
      const sp = flying ? Math.hypot(b.vx, b.vy, b.vz) : Math.hypot(b.vx, b.vy);
      const cap = leaving
        ? roostSp
        : rb > 0
          ? Math.min(roostSp, 60 + dist * 7)
          : maxSp + 135 * (1 - g);
      let ks = 1;
      if (sp > cap) ks = cap / sp;
      else if (sp < minSp && !landing) ks = sp ? minSp / sp : 1;
      if (flying && sp > 0) ks *= 1 + (cruise / (sp * ks) - 1) * Math.min(1, 1.5 * dt);
      b.vx *= ks;
      b.vy *= ks;
      if (flying) b.vz *= ks;
      // banking: its turn across the screen this frame, from the cross product of its last and new headings (sin of
      // the angle, no atan2), narrows the drawn wingspan, so a turning bird shows a thin profile like a banking starling
      const sp2 = Math.hypot(b.vx, b.vy);
      const turn = Math.abs(ovx * b.vy - ovy * b.vx) / (b.spd * sp2 + 1);
      b.spd = sp2;
      b.bank = 0.55 + 0.45 * (1 - Math.min(1, turn / 0.12));
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      // and the horizon itself, which no bird is seen to cross on the wing: a last stop the push all but never lets it
      // reach
      if (rb === 0 && cenY + (b.y - cenY) * pk > hz - 2) {
        b.y = cenY + (hz - 2 - cenY) / pk;
        if (b.vy > 0) b.vy = 0;
      }
      gx += b.x;
      gy += b.y;
      gz += b.z;
      gn++;
    }
    nFlut = nf;
    if (gn) {
      cenX = gx / gn;
      cenY = gy / gn;
      cenZ = gz / gn;
    }
  }

  function clear(): void {
    ctx.setTransform(layout.dpr, 0, 0, layout.dpr, 0, 0);
    ctx.clearRect(0, 0, layout.W, layout.H);
  }

  // a starling on the wing at (x, y), heading (hx, hy) across the screen: `len` long from the bill to the tail and `span`
  // wide in the wings' scale, the wings at beat phase `ph`; one side from the bill to the tail corner, then the other
  // side back up to the bill
  function wingPoly(
    x: number,
    y: number,
    hx: number,
    hy: number,
    len: number,
    span: number,
    ph: number,
  ): void {
    const c = hx * len;
    const s = hy * len;
    const pc = hx * span;
    const ps = hy * span;
    const w = WING[(ph * 4) | 0] ?? WING_LEVEL;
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

  // every bird is a crisp flat silhouette: on the wing, a body and two wings at its beat, dark against the sky (a
  // little hazed with distance) and slate over the land; perched, a starling, dark in the landscape and slate on the
  // land; a few lit; nothing translucent. Painted far to near: the farthest third of the sky's birds first, in the
  // most haze, then the middle, then the nearest; then the land's and the lit ones
  function draw(): void {
    const { W, H, hz } = layout;
    const focal = mobileQ.matches ? FOCAL_M : FOCAL;
    clear();
    // the landscape roost: one image, its bottom on the live horizon
    if (layerDirty) layerBuild();
    if (nRoost && layer.width > 1) ctx.drawImage(layer, 0, hz - layerH, W, layerH);
    for (let pass = PASS_FAR; pass <= PASS_LIT; pass++) {
      ctx.fillStyle = PASS_FILL[pass] ?? COL_DARK;
      ctx.beginPath();
      for (const b of birds) {
        if (b.perched) {
          const x = b.x;
          const y = b.y;
          if (b.flutT > tNow) {
            // fluttering: the perched silhouette with its wing beating, hopped up for the second (quickly up, settling
            // back as the flutter ends); a landscape bird is out of the layer meanwhile and drawn here in the layer's
            // colour, lifted clear of the crowd or the sail it sits on
            if (b.stay && (y < hz + 2 || y > H + 6)) continue;
            if (pass !== (b.stay ? (b.lit ? PASS_LIT : PASS_SLATE) : PASS_NEAR)) continue;
            const f = 1 - (b.flutT - tNow) / FLUT_S;
            const lift = b.stay ? FLUT_HOP : b.rI < nReed ? FLUT_HOP_REED : FLUT_HOP_MILL;
            const hop = b.bsz * lift * Math.sqrt(Math.sin(Math.PI * f));
            flapPoly(ctx, x, y - hop, b.bsz, b.bfc, (tNow * b.rate) % 1);
            continue;
          }
          // a perched starling on a hairline: a recognisable silhouette, its size and facing its own, on the land only
          if (!b.stay || y < hz + 2 || y > H + 6) continue;
          if (pass !== (b.lit ? PASS_LIT : PASS_SLATE)) continue;
          perchedPoly(ctx, x, y, b.bsz, b.bfc);
          continue;
        }
        // on the wing: where it is seen, in perspective about the body's centre
        const pz = focal / (focal - b.z);
        const k = pz + (1 - pz) * b.gr;
        const x = cenX + (b.x - cenX) * k;
        const y = cenY + (b.y - cenY) * k;
        if (x < -10 || x > W + 10 || y < -10 || y > H + 10) continue;
        const want = b.lit
          ? PASS_LIT
          : y >= hz
            ? PASS_SLATE
            : k < HAZE_FAR
              ? PASS_FAR
              : k < HAZE_MID
                ? PASS_MID
                : PASS_NEAR;
        if (pass !== want) continue;
        // the heading from its velocity, the wings from its beat, their span from its bank; its size its own at its
        // depth, and between that and its perched size by how far it has come on its way to its perch; its length
        // foreshortened by the share of its speed that is across the screen
        const uw = b.u * pz;
        const u = b.gr > 0 ? uw + (b.bsz * PERCH_TO_WING - uw) * b.gr : uw;
        const sp = Math.hypot(b.vx, b.vy);
        const fore = clamp(sp / (Math.hypot(sp, b.vz) || 1), FORE_MIN, 1);
        if (sp > 1e-3) wingPoly(x, y, b.vx / sp, b.vy / sp, u * fore, u * b.bank, b.ph);
        else wingPoly(x, y, 1, 0, u, u * b.bank, b.ph);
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
      flutters();
      // an occasional shuffle on the perch: a few px up and straight back down
      if (now - lastHop > 900 && Math.random() < 0.4) {
        lastHop = now;
        const b = birds[(Math.random() * N) | 0];
        if (b?.perched && b.flutT <= tNow && (!b.stay || b.y > layout.hz + 8)) {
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
    if (still && ph.roost > 0 && nFlut === 0 && allPerched()) return;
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
    nFlut = 0;
    for (const b of birds) {
      b.perched = true;
      b.flutT = 0;
      b.gr = 1;
      perchPos(b, tmp);
      b.x = tmp.x;
      b.y = tmp.y;
      b.z = 0;
      b.vx = 0;
      b.vy = 0;
      b.vz = 0;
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
      ptrFlut = true;
      ptrR = FLUT_R;
    },
    pointerLeft(): void {
      ptrUntil = 0;
    },
    tap(x: number, y: number): void {
      ptrX = x;
      ptrY = y;
      ptrUntil = performance.now() / 1000 + TOUCH_S;
      ptrFlut = true;
      ptrR = FLUT_R_TAP;
    },
  };
}
