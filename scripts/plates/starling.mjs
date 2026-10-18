/**
 * The starling of starlingsart.com, the owner's murmuration simulation: its shipped mesh (level L5,
 * 76 triangles, eight-sided body rings) and the two-hinge wing rig its vertex shader poses it with.
 * buildBirdMeshData below is copied from the simulation's page, changed only by this repository's
 * formatter (the page is the source of truth; its comments are the simulation's own); pose() is the
 * vertex shader's morph and flap, ported line by line from GLSL, with the rig constants as the
 * simulation ships them. Used only by scripts/plates/build.mjs to draw the field-guide plates;
 * nothing here runs in the browser.
 */

function buildBirdMeshData(morphHandLo, morphHandHi, ringSegments, lodOpts) {
  // lodOpts drops detail for the reduced meshes (see BIRD_LOD_MESHES):
  //   wingKeep         indices into the wing outline to keep; always include the root,
  //                    the tip and the trailing root so the span and the flank join
  //                    are unchanged
  //   singleSkinWings  top skin only - the wing loses its thickness and becomes a
  //                    plane, which DoubleSide still shades from either face
  //   noRim            skip the leading-edge rim quad (implied by singleSkinWings,
  //                    which leaves no bottom skin for it to close against)
  //   rings            how many of the three body cross-sections to build: 3 (whole
  //                    torso), 2 (head and breast, no belly), or 0 (no body at all -
  //                    the wing roots reach x = 0.1 either side, so the two wings
  //                    still meet at the centreline and read as one shape)
  //   singleTail       top tail skin only
  //   noTail           no tail
  const LOD = lodOpts || {};
  const wantRings = LOD.rings === undefined ? 3 : LOD.rings;
  const bothSkins = !LOD.singleSkinWings;
  const wantRim = !LOD.noRim && bothSkins;
  const bodyRings = [
    // [z, halfWidth, halfHeight, centreY]
    [1.3, 0.21, 0.245, 0.05], // head, ~2.0 cm across
    [0.55, 0.328, 0.443, 0.0], // breast - deepest section, 3.1 wide x 4.2 deep
    [-0.45, 0.255, 0.345, 0.0], // belly
  ];
  const billTip = [2.0, 0.0]; // [z, y]
  const vent = [-1.15, 0.05];
  // Wing outline, right side, leading edge first: [x, y, z, halfThickness]. Thick
  // along the leading edge where the arm bones run, a feather's thickness at the
  // trailing edge. The inner edge slants to x = 0.10 so the root tucks into the
  // flank instead of leaving a slit of sky (body half-width there is 0.091).
  const wing = [
    [0.3, 0.2, 0.88, 0.115], // rootLE - the shoulder
    [4.0, 0.18, 0.3, 0.01], // tipLE  - span is pinned at x = 4.0
    [3.99, 0.175, -0.02, 0.008], // tipMid - convex corner: squared tip, not a point
    [3.75, 0.17, -0.2, 0.008], // tipTE
    [2.7, 0.17, -0.68, 0.01], // midTE  - bows the primaries' trailing edge
    [1.6, 0.17, -0.93, 0.015], // kinkTE - secondaries bulge, 40% of the semi-span
    [0.1, 0.17, -0.9, 0.02], // rootTE - meets the flank by the tail base
  ];
  // Subsampled outline for the reduced meshes. The full literal above keeps the name
  // tools/lib/sim-source.js reads it by, so leave it as 'const wing = ['.
  const wingPts = LOD.wingKeep ? LOD.wingKeep.map((i) => wing[i]) : wing;
  // Tail: short and square. REST dimensions - the morph scales the width at runtime.
  const tailRoot = [0.13, 0.05, -0.78, 0.035]; // [halfWidth, y, z, halfThickness]
  const tailEdge = [0.6, 0.02, -2.4, 0.012];

  // --- vertex table -------------------------------------------------------------
  const verts = []; // { p, n (accumulator), rig }
  const lookup = new Map();
  const vid = (group, p, rig) => {
    const key = group + '|' + p[0].toFixed(6) + ',' + p[1].toFixed(6) + ',' + p[2].toFixed(6);
    let i = lookup.get(key);
    if (i === undefined) {
      i = verts.length;
      verts.push({ p: [p[0], p[1], p[2]], n: [0, 0, 0], rig });
      lookup.set(key, i);
    }
    return i;
  };
  const indices = [];
  // Faces are wound counter-clockwise seen from outside, as before. Contributions to
  // a shared vertex are ANGLE-weighted (Thurmer & Wuthrich), not area-weighted: a fan
  // or a quad strip triangulated along one diagonal gives some vertices two slivers
  // where their mirror twin gets one big face, and area weighting turns that into a
  // visibly asymmetric shading tilt. The corner angle is what actually measures how
  // much of the vertex's surroundings a face accounts for.
  const sub = (A, B) => [A[0] - B[0], A[1] - B[1], A[2] - B[2]];
  const cross = (u, v) => [
    u[1] * v[2] - u[2] * v[1],
    u[2] * v[0] - u[0] * v[2],
    u[0] * v[1] - u[1] * v[0],
  ];
  const angleAt = (P, Q, R) => {
    // angle at P between PQ and PR
    const u = sub(Q, P),
      v = sub(R, P);
    const lu = Math.hypot(...u) || 1,
      lv = Math.hypot(...v) || 1;
    const d = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (lu * lv);
    return Math.acos(Math.min(1, Math.max(-1, d)));
  };
  const addN = (i, n, w) => {
    const l = Math.hypot(...n) || 1;
    verts[i].n[0] += (n[0] / l) * w;
    verts[i].n[1] += (n[1] / l) * w;
    verts[i].n[2] += (n[2] / l) * w;
  };
  const tri = (ia, ib, ic) => {
    indices.push(ia, ib, ic);
    const A = verts[ia].p,
      B = verts[ib].p,
      C = verts[ic].p;
    const n = cross(sub(B, A), sub(C, A));
    addN(ia, n, angleAt(A, B, C));
    addN(ib, n, angleAt(B, C, A));
    addN(ic, n, angleAt(C, A, B));
  };
  // A lofted quad A->B->C->D (CCW outside) still rasterizes as two triangles, but for
  // NORMALS it counts as one face - the bilinear patch normal cross(C-A, D-B) - so the
  // choice of split diagonal cannot bias a shared vertex toward one side.
  // wMul optionally scales each corner's contribution on top of the angle weight -
  // the LE rim uses it to fade its rounding with the wing's thickness.
  const quad = (ia, ib, ic, id, wMul) => {
    indices.push(ia, ic, id, ia, ib, ic);
    const A = verts[ia].p,
      B = verts[ib].p,
      C = verts[ic].p,
      D = verts[id].p;
    const n = cross(sub(C, A), sub(D, B));
    const w = wMul || [1, 1, 1, 1];
    addN(ia, n, angleAt(A, B, D) * w[0]);
    addN(ib, n, angleAt(B, C, A) * w[1]);
    addN(ic, n, angleAt(C, D, B) * w[2]);
    addN(id, n, angleAt(D, A, C) * w[3]);
  };
  // Rig tags, as before: x = hand weight (wrist hinge), y = is wing, z = is tail.
  const handWeight = (x) => {
    const t = Math.min(1, Math.max(0, (Math.abs(x) - morphHandLo) / (morphHandHi - morphHandLo)));
    return t * t * (3 - 2 * t);
  };
  const RIG_BODY = [0, 0, 0],
    RIG_TAIL = [0, 0, 1];

  // --- body ---------------------------------------------------------------------
  // Ring vertex 0 is the top of the section, walking toward +x; with ringSegments = 4
  // this reproduces the original diamond exactly (top, right, bottom, left).
  const ringPts = ([z, hw, hh, cy]) => {
    const pts = [];
    for (let k = 0; k < ringSegments; k++) {
      const th = (2 * Math.PI * k) / ringSegments;
      // Snap the trig to exact zeros: sin(PI) is 1.2e-16 in floats, and that
      // residue would put mirror-plane vertices a hair off x = 0, breaking the
      // exact left/right symmetry everything downstream (and the tests) rely on.
      const sn = Math.abs(Math.sin(th)) < 1e-9 ? 0 : Math.sin(th);
      const cs = Math.abs(Math.cos(th)) < 1e-9 ? 0 : Math.cos(th);
      pts.push([hw * sn, cy + hh * cs, z]);
    }
    return pts;
  };
  const usedRings = bodyRings.slice(0, wantRings);
  const rings = usedRings.map((r) => ringPts(r).map((p) => vid('body', p, RIG_BODY)));
  const noseP = [0, billTip[1], billTip[0]];
  const ventId = rings.length ? vid('body', [0, vent[1], vent[0]], RIG_BODY) : -1;

  for (let i = 0; rings.length && i < ringSegments; i++) {
    // bill + head cone, sharp apex
    const j = (i + 1) % ringSegments;
    tri(vid('bill' + i, noseP, RIG_BODY), rings[0][j], rings[0][i]);
  }
  for (let r = 0; r + 1 < rings.length; r++) {
    // loft the torso
    const a = rings[r],
      b = rings[r + 1];
    for (let i = 0; i < ringSegments; i++) {
      const j = (i + 1) % ringSegments;
      quad(a[i], a[j], b[j], b[i]);
    }
  }
  for (let i = 0; rings.length && i < ringSegments; i++)
    // rear cone, rounded apex
    tri(rings[rings.length - 1][i], rings[rings.length - 1][(i + 1) % ringSegments], ventId);

  // --- wings --------------------------------------------------------------------
  const wingSkins = [];
  for (const side of [1, -1]) {
    const rigW = wingPts.map((v) => [handWeight(v[0]), 1, 0]);
    const top = wingPts.map((v, i) => vid('wt' + side, [side * v[0], v[1] + v[3], v[2]], rigW[i]));
    const bot = bothSkins
      ? wingPts.map((v, i) => vid('wb' + side, [side * v[0], v[1] - v[3], v[2]], rigW[i]))
      : [];
    for (let k = 1; k < wingPts.length - 1; k++) {
      if (side > 0) {
        tri(top[0], top[k], top[k + 1]);
        if (bothSkins) tri(bot[0], bot[k + 1], bot[k]);
      } else {
        tri(top[0], top[k + 1], top[k]);
        if (bothSkins) tri(bot[0], bot[k], bot[k + 1]);
      }
    }
    // LEADING-EDGE RIM: one quad closing the gap between the two skins from
    // rootLE to tipLE - the only stretch of the outline thick enough to show the
    // open edge (0.23 units at the shoulder; every other rim gap is 1-2px even in
    // close-up, and leaving the trailing edge open IS its knife edge). Its corners
    // REUSE the skin vertices, so it adds four triangles and no vertices - and its
    // face normal (forward, +z-ish) flows into both skins' LE vertices through the
    // shared accumulation, which is what rounds the nose: the top LE normal tilts
    // forward-up, the bottom forward-down, and the rim in between shades as a
    // smooth wrap from one skin to the other. The corner weights fade that
    // contribution with the outline's own halfThickness (full at the thick root,
    // ~9% at the thin tip), because a sliver quad's corner ANGLE stays ~90 degrees
    // no matter how thin it gets - unweighted, it would blunt the tip the user of
    // this mesh wants sharp.
    const leFade = [1, wingPts[1][3] / wingPts[0][3], wingPts[1][3] / wingPts[0][3], 1];
    if (wantRim) {
      if (side > 0) quad(bot[0], bot[1], top[1], top[0], leFade);
      else quad(top[0], top[1], bot[1], bot[0], leFade);
    }
    wingSkins.push({ top, bot });
  }

  // --- tail ---------------------------------------------------------------------
  const tp = ([hx, y, z, t], sx, up) => [sx * hx, up ? y + t : y - t, z];
  if (!LOD.noTail) {
    const tt = [
      tp(tailRoot, -1, 1),
      tp(tailRoot, 1, 1),
      tp(tailEdge, 1, 1),
      tp(tailEdge, -1, 1),
    ].map((p) => vid('tt', p, RIG_TAIL));
    tri(tt[0], tt[1], tt[2]);
    tri(tt[0], tt[2], tt[3]);
    if (!LOD.singleTail) {
      const tb = [
        tp(tailRoot, -1, 0),
        tp(tailRoot, 1, 0),
        tp(tailEdge, 1, 0),
        tp(tailEdge, -1, 0),
      ].map((p) => vid('tb', p, RIG_TAIL));
      tri(tb[0], tb[2], tb[1]);
      tri(tb[0], tb[3], tb[2]);
    }
  }

  // --- normalize -----------------------------------------------------------------
  // (The leading-edge rounding needs no post-pass any more: the rim quad above is
  // real geometry, and its weighted contribution to the shared LE vertices does it.)
  for (const v of verts) {
    const l = Math.hypot(v.n[0], v.n[1], v.n[2]) || 1;
    v.n[0] /= l;
    v.n[1] /= l;
    v.n[2] /= l;
  }

  // --- pack ---------------------------------------------------------------------
  const positions = new Float32Array(verts.length * 3);
  const normals = new Float32Array(verts.length * 3);
  const rigs = new Float32Array(verts.length * 3);
  verts.forEach((v, i) => {
    positions.set(v.p, i * 3);
    normals.set(v.n, i * 3);
    rigs.set(v.rig, i * 3);
  });
  return { positions, normals, rigs, indices: new Uint16Array(indices) };
}

