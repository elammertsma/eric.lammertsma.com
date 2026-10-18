import { cssNum, seededRandom } from '@/scripts/dusk/util';

/**
 * The reeds: one irregular silhouette for the full viewport width, drawn once per layout and never a
 * repeating tile. Seeded, so the line is the same on every load.
 */
export function drawReeds(svg: SVGSVGElement, width: number): void {
  const boxH = cssNum('--reeds-h', 26);
  const maxH = cssNum('--reed-h', 22);
  const minH = cssNum('--reed-min', 4);
  const rnd = seededRandom(4242);
  let d = '';
  let x = 1;
  const tall: { x: number; y: number }[] = [];
  while (x < width + 2) {
    const h = minH + rnd() ** 1.5 * (maxH - minH);
    const w = 0.8 + rnd() * 1.2;
    const lean = rnd() < 0.1 ? (rnd() - 0.5) * 7 : (rnd() - 0.5) * 1.4; // a few stems lean
    d += `M${x.toFixed(1)} ${boxH}l${lean.toFixed(1)} ${(-h).toFixed(1)}h${w.toFixed(1)}l${(-lean).toFixed(1)} ${h.toFixed(1)}z`;
    if (h > maxH * 0.82) tall.push({ x: x + lean + w / 2, y: boxH - h });
    x += 2 + rnd() * (rnd() < 0.15 ? 18 : 5); // random gaps, a few of them wide
  }
  // two or three seed heads on tall stems, spread along the line
  const nh = 2 + (rnd() < 0.5 ? 1 : 0);
  for (let i = 0; i < nh; i++) {
    const head = tall[Math.min(tall.length - 1, Math.floor(((i + 0.5) / nh) * tall.length))];
    if (!head) break;
    d += `M${head.x.toFixed(1)} ${(head.y + 1).toFixed(1)}q-1.6 -2.6 -.2 -6.4q2.2 2.4 .9 6.4z`;
  }
  svg.setAttribute('viewBox', `0 0 ${width} ${boxH}`);
  svg.innerHTML = `<path d="${d}"/>`;
}
