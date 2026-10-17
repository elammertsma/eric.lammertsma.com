import { njt } from '@/data/profile';
import { clamp, cssNum, seededRandom, smooth } from '@/scripts/dusk/util';

export interface NightElements {
  /** `.stars svg.chart`: the constellation */
  chart: SVGSVGElement;
  /** `svg.field`: the background stars across the whole sky */
  field: SVGSVGElement;
  /** `.stars .cap`: the chart's caption, which the field also keeps clear of */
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
   * draws from the first week to the last and each star lights, with its labels, as the line reaches it.
   */
  drawTo(p: number): void;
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

/** The night sky: the constellation (NJT Tracker's real weekly visitors) and the field of stars around it. */
export function createNight(els: NightElements): Night {
  const weekly = njt.weekly;
  // in sky pixels: what the background stars keep clear of
  let geom: { nodes: Node[]; boxes: Box[] } = { nodes: [], boxes: [] };
  // the draw-in: the line's length, the elements that light along it, and how far it is drawn (nothing, until told otherwise)
  let link: Element | null = null;
  let linkLen = 0;
  let reveal: Reveal[] = [];
  let progress = 0;

  // the chart is drawn 1:1 in page pixels for the night horizon: the baseline runs the full hairline width, the
  // labels sit 12px off their node along the local normal, on the empty side of the line
  function chart({ width: W, hz4, mobile: m }: NightLayout): void {
    const first = weekly[0];
    const last = weekly[weekly.length - 1];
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
    const topPad = 26;
    const span = axisY - 30 - topPad;
    const lo = first.visitors;
    const hi = last.visitors;
    const n = weekly.length;
    // the stars are sized like stars, in a band above the field's (0.6 to 1.5px), seeded so the sky is the same on every
    // load and loosely ordered by value so the big weeks still read larger; their brightness varies a little too
    const rnd = seededRandom(9021);
    const rLo = m ? 2.4 : 2.2;
    const rHi = m ? 3.4 : 3.6;
    const nodes = weekly.map((p, i) => ({
      x: (i / (n - 1)) * w,
      y: axisY - 30 - ((p.visitors - lo) / (hi - lo)) * span,
      r: rLo + (rHi - rLo) * clamp(0.6 * (p.visitors / hi) + 0.4 * rnd(), 0, 1),
      o: 0.75 + 0.25 * rnd(),
      v: p.visitors,
      date: p.date,
    }));
    // where along the line each star sits, as a share of its length: the line is drawn in from the first week to the last
    const cum: number[] = [0];
    for (let i = 1; i < n; i++) {
      const a = nodes[i - 1];
      const b = nodes[i];
      cum.push((cum[i - 1] ?? 0) + (a && b ? Math.hypot(b.x - a.x, b.y - a.y) : 0));
    }
    const len = cum[n - 1] || 1;
    const at = (i: number): string => Math.min((cum[i] ?? 0) / len, 1 - WINDOW).toFixed(4);
    // three stars are named, value above and date below: the first, the midpoint and the last; the caption carries the span
    const labelOn = [0, 7, n - 1];
    // one faint baseline and no ticks: a star's size and brightness carry its value
    let s = `<line class="axis" x1="0" y1="${f1(axisY)}" x2="${f1(w)}" y2="${f1(axisY)}"/>`;
    // the line carries a dash as long as itself, offset to hide it; drawTo() slides the offset back to reveal it (2px of slack so
    // a rounding never leaves the last segment short)
    const dash = f1(len + 2);
    s += `<polyline class="link" points="${nodes.map((p) => `${f1(p.x)},${f1(p.y)}`).join(' ')}" stroke-dasharray="${dash}" stroke-dashoffset="${dash}"/><g class="pts">`;
    nodes.forEach((p, i) => {
      // each star in its own group: the draw-in sets the group's opacity, the twinkle the circle's own, so neither undoes the other
      s += `<g class="pt" data-t="${at(i)}"><circle class="st" cx="${f1(p.x)}" cy="${f1(p.y)}" r="${p.r.toFixed(2)}" opacity="${p.o.toFixed(2)}"/></g>`;
    });
    s += `</g><g class="labels">`;
    const boxes: Box[] = [];
    let prev: { x: number; y: number; flip: number } | null = null;
    for (const i of labelOn) {
      const p = nodes[i];
      if (!p) continue;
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
      const txt = fmt(p.v);
      const lw = txt.length * ch;
      const lh = fs;
      // on a phone the label hugs its node so it fits inside the lens
      const ext = (Math.abs(nx) * lw + Math.abs(ny) * lh) / 2 + p.r + (m ? 4 : 12);
      let flip = 1;
      if (prev && Math.hypot(p.x - prev.x, p.y - prev.y) < 60) flip = -prev.flip; // crowded: alternate above and below
      let cx = p.x + nx * flip * ext;
      let cy = p.y + ny * flip * ext;
      if (cx + lw / 2 > w + 1) {
        // the last node: up and left, inside the hairline width
        flip = -flip;
        cx = p.x + nx * flip * ext;
        cy = p.y + ny * flip * ext;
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
    for (const i of labelOn) {
      const p = nodes[i];
      if (!p) continue;
      const anchor = i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle';
      const lw = p.date.length * chd;
      s += `<text class="date" data-t="${at(i)}" x="${f1(p.x)}" y="${f1(axisY + 22)}" text-anchor="${anchor}">${p.date}</text>`;
      boxes.push({
        x: p.x + (anchor === 'start' ? lw / 2 : anchor === 'end' ? -lw / 2 : 0),
        y: axisY + 22 - fsd * 0.36,
        w: lw,
        h: fsd,
      });
    }
    s += `</g>`;
    els.chart.setAttribute('viewBox', `0 0 ${f1(w)} ${f1(h)}`);
    els.chart.innerHTML = s;
    link = els.chart.querySelector('.link');
    linkLen = len + 2;
    reveal = [...els.chart.querySelectorAll('[data-t]')].map((el) => ({
      el,
      t: parseFloat(el.getAttribute('data-t') ?? '0') || 0,
    }));
    apply();
    const cap = els.cap.getBoundingClientRect();
    geom = {
      nodes: nodes.map((p) => ({ x: p.x + side, y: p.y + top, r: p.r })),
      boxes: [
        ...boxes.map((b) => ({ x: b.x + side, y: b.y + top, w: b.w, h: b.h })),
        { x: (cap.left + cap.right) / 2, y: top + cap.height / 2, w: cap.width, h: cap.height },
      ],
    };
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

  return { chart, field, drawTo };
}