/** The wrist and shoulder rig, the four morph poses and the stroke, as the simulation ships them. */
export const RIG = {
  handLo: 0.95,
  handHi: 1.75,
  wristX: 1.35,
  wristZ: 0.72,
  spanMax: 4.0,
  foldHand: 45,
  foldArm: 12,
  foldSpan: 1.08,
  foldTail: 0.15,
  flexHand: 50,
  flexArm: 18,
  flexSpan: 0.61,
  flareHand: 22,
  flareArm: 8,
  flareProt: 0.45,
  flareTail: 1.9,
  handMax: 42,
  turnHand: 8,
  turnProt: 0.22,
  armUpDeg: 19,
  armDownDeg: 55,
  hingeDown: 0.7,
  hingeUp: 0.28,
  hingeWindow: 1.05,
  flexLag: 0.3,
  flexSharp: 0.6,
};

export const MESH = buildBirdMeshData(RIG.handLo, RIG.handHi, 8, {});

const rad = (d) => (d * Math.PI) / 180;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * The pose pass's stroke at phase `theta` (sin(theta) is the beat: -pi/2 the bottom reversal, 0 mid-upstroke,
 * pi/2 the top reversal, pi mid-downstroke) and effort `flapAmp`: the beat, the wrist flap-hinge angle and
 * the upstroke's chordwise flex, exactly as birdPoseFS derives them.
 */
