import { njt } from '@/data/profile';
import { clamp, cssNum, seededRandom, smooth } from '@/scripts/dusk/util';

export interface NightElements {
  /** `.stars svg.chart`: the constellation */
  chart: SVGSVGElement;
  /** `svg.field`: the background stars across the whole sky */
  field: SVGSVGElement;
  /** `.stars .cap`: the chart's subtitle; its `.caps` block (title and subtitle) is what the field keeps clear of */
  cap: HTMLElement;
}

/** What the night sky is drawn for: the viewport width, the night horizon (`horizonFor(4)`) and the phone layout. */
export interface NightLayout {
  width: number;
  hz4: number;
  mobile: boolean;
}

export interface Night {
  chart(layout: NightLayout): void;
  field(layout: NightLayout): void;
  /**
   * How far the constellation is drawn, 0 (only the baseline) to 1 (every star and label out): the line
   * draws from the first day to the last and each star lights, with its labels, as the line reaches it.
   */
  drawTo(p: number): void;
  /** The pointer at viewport (x, y): shows the labels of the lit star within HOVER_R of it, if any, and hides the rest. */
  hover(x: number, y: number): void;
  /** A finger at viewport (x, y): shows the labels of the lit star within TAP_R of it for TAP_MS, if any. */
  tap(x: number, y: number): void;
  /** The pointer left the page: no star's labels are shown. */
  leave(): void;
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

/** A star or label of the constellation and the share of the line's length at which it lights. */
interface Reveal {
  el: Element;
  t: number;
}

/** The share of the draw over which one star fades in once the line reaches it. */
const WINDOW = 0.08;

/** The gap kept between two date labels under the axis. */
const DATE_GAP = 8;

/** How near, in viewport pixels, the pointer must be to a star to show its labels; a finger gets a wider target. */
const HOVER_R = 36;
const TAP_R = 44;
/** How long a tap shows a star's labels. */
const TAP_MS = 2000;

/** A star whose labels show on demand: its group, its centre in the chart's box and when the draw-in lights it. */
interface Hover {
  g: Element;
  x: number;
  y: number;
  t: number;
}

/** Whether two centred boxes overlap, with `gap` kept between them. */
function overlaps(a: Box, b: Box, gap: number): boolean {
  return Math.abs(a.x - b.x) < (a.w + b.w) / 2 + gap && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + gap;
}

/** The night sky: the constellation (NJT Tracker's real monthly active users, one star a day) and the field of stars around it. */
export function createNight(els: NightElements): Night {
  const daily = njt.points;
  // in sky pixels: what the background stars keep clear of
  let geom: { nodes: Node[]; boxes: Box[] } = { nodes: [], boxes: [] };
  // the draw-in: the line's length, the elements that light along it, and how far it is drawn (nothing, until told otherwise)
  let link: Element | null = null;
  let linkLen = 0;
  let reveal: Reveal[] = [];
  let progress = 0;
  // the labels shown on demand: the stars that have them, the one showing, and the timer of a tap
  let hovers: Hover[] = [];
  let shown: Element | null = null;
  let tapTimer = 0;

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
    // the highest star keeps the same distance from the text as before. On a phone the subtitle runs most of the width
    // and the last star's label, up and left of it, would land in the subtitle, so there the whole block counts.
    const block = caps();
    const title = block.querySelector('.cap-title');
    const titleH = title ? title.getBoundingClientRect().height : 0;
    const topPad = 26 + (m ? block.getBoundingClientRect().height : titleH);
    const span = axisY - 30 - topPad;
    const lo = first.value;
    const hi = daily.reduce((acc, p) => Math.max(acc, p.value), lo);
    const rise = hi - lo || 1;
    const n = daily.length;
    // the stars are sized like stars, in a band above the field's (0.6 to 1.5px), seeded so the sky is the same on every
    // load and loosely ordered by value so the big days still read larger; their brightness varies a little too
    const rnd = seededRandom(9021);
    // on a phone 108 stars sit 2.8px apart, so they stay small there (still above the field's 0.6 to 1.5)
    const rLo = m ? 1.5 : 2.2;
    const rHi = m ? 2.3 : 3.6;
    const nodes = daily.map((p, i) => ({
      x: (i / (n - 1)) * w,
      y: axisY - 30 - ((p.value - lo) / rise) * span,
      r: rLo + (rHi - rLo) * clamp(0.6 * (p.value / hi) + 0.4 * rnd(), 0, 1),
      o: 0.75 + 0.25 * rnd(),
      v: p.value,
      label: p.label,
    }));
    // where along the line each star sits, as a share of its length: the line is drawn in from the first day to the last
    const cum: number[] = [0];
    for (let i = 1; i < n; i++) {
      const a = nodes[i - 1];
      const b = nodes[i];
      cum.push((cum[i - 1] ?? 0) + (a && b ? Math.hypot(b.x - a.x, b.y - a.y) : 0));
    }
    const len = cum[n - 1] || 1;
    const at = (i: number): string => Math.min((cum[i] ?? 0) / len, 1 - WINDOW).toFixed(4);
    // the named stars, value above and date below: the first of every month and the last day; the subtitle carries the span
    const labelOn = [
      ...new Set(daily.flatMap((p, i) => (p.date.endsWith('-01') || i === n - 1 ? [i] : []))),
    ];
    // one faint baseline and no ticks: a star's size and brightness carry its value
    let s = `<line class="axis" x1="0" y1="${f1(axisY)}" x2="${f1(w)}" y2="${f1(axisY)}"/>`;
    // the line carries a dash as long as itself, offset to hide it; drawTo() slides the offset back to reveal it (2px of slack so
    // a rounding never leaves the last segment short)
    const dash = f1(len + 2);
    s += `<polyline class="link" points="${nodes.map((p) => `${f1(p.x)},${f1(p.y)}`).join(' ')}" stroke-dasharray="${dash}" stroke-dashoffset="${dash}"/><g class="pts">`;
    nodes.forEach((p, i) => {
      // each star in its own group: the draw-in sets the group's opacity, the dimming the circle's own, so neither undoes the other
      s += `<g class="pt" data-t="${at(i)}"><circle class="st" cx="${f1(p.x)}" cy="${f1(p.y)}" r="${p.r.toFixed(2)}" opacity="${p.o.toFixed(2)}"/></g>`;
    });
    s += `</g><g class="labels">`;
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
      if (cx + lw / 2 > w + 1) {
        // the last node: up and left, inside the hairline width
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
      s += `<text class="val" data-t="${at(i)}" x="${f1(cx)}" y="${f1(cy + fs * 0.36)}" text-anchor="middle">${txt}</text>`;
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
      s += `<text class="date" data-t="${at(d.i)}" x="${f1(d.p.x - d.shift)}" y="${f1(dateY)}" text-anchor="${d.anchor}">${d.p.label}</text>`;
      dateBoxes.push({ x: d.cx - d.shift, y: dateY - fsd * 0.36, w: d.lw, h: fsd });
    }
    boxes.push(...dateBoxes);
    s += `</g><g class="hovs">`;
    // the other stars' labels, shown while the pointer is near one (a tap shows them for a moment): a value on whichever
    // side of the line is clear of the standing labels, and a date under the axis at the star, slid aside to clear a
    // standing date; where the axis has no room (a phone), the date sits under the value instead. A star that has a
    // standing label of one kind gets only the other.
    const hoverBoxes: Box[] = [];
    nodes.forEach((p, i) => {
      const hasVal = labelOn.includes(i);
      const hasDate = labelOn.includes(i);
      if (hasVal && hasDate) return;
      let g = '';
      const mine: Box[] = [];
      let val: Box | null = null;
      if (!hasVal) {
        const txt = fmt(p.v);
        const lw = txt.length * ch;
        const place = (flip: number): Box => {
          const { cx, cy } = valAt(i, flip, lw);
          return { x: clamp(cx, lw / 2, w - lw / 2), y: cy, w: lw, h: fs };
        };
        const below = place(1);
        const clear = (b: Box): boolean => !boxes.some((o) => overlaps(b, o, 2));
        val = clear(below) ? below : place(-1);
        if (!clear(val)) val = below;
        mine.push(val);
        g += `<text class="val" x="${f1(val.x)}" y="${f1(val.y + fs * 0.36)}" text-anchor="middle">${txt}</text>`;
      }
      if (!hasDate) {
        const lw = p.label.length * chd;
        let d: Box = { x: clamp(p.x, lw / 2, w - lw / 2), y: dateY - fsd * 0.36, w: lw, h: fsd };
        const hit = dateBoxes.find((o) => overlaps(d, o, DATE_GAP));
        if (hit) {
          const side = p.x >= hit.x ? 1 : -1;
          d = { ...d, x: clamp(hit.x + side * ((hit.w + lw) / 2 + DATE_GAP), lw / 2, w - lw / 2) };
        }
        if (dateBoxes.some((o) => overlaps(d, o, DATE_GAP)) && val) {
          // no room on the axis: under the value (above it when the value sits above the line)
          const up = val.y < p.y ? -1 : 1;
          d = { x: val.x, y: val.y + up * ((fs + fsd) / 2 + 3), w: lw, h: fsd };
        }
        mine.push(d);
        g += `<text class="date" x="${f1(d.x)}" y="${f1(d.y + fsd * 0.36)}" text-anchor="middle">${p.label}</text>`;
      }
      hoverBoxes.push(...mine);
      s += `<g class="hov" data-i="${i}">${g}</g>`;
    });
    s += `</g>`;
    els.chart.setAttribute('viewBox', `0 0 ${f1(w)} ${f1(h)}`);
    els.chart.innerHTML = s;
    link = els.chart.querySelector('.link');
    linkLen = len + 2;
    reveal = [...els.chart.querySelectorAll('[data-t]')].map((el) => ({
      el,
      t: parseFloat(el.getAttribute('data-t') ?? '0') || 0,
    }));
    shown = null;
    hovers = [...els.chart.querySelectorAll('.hov')].flatMap((g) => {
      const i = parseInt(g.getAttribute('data-i') ?? '', 10);
      const p = nodes[i];
      return p ? [{ g, x: p.x, y: p.y, t: parseFloat(at(i)) }] : [];
    });
    apply();
    // the title and subtitle as one box, so no field star sits under either line
    const cap = block.getBoundingClientRect();
    geom = {
      nodes: nodes.map((p) => ({ x: p.x + side, y: p.y + top, r: p.r })),
      boxes: [
        ...[...boxes, ...hoverBoxes].map((b) => ({ x: b.x + side, y: b.y + top, w: b.w, h: b.h })),
        { x: (cap.left + cap.right) / 2, y: top + cap.height / 2, w: cap.width, h: cap.height },
      ],
    };
  }

