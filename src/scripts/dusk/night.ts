import { njt } from '@/data/profile';
import { cssNum, seededRandom } from '@/scripts/dusk/util';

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

/** The night sky: the constellation (NJT Tracker's real weekly visitors) and the field of stars around it. */
export function createNight(els: NightElements): Night {
  const weekly = njt.weekly;
  // in sky pixels: what the background stars keep clear of
  let geom: { nodes: Node[]; boxes: Box[] } = { nodes: [], boxes: [] };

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
    const nodes = weekly.map((p, i) => ({
      x: (i / (n - 1)) * w,
      y: axisY - 30 - ((p.visitors - lo) / (hi - lo)) * span,
      r: (m ? 3 : 2.6) + (p.visitors / hi) * (m ? 2 : 3),
      v: p.visitors,
      date: p.date,
    }));
    // three stars are named, value above and date below: the first, the midpoint and the last; the caption carries the span
    const labelOn = [0, 7, n - 1];
    // one faint baseline and no ticks: a star's size and brightness carry its value
    let s = `<line class="axis" x1="0" y1="${f1(axisY)}" x2="${f1(w)}" y2="${f1(axisY)}"/>`;
    s += `<polyline class="link" points="${nodes.map((p) => `${f1(p.x)},${f1(p.y)}`).join(' ')}"/><g class="pts">`;
    for (const p of nodes) {
      s += `<circle class="st" cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(p.r)}" opacity="${(0.55 + (0.45 * p.v) / hi).toFixed(2)}"/>`;
    }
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
      s += `<text class="val" x="${f1(cx)}" y="${f1(cy + fs * 0.36)}" text-anchor="middle">${txt}</text>`;
    }
    for (const i of labelOn) {
      const p = nodes[i];
      if (!p) continue;
      const anchor = i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle';
      const lw = p.date.length * chd;
      s += `<text class="date" x="${f1(p.x)}" y="${f1(axisY + 22)}" text-anchor="${anchor}">${p.date}</text>`;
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
    const cap = els.cap.getBoundingClientRect();
    geom = {
      nodes: nodes.map((p) => ({ x: p.x + side, y: p.y + top, r: p.r })),
      boxes: [
        ...boxes.map((b) => ({ x: b.x + side, y: b.y + top, w: b.w, h: b.h })),
        { x: (cap.left + cap.right) / 2, y: top + cap.height / 2, w: cap.width, h: cap.height },
      ],
    };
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

  return { chart, field };
}