export function strokeAt(theta, flapAmp) {
  let hinge = -RIG.hingeDown * Math.max(Math.cos(theta), 0);
  const ds = (((theta - Math.PI / 2) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  hinge += RIG.hingeUp * Math.sin(Math.min(1, Math.max(0, ds / RIG.hingeWindow)) * Math.PI);
  return {
    beat: Math.sin(theta) * flapAmp,
    flapAmp,
    hinge: hinge * flapAmp,
    flex: Math.pow(Math.max(Math.cos(theta - RIG.flexLag), 0), RIG.flexSharp) * flapAmp,
  };
}

/**
 * The mesh's vertex positions in a pose: the morph weights (fold for a dive, flex for the upstroke, flare to
 * brake, asym for a turn) and the stroke (beat, flapAmp, hinge), as birdVS applies them. x is the span, y up,
 * z forward (the bill at z = 2, the tail at z = -2.4).
 */
export function pose({
  fold = 0,
  flex = 0,
  flare = 0,
  asym = 0,
  beat = 0,
  flapAmp = 0,
  hinge = 0,
} = {}) {
  const P = MESH.positions;
  const out = new Float64Array(P.length);
  const tailScale = mix(mix(1, RIG.foldTail, fold), RIG.flareTail, flare);
  const armHalf = rad((RIG.armUpDeg + RIG.armDownDeg) / 2);
  const armCenter = rad((RIG.armUpDeg - RIG.armDownDeg) / 2);
  for (let i = 0; i < P.length / 3; i++) {
    const x0 = P[i * 3];
    let x = x0;
    let y = P[i * 3 + 1];
    let z = P[i * 3 + 2];
    const hand = MESH.rigs[i * 3];
    const isWing = MESH.rigs[i * 3 + 1] > 0.5;
    const isTail = MESH.rigs[i * 3 + 2] > 0.5;
    if (isWing) {
      const sx = Math.sign(x) || 1;
      const handAng = rad(
        Math.min(
          RIG.handMax,
          Math.max(
            -RIG.handMax,
            RIG.foldHand * fold +
              RIG.flexHand * flex -
              RIG.flareHand * flare +
              RIG.turnHand * asym * sx,
          ),
        ),
      );
      const armAng = rad(RIG.foldArm * fold + RIG.flexArm * flex - RIG.flareArm * flare);
      const spanS = mix(1, RIG.foldSpan, fold) * mix(1, RIG.flexSpan, flex);
      const protr = RIG.flareProt * flare - RIG.turnProt * asym * sx;
      let qx = Math.abs(x);
      let qz = z;
      const armW = smooth(0.3, 1.0, qx);
      const ha = handAng * hand;
      let dx = qx - RIG.wristX;
      let dz = qz - RIG.wristZ;
      qx = RIG.wristX + dx * Math.cos(ha) + dz * Math.sin(ha);
      qz = RIG.wristZ - dx * Math.sin(ha) + dz * Math.cos(ha);
      dx = qx - 0.3;
      dz = qz;
      const aw = armAng * armW;
      qx = 0.3 + dx * Math.cos(aw) + dz * Math.sin(aw);
      qz = -dx * Math.sin(aw) + dz * Math.cos(aw);
      qx = Math.min(0.3 + (qx - 0.3) * mix(1, spanS, armW), RIG.spanMax);
      qz += protr * mix(0.3, 1, armW);
      x = sx * qx;
      z = qz;
    } else if (isTail) {
      x *= tailScale;
    }
    const wingMask = smooth(0.35, 0.6, Math.abs(x0));
    const xw = Math.abs(x);
    let flap;
    if (isWing) {
      const armAng = beat * armHalf + flapAmp * armCenter;
      const inner = Math.min(xw, RIG.wristX);
      const lever = Math.max(xw - RIG.wristX, 0);
      const handAngV = armAng + hinge;
      flap = (Math.sin(armAng) * inner + Math.sin(handAngV) * lever) * wingMask;
      const reach = inner * Math.cos(armAng) + lever * Math.cos(handAngV);
      x = Math.sign(x) * mix(xw, reach, wingMask);
    } else {
      flap = beat * wingMask * xw * 0.5;
    }
    y += flap + beat * 0.05;
    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = z;
  }
  return out;
}