  // the lit star with on-demand labels nearest to viewport (x, y), within `r` of it: the chart's box maps its viewBox
  // 1:1 in page pixels (xMinYMax meet), read when asked, never per frame
  function nearest(x: number, y: number, r: number): Element | null {
    if (hovers.length === 0) return null;
    const cb = els.chart.getBoundingClientRect();
    const vb = els.chart.viewBox.baseVal;
    if (y < cb.top - r || y > cb.bottom + r || x < cb.left - r || x > cb.right + r) return null;
    const sc =
      vb.width > 0 && vb.height > 0 ? Math.min(cb.width / vb.width, cb.height / vb.height) : 1;
    const oy = cb.top + (cb.height - (vb.height > 0 ? vb.height : cb.height) * sc);
    let best: Element | null = null;
    let bestD = r;
    for (const h of hovers) {
      if (progress < h.t + WINDOW) continue;
      const d = Math.hypot(h.x * sc + cb.left - x, h.y * sc + oy - y);
      if (d < bestD) {
        bestD = d;
        best = h.g;
      }
    }
    return best;
  }

  function show(g: Element | null): void {
    if (g === shown) return;
    shown?.classList.remove('show');
    shown = g;
    g?.classList.add('show');
  }

  function hover(x: number, y: number): void {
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
    if (tapTimer) return;
    show(null);
  }

  // the draw at `progress`: the line is revealed to that share of its length, and each star and label fades in over WINDOW
  // of the draw once the line reaches it
  function apply(): void {
    if (link) link.setAttribute('stroke-dashoffset', f1(linkLen * (1 - progress)));
    for (const { el, t } of reveal) {
      el.setAttribute('opacity', smooth(progress, t, t + WINDOW).toFixed(3));
    }
  }

  function drawTo(p: number): void {
    const v = clamp(p, 0, 1);
    if (v === progress) return;
    progress = v;
    apply();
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

  return { chart, field, drawTo, hover, tap, leave };
}
