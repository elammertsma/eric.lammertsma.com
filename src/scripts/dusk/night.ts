import { njt } from '@/data/profile';
import { clamp, cssNum, seededRandom, smooth } from '@/scripts/dusk/util';

export interface NightElements {
  /** `.stars svg.chart`: the constellation */
  chart: SVGSVGElement;
  /** `svg.field`: the background stars across the whole sky */
  field: SVGSVGElement;
  /** `.stars .cap`: the chart's subtitle; its `.caps` block (title and subtitle) is what the field keeps clear of */
  cap: HTMLElement;
  /** `.sky .first-star`: the evening star, the latest day out alone from dusk where the constellation will put it */
  first?: HTMLElement | null;
  /** `.stars .caps-sess`: the session chart's title and subtitle, shown and placed over its bars where there is room */
  sess?: HTMLElement | null;
}

/** What the night sky is drawn for: the viewport width, the night horizon (`horizonFor(4)`) and the phone layout. */
export interface NightLayout {
  width: number;
  hz4: number;
  mobile: boolean;
}

export interface Night {
  /** How long the draw-in plays when timed, in ms; `drawTo(p)` shows it `p` of the way through. */
  readonly duration: number;
  chart(layout: NightLayout): void;
  field(layout: NightLayout): void;
  /**
   * How far the draw-in has played, 0 (nothing) to 1 (the whole constellation): the stars appear one at a time in a
   * random order, each with a quick twinkle, then the line draws through them from the first day to the last, then the
   * axis, the dates and the values fade in together. Back at 0 it is cleared and the next play gets a fresh order.
   * `spark` false lights the stars without their twinkles, for a sky that is already out.
   */
  drawTo(p: number, spark?: boolean): void;
  /**
   * The night was left (true), or came back (false) before the chart was cleared: away, the evening star comes back
   * out at once, so it fades in where the chart's latest star fades out with the chart's box, which index.ts clears
   * only once it has faded.
   */
  away(on: boolean): void;
  /** The pointer at viewport (x, y): shows the labels of the lit star within HOVER_R of it, if any, and hides the rest. */
  hover(x: number, y: number): void;
  /** A finger at viewport (x, y): shows the labels of the lit star within TAP_R of it for TAP_MS, if any. */
  tap(x: number, y: number): void;
  /** The pointer left the page: no star's labels are shown. */
  leave(): void;
  /** The pointer at viewport (x, y) before the night: shows the evening star's figure while it is within HOVER_R. */
  hoverFirst(x: number, y: number): void;
  /** A finger at viewport (x, y) before the night: shows the evening star's figure for TAP_MS if it is within TAP_R. */
  tapFirst(x: number, y: number): void;
}

interface Node {
  x: number;
  y: number;
  r: number;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const f1 = (v: number): string => v.toFixed(1);
const fmt = (v: number): string => v.toLocaleString('en-US');

/**
 * The draw-in, in ms of the timed play: a lead while the chart box fades in, then a star every STAR_GAP_MS, each fading
 * and growing in over STAR_IN_MS while its twinkle (CSS, about 0.9 s) plays; once the last is in, the line draws over
 * LINE_MS; then the axis and the standing labels fade in over LABELS_MS. About 3.9 s for eight stars.
 */
const LEAD_MS = 250;
const STAR_GAP_MS = 220;
const STAR_IN_MS = 380;
const LINE_MS = 1200;
const LABELS_MS = 500;

/** A bar of an appearing star's twinkle, as long as the night sky's (twinkle.ts), and its width. */
const SPARK_LEN = 26;
const SPARK_LEN_MOBILE = 20;
const SPARK_W = 2;

/** 0 to n - 1 in a random order. */
function shuffled(n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i] ?? i;
    a[i] = a[j] ?? j;
    a[j] = t;
  }
  return a;
}

/**
 * The place of each star in the next play: the latest day's first, as the evening star is already out where it stands,
 * then the rest in a random order.
 */
function playOrder(n: number): number[] {
  const rest = shuffled(Math.max(0, n - 1)).map((k) => k + 1);
  return [...rest, 0];
}

/** The gap kept between two date labels under the axis. */
const DATE_GAP = 8;

/**
 * The constellation's plot is at most this many times as wide as its climb is tall (3:2), so on a wide screen the line
 * keeps a steep slope instead of stretching flat across the sky.
 */
const GROWTH_ASPECT = 1.5;
/** but never narrower than this on a wide screen (a short one gives the climb little height), so its dates fit */
const GROWTH_MIN_W = 440;
/**
 * The session chart beside it on a wide screen (none on a phone): two bars on the same baseline, drawn as the
 * constellation is, a star at each corner and a faint line through them, the taller with one or two more stars on its
 * sides. Each SESS_W px wide, SESS_BAR_GAP px apart, SESS_GAP px right of the constellation, and only where SESS_ROOM
 * px are left past the last bar for its labels.
 */
