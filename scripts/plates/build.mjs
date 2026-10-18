/**
 * Draws the field-guide plates in the margin beside the land's text on wide screens: the starling of
 * starlingsart.com (see ./starling.mjs) posed by its own rig, seen through an orthographic camera, back
 * faces culled, painted far to near. Each facet is flat-shaded by a key light from the side of the sky
 * its moment is lit from (the setting sun's upper left, the moon's upper right), with a faint fill from
 * below, between a shadow tone just above the land and a lit tone kept well under the body text, so a
 * plate never outweighs the copy beside it; the lit tone takes the hue of its moment's sky at the same
 * value. Each facet keeps a hairline edge a little lighter than itself, so the mesh reads as an
 * engraving.
 *
 * Writes src/assets/plates/<name>.svg (or into the directory given as the first argument), each sized
 * to its drawing, which is the size the page shows it at. Run it again after changing a plate:
 * node scripts/plates/build.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MESH, pose, strokeAt } from './starling.mjs';

const OUT =
  process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), '../../src/assets/plates');

/** drawn pixels per mesh unit: one scale for every single bird, as a field guide keeps one scale per page; a group is
 * drawn smaller, as a guide draws a flock (and the wingbeat's strip is shown smaller still, level with the dusk panel's
 * numerals) */
const PX = 44;
const PX_GROUP = 32;
/** the shadow side of a facet, a step above --color-land */
const DARK = '#0b1222';
/** the lit side before tinting, at about two thirds of --color-body's value */
const LIT = '#5b667c';
/** the share of the light a facet facing away still gets */
const AMBIENT = 0.14;
/** how far a facet's edge lightens toward the lit tone */
const EDGE = 0.18;
/** a faint fill from the lower right, so an underside seen from below keeps its facets */
const FILL = 0.28;