const SESS_GAP = 112;
const SESS_W = 44;
const SESS_BAR_GAP = 64;
const SESS_ROOM = 56;

/** How near, in viewport pixels, the pointer must be to a star to show its labels; a finger gets a wider target. */
const HOVER_R = 36;
const TAP_R = 44;
/** How long a tap shows a star's labels. */
const TAP_MS = 2000;

/**
 * A star as the pointer's target: its centre in the chart's box, its index (the draw-in's order says when it is in), and
 * the group of its on-demand labels (none for a star whose labels always stand).
 */
interface Target {
  g: Element | null;
  x: number;
  y: number;
  i: number;
}

/** A star's group, which the draw-in fades and grows in about its centre, and the twinkle that lights with it. */
interface Pt {
  g: Element;
  spark: Element | null;
  x: number;
  y: number;
}

/** Whether two centred boxes overlap, with `gap` kept between them. */
function overlaps(a: Box, b: Box, gap: number): boolean {
  return Math.abs(a.x - b.x) < (a.w + b.w) / 2 + gap && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + gap;
}

/** The night sky: the constellation (NJT Tracker's real monthly active users, one star a day) and the field of stars around it. */
export function createNight(els: NightElements): Night {
  const daily = njt.points;
  const n = daily.length;
  // the draw-in's phases as shares of the play: where the k-th star of the order begins, how long it takes to come in,
  // and when the line and then the labels run
  const starsMs = LEAD_MS + Math.max(0, n - 1) * STAR_GAP_MS + STAR_IN_MS;
  const duration = starsMs + LINE_MS + LABELS_MS;
  const STAR_IN = STAR_IN_MS / duration;
  const LINE_A = starsMs / duration;
  const LINE_B = (starsMs + LINE_MS) / duration;
  // in sky pixels: what the background stars keep clear of
  let geom: { nodes: Node[]; boxes: Box[] } = { nodes: [], boxes: [] };
  // the draw-in: the order of the stars, which have lit (so a twinkle plays once, and not again when a resize redraws the
  // chart), the stars, the line and its length, the axis and the labels, and how far it has played (nothing, until told)
  let rank = playOrder(n);
  const lit: boolean[] = Array.from({ length: n }, () => false);
  let pts: Pt[] = [];
  let link: Element | null = null;
  let linkLen = 0;
  let axis: Element | null = null;
  let labels: Element | null = null;
  // the session chart (none on a phone): its stars, each with when it comes out in the play and whether it has (so its
  // twinkle plays once), and its two outlines with their lengths
  let spts: (Pt & { t0: number })[] = [];
  let slit: boolean[] = [];
  let slinks: { el: Element; len: number }[] = [];
  let progress = 0;
  const starAt = (i: number): number => (LEAD_MS + (rank[i] ?? 0) * STAR_GAP_MS) / duration;
  // the labels shown on demand: every star as a target for the pointer, the group showing, and the timer of a tap
  let targets: Target[] = [];
  let shown: Element | null = null;
  let tapTimer = 0;
  // the evening star: its centre in the viewport (the sky's top is the viewport's), whether its figure shows, and the
  // timer of a tap on it
  let firstAt = { x: -1e4, y: -1e4 };
  let firstShown = false;
  let firstTimer = 0;

  // the text above the chart: the subtitle's `.caps` block, which holds the title too, or the subtitle alone
  const caps = (): Element => els.cap.closest('.caps') ?? els.cap;

  // the chart is drawn 1:1 in page pixels for the night horizon: the baseline runs the full hairline width, the
  // labels sit 12px off their node along the local normal, on the empty side of the line
  function chart({ width: W, hz4, mobile: m }: NightLayout): void {
    const first = daily[0];
    const last = daily[daily.length - 1];
    if (!first || !last) return;
    const top = cssNum('--chart-top', 80);
    const side = cssNum('--chart-side', 72);
    const bottom = m ? cssNum('--chart-bottom', 38) : cssNum('--mill-h', 124) + 6;
    const w = Math.max(200, W - side * 2);
    const h = Math.max(120, hz4 - top - bottom);
    const fs = cssNum('--fs-chart', 13);
    const fsd = cssNum('--fs-chart-date', 12);
    const ch = fs * 0.6;
    const chd = fsd * 0.6;
    const axisY = h - 30;
    // the title sits above the subtitle at the top of the box: the chart's top padding grows by its measured height, so
    // the highest star keeps the same distance from the text as before. Where the subtitle reaches over the last star
    // (a phone, or a plot held to 3:2 that ends short of the subtitle's end, with room for the star's label), the last
    // star's label, up and left of it, would land in the subtitle, so there the whole block counts.
    const block = caps();
    const title = block.querySelector('.cap-title');
    const titleH = title ? title.getBoundingClientRect().height : 0;
    const blockR = block.getBoundingClientRect();
    // the constellation's plot: as wide as the box, or 3:2 to its climb where that is narrower (a wide screen), down to
    // GROWTH_MIN_W; the lowest value (the first day's 0) sits on the axis itself, the highest at the top pad
    const plotW = (pad: number): number =>
      m ? w : Math.min(w, Math.max(GROWTH_MIN_W, GROWTH_ASPECT * (axisY - pad)));
    let topPad = 26 + titleH;
    if (m) topPad = 26 + blockR.height;
    else if (plotW(topPad) < blockR.width + 80) topPad = 26 + blockR.height + fs;
    const span = axisY - topPad;
    const gw = plotW(topPad);
    // the session chart: its first bar SESS_GAP right of the constellation and clear of its title block, the second
    // SESS_BAR_GAP past it, where the box has room. Its bars start under its own title block (as tall as the
    // constellation's), its value over each bar
    const sess = njt.sessions;
    const barW = SESS_W;
    const sx0 = Math.max(gw + SESS_GAP, blockR.width + SESS_GAP / 2);
    const sx1 = sx0 + barW + SESS_BAR_GAP;
    const sessEnd = sx1 + barW;
    const sessOn = !m && sessEnd + SESS_ROOM <= w;
    const sessTop = blockR.height + 26 + fs;
    const hOurs = Math.max(24, axisY - sessTop);
    const hTheirs = (hOurs * sess.theirs.secs) / sess.ours.secs;
    const lo = daily.reduce((acc, p) => Math.min(acc, p.value), first.value);
    const hi = daily.reduce((acc, p) => Math.max(acc, p.value), lo);
    const rise = hi - lo || 1;
    // the stars are sized like stars, in a band above the field's (0.6 to 1.5px), seeded so the sky is the same on every
    // load and loosely ordered by value so the big days still read larger; their brightness varies a little too
    const rnd = seededRandom(9021);
    // on a phone 108 stars sit 2.8px apart, so they stay small there (still above the field's 0.6 to 1.5)
    const rLo = m ? 1.5 : 2.2;
    const rHi = m ? 2.3 : 3.6;
    const nodes = daily.map((p, i) => ({
      x: (i / (n - 1)) * gw,
      y: axisY - ((p.value - lo) / rise) * span,
      r: rLo + (rHi - rLo) * clamp(0.6 * (p.value / hi) + 0.4 * rnd(), 0, 1),
      o: 0.75 + 0.25 * rnd(),
      v: p.value,
      label: p.label,
    }));
    // the line's length, for the dash that draws it in from the first day to the last
    let len = 0;
    for (let i = 1; i < n; i++) {
      const a = nodes[i - 1];
      const b = nodes[i];
      if (a && b) len += Math.hypot(b.x - a.x, b.y - a.y);
    }
    len = len || 1;
    // the named stars, value above and date below: the first of every month and the last day; the subtitle carries the span
    const labelOn = [
      ...new Set(daily.flatMap((p, i) => (p.date.endsWith('-01') || i === n - 1 ? [i] : []))),
    ];
    // the twinkle's bar: a gradient from nothing at the tips to the warm star colour at the centre (its stops are styled)
    let s = `<defs><linearGradient id="spark-bar"><stop offset="0"/><stop offset="0.5"/><stop offset="1"/></linearGradient></defs>`;
    // one faint baseline and no ticks: a star's size and brightness carry its value. First, so the stars and the line
    // paint over it (the first day's star sits on it)
    s += `<line class="axis" x1="0" y1="${f1(axisY)}" x2="${f1(sessOn ? sessEnd : gw)}" y2="${f1(axisY)}" opacity="0"/>`;
    // the line carries a dash as long as itself, offset to hide it; drawTo() slides the offset back to reveal it (2px of slack so
    // a rounding never leaves the last segment short)
    const dash = f1(len + 2);
    s += `<polyline class="link" points="${nodes.map((p) => `${f1(p.x)},${f1(p.y)}`).join(' ')}" stroke-dasharray="${dash}" stroke-dashoffset="${dash}"/>`;
    // each star's twinkle, under the stars: the plus of the night sky's, two bars through the star's centre; drawTo()
    // turns it to a random angle and starts its animation when the star lights
    const sl = m ? SPARK_LEN_MOBILE : SPARK_LEN;
    const bar = `<rect x="${f1(-sl / 2)}" y="${f1(-SPARK_W / 2)}" width="${f1(sl)}" height="${f1(SPARK_W)}"/>`;
    s += `<g class="sparks">`;
    nodes.forEach((p) => {
      s += `<g transform="translate(${f1(p.x)} ${f1(p.y)})"><g class="spark">${bar}<g transform="rotate(90)">${bar}</g></g></g>`;
    });
    s += `</g><g class="pts">`;
    nodes.forEach((p) => {
      // each star in its own group: the draw-in sets the group's opacity and scale, the dimming the circle's own, so
      // neither undoes the other
      s += `<g class="pt" opacity="0"><circle class="st" cx="${f1(p.x)}" cy="${f1(p.y)}" r="${p.r.toFixed(2)}" opacity="${p.o.toFixed(2)}"/></g>`;
    });
    s += `</g>`;
    // the session chart, as the constellation is drawn: each bar a faint line up from the axis, across and back down,
    // through a star at each corner, the taller bar with one or two more stars on its sides; the stars come out among
    // the constellation's, at random through its stars' part of the play, then the lines draw while its line does
    type SStar = { x: number; y: number; r: number; o: number; theirs: boolean };
    const sstars: SStar[] = [];
    const souts: { pts: string; len: number; theirs: boolean }[] = [];
    if (sessOn) {
      const srnd = seededRandom(4711);
      const star = (x: number, y: number, theirs: boolean): void => {
        sstars.push({ x, y, r: rLo + (rHi - rLo) * srnd(), o: 0.75 + 0.25 * srnd(), theirs });
      };
      for (const [x0, bh, theirs] of [
        [sx0, hOurs, false],
        [sx1, hTheirs, true],
      ] as const) {
        const top = axisY - bh;
        star(x0, axisY, theirs);
        star(x0, top, theirs);
        star(x0 + barW, top, theirs);
        star(x0 + barW, axisY, theirs);
        souts.push({
          pts: `${f1(x0)},${f1(axisY)} ${f1(x0)},${f1(top)} ${f1(x0 + barW)},${f1(top)} ${f1(x0 + barW)},${f1(axisY)}`,
          len: 2 * bh + barW,
          theirs,
        });
      }
      // one or two more on the taller bar's sides, clear of its corners, the second on the other side
      const extra = srnd() < 0.5 ? 1 : 2;
      let side = srnd() < 0.5 ? 0 : 1;
      for (let k = 0; k < extra; k++) {
        star(sx0 + side * barW, axisY - hOurs * (0.25 + 0.5 * srnd()), false);
        side = 1 - side;
      }
      s += `<g class="sess">`;
      for (const o of souts) {
        s += `<polyline class="link${o.theirs ? ' theirs' : ''}" points="${o.pts}" stroke-dasharray="${f1(o.len + 2)}" stroke-dashoffset="${f1(o.len + 2)}"/>`;
      }
      s += `<g class="sparks">`;
      for (const p of sstars) {
        s += `<g transform="translate(${f1(p.x)} ${f1(p.y)})"><g class="spark">${bar}<g transform="rotate(90)">${bar}</g></g></g>`;
      }
      s += `</g>`;
      for (const p of sstars) {
        s += `<g class="spt" opacity="0"><circle class="st${p.theirs ? ' theirs' : ''}" cx="${f1(p.x)}" cy="${f1(p.y)}" r="${p.r.toFixed(2)}" opacity="${p.o.toFixed(2)}"/></g>`;
      }
      s += `</g>`;
    }
    s += `<g class="labels" opacity="0">`;
    // a value label's centre on the `flip` side (1 below the rising line, -1 above) of node i, along the local normal,
    // 12px off the star (4px on a phone, where the label hugs its node)
    const valAt = (i: number, flip: number, lw: number): { cx: number; cy: number } => {
      const p = nodes[i] ?? { x: 0, y: 0, r: 0 };
      const a = nodes[Math.max(0, i - 1)] ?? p;
      const b = nodes[Math.min(n - 1, i + 1)] ?? p;
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      const dl = Math.hypot(dx, dy) || 1;
      dx /= dl;
      dy /= dl;
      // the normal that points below the rising line
      let nx = -dy;
      let ny = dx;
      if (ny < 0) {
        nx = -nx;
        ny = -ny;
      }
      const ext = (Math.abs(nx) * lw + Math.abs(ny) * fs) / 2 + p.r + (m ? 4 : 12);
      return { cx: p.x + nx * flip * ext, cy: p.y + ny * flip * ext };
    };
    // a value label stays on the stars' side of the axis, 3px clear of it: under it are the dates
    const aboveAxis = (b: Box): boolean => b.y + b.h / 2 <= axisY - 3;
    const boxes: Box[] = [];
    let prev: { x: number; y: number; flip: number } | null = null;
    for (const i of labelOn) {
      const p = nodes[i];
      if (!p) continue;
      const txt = fmt(p.v);
      const lw = txt.length * ch;
      const lh = fs;
      let flip = 1;
      if (prev && Math.hypot(p.x - prev.x, p.y - prev.y) < 60) flip = -prev.flip; // crowded: alternate above and below
      let { cx, cy } = valAt(i, flip, lw);
      if (cx + lw / 2 > gw + 1) {
        // the last node: up and left, inside the hairline width
        flip = -flip;
        ({ cx, cy } = valAt(i, flip, lw));
      }
      if (!aboveAxis({ x: cx, y: cy, w: lw, h: lh })) {
        // a low star (the first month's, now the scale starts on the axis): above the line instead
        flip = -flip;
        ({ cx, cy } = valAt(i, flip, lw));
      }
      if (cx - lw / 2 < 0) cx = lw / 2;
      if (i === 0) {
        // the first value: above-right of its node, clear of the axis and its date
        cx = p.x + p.r + 6 + lw / 2;
        cy = p.y - p.r - fs * 0.7;
      }
      boxes.push({ x: cx, y: cy, w: lw, h: lh });
      prev = { x: p.x, y: p.y, flip };
      s += `<text class="val" x="${f1(cx)}" y="${f1(cy + fs * 0.36)}" text-anchor="middle">${txt}</text>`;
    }
    // the dates under the axis: the first flush left, the last flush right, the month starts centred on their star. One that
    // would run into the next (on a phone, Oct 1 into Oct 16) slides left until DATE_GAP is clear, never past the left edge
    const dates = labelOn.flatMap((i) => {
      const p = nodes[i];
      if (!p) return [];
      const anchor = i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle';
      const lw = p.label.length * chd;
      const cx = p.x + (anchor === 'start' ? lw / 2 : anchor === 'end' ? -lw / 2 : 0);
      return [{ i, p, anchor, lw, cx, shift: 0 }];
    });
    for (let k = dates.length - 2; k >= 0; k--) {
      const d = dates[k];
      const next = dates[k + 1];
      if (!d || !next) continue;
      const maxCx = next.cx - next.shift - next.lw / 2 - DATE_GAP - d.lw / 2;
      if (d.cx > maxCx) d.shift = Math.min(d.cx - maxCx, d.cx - d.lw / 2);
    }
    const dateY = axisY + 22;
    const dateBoxes: Box[] = [];
    for (const d of dates) {
      s += `<text class="date" x="${f1(d.p.x - d.shift)}" y="${f1(dateY)}" text-anchor="${d.anchor}">${d.p.label}</text>`;
      dateBoxes.push({ x: d.cx - d.shift, y: dateY - fsd * 0.36, w: d.lw, h: fsd });
    }
    boxes.push(...dateBoxes);
    // the session chart's labels, with the axis and the dates: each bar's length over it and its name under the axis
    if (sessOn) {
      const bars = [
        { x: sx0 + barW / 2, h: hOurs, bar: sess.ours, theirs: false },
        { x: sx1 + barW / 2, h: hTheirs, bar: sess.theirs, theirs: true },
      ];
      for (const b of bars) {
        const top = axisY - b.h;
        const vw = b.bar.text.length * ch;
        const dw = b.bar.label.length * chd;
        s += `<text class="val${b.theirs ? ' theirs' : ''}" x="${f1(b.x)}" y="${f1(top - 8)}" text-anchor="middle">${b.bar.text}</text>`;
        s += `<text class="date" x="${f1(b.x)}" y="${f1(dateY)}" text-anchor="middle">${b.bar.label}</text>`;
        boxes.push(
          { x: b.x, y: (top + axisY) / 2, w: barW + 8, h: axisY - top + 8 },
          { x: b.x, y: top - 8 - fs * 0.36, w: vw, h: fs },
          { x: b.x, y: dateY - fsd * 0.36, w: dw, h: fsd },
        );
      }
    }
    s += `</g><g class="hovs">`;
    // the other stars' labels, shown while the pointer is near one (a tap shows them for a moment): a value on whichever
    // side of the line is clear of the standing labels, and a date under the axis at the star, slid aside to clear a
    // standing date; where the axis has no room (a phone), the date sits under the value instead
    const hoverBoxes: Box[] = [];
    nodes.forEach((p, i) => {
      if (labelOn.includes(i)) return;
      const txt = fmt(p.v);
      const lw = txt.length * ch;
      const place = (flip: number): Box => {
        const { cx, cy } = valAt(i, flip, lw);
        return { x: clamp(cx, lw / 2, gw - lw / 2), y: cy, w: lw, h: fs };
      };
      const below = place(1);
      // clear of the standing labels, and above the axis, which the lowest stars sit close to
      const clear = (b: Box): boolean => aboveAxis(b) && !boxes.some((o) => overlaps(b, o, 2));
      const above = place(-1);
      let val = clear(below) ? below : clear(above) || !aboveAxis(below) ? above : below;
      const dw = p.label.length * chd;
      let d: Box = { x: clamp(p.x, dw / 2, gw - dw / 2), y: dateY - fsd * 0.36, w: dw, h: fsd };
      const hit = dateBoxes.find((o) => overlaps(d, o, DATE_GAP));
      if (hit) {
        const side = p.x >= hit.x ? 1 : -1;
        d = {
          ...d,
          x: clamp(hit.x + side * ((hit.w + dw) / 2 + DATE_GAP), dw / 2, gw - dw / 2),
        };
      }
      if (dateBoxes.some((o) => overlaps(d, o, DATE_GAP))) {
        // no room on the axis: the date goes with its value, under it below the line or over it above, so it never
        // lands between the value and its star. A low star has no room for the pair under the line (the date would
        // cross the axis), so its pair goes above
        const off = (fs + fsd) / 2 + 3;
        const pairs = [
          { v: below, d: { x: below.x, y: below.y + off, w: dw, h: fsd } },
          { v: above, d: { x: above.x, y: above.y - off, w: dw, h: fsd } },
        ];
        const fits = (q: { v: Box; d: Box }): boolean =>
          clear(q.v) && clear(q.d) && q.d.y - fsd / 2 >= 0;
        const pair = pairs.find(fits) ?? pairs.find((q) => q.v === val) ?? pairs[1];
        if (pair) ({ v: val, d } = pair);
      }
      hoverBoxes.push(val, d);
      s += `<g class="hov" data-i="${i}"><text class="val" x="${f1(val.x)}" y="${f1(val.y + fs * 0.36)}" text-anchor="middle">${txt}</text><text class="date" x="${f1(d.x)}" y="${f1(d.y + fsd * 0.36)}" text-anchor="middle">${p.label}</text></g>`;
    });
    s += `</g>`;
    els.chart.setAttribute('viewBox', `0 0 ${f1(w)} ${f1(h)}`);
    // the box, hung from the sky's top, as tall as the viewBox, so it ends `bottom` over the night horizon
    els.chart.parentElement?.style.setProperty('--chart-h', `${f1(h)}px`);
    els.chart.innerHTML = s;
    link = els.chart.querySelector('.link');
    linkLen = len + 2;
    axis = els.chart.querySelector('.axis');
    labels = els.chart.querySelector('.labels');
    // the session chart's stars come out at random through the constellation's stars' part of the play
    const sessSparks = [...els.chart.querySelectorAll('.sess .spark')];
    spts = [...els.chart.querySelectorAll('.spt')].map((g, i) => ({
      g,
      spark: sessSparks[i]?.parentElement ?? null,
      x: sstars[i]?.x ?? 0,
      y: sstars[i]?.y ?? 0,
      t0: (LEAD_MS + Math.random() * (starsMs - LEAD_MS - STAR_IN_MS)) / duration,
    }));
    slit = spts.map(() => false);
    slinks = [...els.chart.querySelectorAll('.sess .link')].map((el, i) => ({
      el,
      len: (souts[i]?.len ?? 0) + 2,
    }));
    // the session chart's title block over its bars, or none
    if (els.sess) {
      els.sess.hidden = !sessOn;
      els.sess.style.setProperty('--sess-x', `${f1(sx0 - 2)}px`);
    }
    const sparks = [...els.chart.querySelectorAll('.spark')];
    pts = [...els.chart.querySelectorAll('.pt')].map((g, i) => ({
      g,
      spark: sparks[i]?.parentElement ?? null,
      x: nodes[i]?.x ?? 0,
      y: nodes[i]?.y ?? 0,
    }));
    shown = null;
    targets = nodes.map((p, i) => ({
      g: els.chart.querySelector(`.hov[data-i="${i}"]`),
      x: p.x,
      y: p.y,
      i,
    }));
    apply(false);
    // the evening star stands where the night will put the latest day's star. The chart box ends `bottom` over the
    // night's horizon (it hangs from --chart-top, --chart-h tall in this script's own pixels, so a phone's toolbar,
    // which makes CSS vh taller than innerHeight, does not move it) and maps the viewBox xMinYMax meet at its rendered
    // scale, so the star is measured up from the box's bottom, where the stars are anchored
    const lastNode = nodes[n - 1];
    if (els.first && lastNode) {
      const cb = els.chart.getBoundingClientRect();
      const sc = cb.width > 0 && cb.height > 0 ? Math.min(cb.width / w, cb.height / h) : 1;
      firstAt = { x: side + lastNode.x * sc, y: hz4 - bottom - (h - lastNode.y) * sc };
      els.first.style.setProperty('--fs-x', `${f1(firstAt.x)}px`);
      els.first.style.setProperty('--fs-y', `${f1(firstAt.y)}px`);
      els.first.style.setProperty('--fs-r', `${lastNode.r.toFixed(2)}px`);
    }
    // the title and subtitle as one box, so no field star sits under either line (and the session chart's, if shown)
    const capBox = (el: Element): Box => {
      const r = el.getBoundingClientRect();
      return { x: (r.left + r.right) / 2, y: top + r.height / 2, w: r.width, h: r.height };
    };
    geom = {
      nodes: nodes.map((p) => ({ x: p.x + side, y: p.y + top, r: p.r })),
      boxes: [
        ...[...boxes, ...hoverBoxes].map((b) => ({ x: b.x + side, y: b.y + top, w: b.w, h: b.h })),
        capBox(block),
        ...(sessOn && els.sess ? [capBox(els.sess)] : []),
      ],
    };
  }

  // the on-demand labels of the star nearest to viewport (x, y), within `r` of it, once the draw-in has lit it: none when
  // that star's labels always stand, so a finger on it does not pop its neighbour's (on a phone the stars sit closer
  // than a finger's reach). The chart's box maps its viewBox 1:1 in page pixels (xMinYMax meet), read when asked, never
  // per frame.
  function nearest(x: number, y: number, r: number): Element | null {
    if (targets.length === 0) return null;
    const cb = els.chart.getBoundingClientRect();
    const vb = els.chart.viewBox.baseVal;
    if (y < cb.top - r || y > cb.bottom + r || x < cb.left - r || x > cb.right + r) return null;
    const sc =
      vb.width > 0 && vb.height > 0 ? Math.min(cb.width / vb.width, cb.height / vb.height) : 1;
    const oy = cb.top + (cb.height - (vb.height > 0 ? vb.height : cb.height) * sc);
    let best: Target | null = null;
    let bestD = r;
    for (const s of targets) {
      const d = Math.hypot(s.x * sc + cb.left - x, s.y * sc + oy - y);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best && progress >= starAt(best.i) + STAR_IN ? best.g : null;
  }

  function show(g: Element | null): void {
    if (g === shown) return;
    shown?.classList.remove('show');
    shown = g;
    g?.classList.add('show');
  }

  function hover(x: number, y: number): void {
    if (!firstTimer) showFirst(false);
    if (tapTimer) return; // a tap's labels stay their moment
    show(nearest(x, y, HOVER_R));
  }

  function tap(x: number, y: number): void {
    const g = nearest(x, y, TAP_R);
    if (tapTimer) clearTimeout(tapTimer);
    tapTimer = 0;
    show(g);
    if (g) {
      tapTimer = window.setTimeout(() => {
        tapTimer = 0;
        show(null);
      }, TAP_MS);
    }
  }

  function leave(): void {
    if (!tapTimer) show(null);
    if (!firstTimer) showFirst(false);
  }

  // the evening star's figure: only while the star is out (the sun model brings it out in the dusk; its inner box's
  // opacity follows --sun) and the pointer is near it
  function showFirst(on: boolean): void {
    if (on === firstShown || !els.first) return;
    firstShown = on;
    els.first.classList.toggle('show', on);
  }
  function firstOut(): boolean {
    const inner = els.first?.firstElementChild;
    return !!inner && parseFloat(getComputedStyle(inner).opacity) > 0.5;
  }
  const nearFirst = (x: number, y: number, r: number): boolean =>
    Math.hypot(x - firstAt.x, y - firstAt.y) < r && firstOut();

  function hoverFirst(x: number, y: number): void {
    if (!tapTimer) show(null);
    if (firstTimer) return; // a tap's figure stays its moment
    showFirst(nearFirst(x, y, HOVER_R));
  }

  function tapFirst(x: number, y: number): void {
    const on = nearFirst(x, y, TAP_R);
    if (firstTimer) clearTimeout(firstTimer);
    firstTimer = 0;
    showFirst(on);
    if (on) {
      firstTimer = window.setTimeout(() => {
        firstTimer = 0;
        showFirst(false);
      }, TAP_MS);
    }
  }

  // the draw at `progress`: each star fades in from a quarter of its size at its place in the order, its twinkle starting
  // as it does (once: `lit` remembers, and a star that goes dark again stops it); then the line is revealed along its
  // length; then the axis and the labels fade in
  // a star `e` of the way in: faded and grown in from a quarter of its size about its centre
  function lightIn(pt: Pt, e: number): void {
    pt.g.setAttribute('opacity', e.toFixed(3));
    if (e > 0 && e < 1) {
      const k = (0.25 + 0.75 * e).toFixed(3);
      pt.g.setAttribute(
        'transform',
        `translate(${f1(pt.x)} ${f1(pt.y)}) scale(${k}) translate(${f1(-pt.x)} ${f1(-pt.y)})`,
      );
    } else pt.g.removeAttribute('transform');
  }
  // a star's twinkle as it lights, at a random angle, or stopped
  function spark(pt: Pt, on: boolean): void {
    const host = pt.spark;
    if (!host) return;
    if (on) {
      host.setAttribute(
        'transform',
        `translate(${f1(pt.x)} ${f1(pt.y)}) rotate(${Math.round(Math.random() * 90)})`,
      );
      host.classList.add('on');
    } else host.classList.remove('on');
  }

  function apply(sparkOn: boolean): void {
    pts.forEach((pt, i) => {
      const t0 = starAt(i);
      lightIn(pt, smooth(progress, t0, t0 + STAR_IN));
      const on = progress > t0;
      if (on === lit[i]) return;
      lit[i] = on;
      spark(pt, on && sparkOn);
    });
    if (link) {
      link.setAttribute('stroke-dashoffset', f1(linkLen * (1 - smooth(progress, LINE_A, LINE_B))));
    }
    // the session chart: its stars like the constellation's, then its lines, both drawn at the same pace while the
    // constellation's line draws, so the shorter is done first
    spts.forEach((pt, i) => {
      const e = smooth(progress, pt.t0, pt.t0 + STAR_IN);
      lightIn(pt, e);
      const on = progress > pt.t0;
      if (on !== slit[i]) {
        slit[i] = on;
        spark(pt, on && sparkOn);
      }
    });
    const longest = slinks.reduce((acc, l) => Math.max(acc, l.len), 0);
    const drawnPx = clamp((progress - LINE_A) / (LINE_B - LINE_A), 0, 1) * longest;
    for (const l of slinks)
      l.el.setAttribute('stroke-dashoffset', f1(Math.max(0, l.len - drawnPx)));
    const o = smooth(progress, LINE_B, 1).toFixed(3);
    axis?.setAttribute('opacity', o);
    labels?.setAttribute('opacity', o);
    hand();
  }

  // the evening star holds its place until the latest day's star is wholly in beneath it, then fades (Sky.astro), so
  // the hand-over has no gap; with the night left, it is out again at once
  let gone = false;
  function hand(): void {
    els.first?.classList.toggle('handed', !gone && n > 0 && progress >= starAt(n - 1) + STAR_IN);
  }
  function away(on: boolean): void {
    gone = on;
    hand();
  }

  function drawTo(p: number, spark = true): void {
    const v = clamp(p, 0, 1);
    if (v === progress) return;
    // cleared: the next play has a fresh order
    if (v === 0) rank = playOrder(n);
    progress = v;
    apply(spark);
  }

  function nearChart(x: number, y: number): boolean {
    const padN = 12;
    for (const nd of geom.nodes) if (Math.hypot(x - nd.x, y - nd.y) < nd.r + padN) return true;
    for (const b of geom.boxes) {
      if (
        x > b.x - b.w / 2 - padN &&
        x < b.x + b.w / 2 + padN &&
        y > b.y - b.h / 2 - padN &&
        y < b.y + b.h / 2 + padN
      )
        return true;
    }
    return false;
  }

  // the rest of the night sky: background stars across the whole sky, none within 12px of a node or a label
  function field({ width: W, hz4, mobile }: NightLayout): void {
    const n = mobile ? 70 : 130;
    const rnd = seededRandom(1234567);
    let out = '';
    for (let i = 0; i < n; i++) {
      const x = rnd() * W;
      const y = rnd() * hz4;
      const r = 0.6 + rnd() * 0.9;
      const o = 0.25 + rnd() * 0.55;
      const warm = rnd() < 0.3;
      if (nearChart(x, y)) continue;
      out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" opacity="${o.toFixed(2)}"${warm ? ' class="warm"' : ''}/>`;
    }
    els.field.innerHTML = out;
  }

  return { duration, chart, field, drawTo, away, hover, tap, leave, hoverFirst, tapFirst };
}