const rad = (d) => (d * Math.PI) / 180;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) =>
  '#' +
  c
    .map((v) =>
      Math.round(Math.min(255, Math.max(0, v)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** a posed bird turned in the world: banked (roll), pitched (nose up positive), headed (yaw), then moved */
function place(posed, { roll = 0, pitch = 0, yaw = 0, at = [0, 0, 0] } = {}) {
  const out = [];
  const [cr, sr] = [Math.cos(rad(roll)), Math.sin(rad(roll))];
  const [cp, sp] = [Math.cos(rad(-pitch)), Math.sin(rad(-pitch))];
  const [cy, sy] = [Math.cos(rad(yaw)), Math.sin(rad(yaw))];
  for (let i = 0; i < posed.length; i += 3) {
    let [x, y, z] = [posed[i], posed[i + 1], posed[i + 2]];
    [x, y] = [x * cr - y * sr, x * sr + y * cr];
    [y, z] = [y * cp - z * sp, y * sp + z * cp];
    [x, z] = [x * cy + z * sy, -x * sy + z * cy];
    out.push([x + at[0], y + at[1], z + at[2]]);
  }
  return out;
}

/** the key light in view space (right, up, toward the viewer): from the upper left, as the sun sets */
const SUN_SIDE = [-0.55, 0.75, 0.4];
/** from the upper right, where the moon rises */
const MOON_SIDE = [0.55, 0.75, 0.4];

/**
 * One plate: its birds seen from elevation `el` (degrees above the horizontal; the camera looks along -z) and drawn at
 * `px` pixels per mesh unit, keyed from `key`, shaded with the lit tone tinted `tint` of the way toward `light`.
 * Returns the SVG and its drawn size.
 */
function plate(birds, { el, light, tint, key = SUN_SIDE, px = PX, pad = 0.3 }) {
  const c = unit([0, Math.sin(rad(el)), Math.cos(rad(el))]);
  const f = [-c[0], -c[1], -c[2]];
  const r = unit(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const toWorld = ([a, b, d]) =>
    unit([
      a * r[0] + b * u[0] + d * c[0],
      a * r[1] + b * u[1] + d * c[1],
      a * r[2] + b * u[2] + d * c[2],
    ]);
  const L = toWorld(key);
  const F = toWorld([0.5, -0.6, 0.6]);
  const dark = rgb(DARK);
  // the hue moves toward the moment's light, the value stays: a warm light must not brighten its plate
  const base = rgb(LIT);
  const mixed = lerp(base, rgb(light), tint);
  const lit = mixed.map((v) => (v * lum(base)) / lum(mixed));
  const tris = [];
  for (const b of birds) {
    const pts = place(b.posed, b.at);
    for (let t = 0; t < MESH.indices.length; t += 3) {
      const A = pts[MESH.indices[t]];
      const B = pts[MESH.indices[t + 1]];
      const C = pts[MESH.indices[t + 2]];
      const n = unit(cross(sub(B, A), sub(C, A)));
      if (dot(n, c) <= 0) continue;
      const mid = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3, (A[2] + B[2] + C[2]) / 3];
      const light = Math.min(1, Math.max(0, dot(n, L)) + FILL * Math.max(0, dot(n, F)));
      const fill = lerp(dark, lit, AMBIENT + (1 - AMBIENT) * light);
      tris.push({
        depth: dot(mid, f),
        P: [A, B, C].map((p) => [dot(p, r) * px, -dot(p, u) * px]),
        fill: hex(fill),
        edge: hex(lerp(fill, lit, EDGE)),
      });
    }
  }
  tris.sort((a, b) => b.depth - a.depth);
  const xs = tris.flatMap((t) => t.P.map((p) => p[0]));
  const ys = tris.flatMap((t) => t.P.map((p) => p[1]));
  const x0 = Math.min(...xs) - pad * px;
  const y0 = Math.min(...ys) - pad * px;
  const w = Math.ceil(Math.max(...xs) + pad * px - x0);
  const h = Math.ceil(Math.max(...ys) + pad * px - y0);
  const n1 = (v) => String(Math.round(v * 10) / 10);
  const paths = tris
    .map(
      (t) =>
        `<path d="M${t.P.map(([x, y]) => `${n1(x - x0)} ${n1(y - y0)}`).join('L')}Z" fill="${t.fill}" stroke="${t.edge}"/>`,
    )
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><g stroke-width=".6" stroke-linejoin="round">${paths}</g></svg>\n`;
  return { svg, w, h };
}

/** the stroke at phase `theta` with effort `amp`, plus any morph */
const stroke = (theta, amp, morph = {}) => {
  const s = strokeAt(theta, amp);
  return pose({ ...morph, beat: s.beat, flapAmp: s.flapAmp, hinge: s.hinge, flex: s.flex });
};
const PI = Math.PI;

// the light of each moment the plates sit in, from the page's palette: the sunset's peach (--color-star),
// dusk's rose, the roost's violet, the last light's violet-blue (the mills' windows light the land, not the
// birds), the night's blue, the moon's peach
const GOLDEN = '#ffd8b8';
const DUSK = '#d9a3b8';
const ROOST = '#a99ac0';
const LIGHTS = '#a7a3d4';
const NIGHT = '#8fa6d6';
const MOON = '#e9d3bd';

const glide = pose();
const fast = pose({ fold: 0.6 });
const flare = stroke(PI / 2, 1, { flare: 1 });
const turn = pose({ fold: 0.2, asym: 1 });
const climb = stroke(PI / 2 + 0.35, 1);
// one wingbeat at full effort, as a chronophotograph: the bird flies left, three-quarters on, through the bottom
// reversal, mid-upstroke, the top reversal, the tip's whip early in the downstroke and mid-downstroke
const beats = [-PI / 2, 0, PI / 2, PI / 2 + 0.52, PI].map((th) => stroke(th, 1));

const PLATES = {
  glide: plate([{ posed: glide, at: { yaw: -115, roll: 10 } }], {
    el: 35,
    light: GOLDEN,
    tint: 0.25,
  }),
  wingbeat: plate(
    beats.map((posed, i) => ({
      posed,
      at: { yaw: -70, at: [-i * 4.2, 0.25 * Math.sin(i * 0.9), 0] },
    })),
    { el: 22, light: DUSK, tint: 0.3 },
  ),
  flare: plate([{ posed: flare, at: { yaw: -110, pitch: 40 } }], {
    el: 25,
    light: ROOST,
    tint: 0.35,
  }),
  // the leader ahead and below, the wingman off its right wingtip and half a length behind
  pair: plate(
    [
      { posed: fast, at: { yaw: -120, roll: 8 } },
      { posed: fast, at: { yaw: -120, roll: 8, at: [3.6, 0.3, -3.6] } },
    ],
    { el: 55, light: LIGHTS, tint: 0.35, px: PX_GROUP },
  ),
  // seen from behind as it climbs away, so it reads apart from the flare's side view
  climb: plate([{ posed: climb, at: { yaw: -150, pitch: 30 } }], {
    el: 30,
    light: NIGHT,
    tint: 0.35,
  }),
  // coming on, banked to its right: the right wing is the inner one
  turn: plate([{ posed: turn, at: { yaw: -25, roll: -30 } }], {
    el: 25,
    light: MOON,
    tint: 0.3,
    key: MOON_SIDE,
  }),
};

mkdirSync(OUT, { recursive: true });
for (const [name, p] of Object.entries(PLATES)) writeFileSync(join(OUT, `${name}.svg`), p.svg);

// the numbers the captions quote, measured on the posed meshes
const spanOf = (posed) => {
  let m = 0;
  for (let i = 0; i < posed.length; i += 3) m = Math.max(m, Math.abs(posed[i]));
  return m / 4;
};
console.log(
  Object.entries(PLATES)
    .map(([k, p]) => `${k} ${p.w}x${p.h}`)
    .join('\n'),
);
console.log(`fast glide span ${(spanOf(fast) * 100).toFixed(0)}%`);
