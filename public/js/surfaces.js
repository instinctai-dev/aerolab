// Control surfaces, cut out of the single-piece wing and tail meshes at load time.
//
// The GLB ships the wing and the tail as one part each, so there are no flaps, ailerons,
// elevators or rudder to move. This module cuts them out geometrically: every triangle that
// crosses a hinge or a span station is clipped against that plane (new vertices land exactly
// on the line), and the open cut is closed with a thin rib so a deflected surface is not hollow.
//
// Everything is computed in the model root's local space, in metres. Hinge positions come from
// the wing and tail planform measured off the mesh (tables below), not from guesses at the picture.
import * as THREE from 'three';

const EPS = 1e-5;

/* ---------- planform tables measured from the mesh (right side, |x| or y) ---------- */
const WING_LE = [[0, -22], [3, -22.9], [6, -24.7], [9, -26.4], [12, -28.8], [18, -31.2], [21, -33.6], [24, -36.1], [30, -38.5]];
const WING_TE = [[0, -32.5], [9, -32.6], [12, -34.1], [18, -35.7], [21, -37.2], [24, -38.8], [30, -40.4]];
const STAB_LE = [[0, -54.2], [3, -55.5], [4.5, -56.7], [7.5, -58], [9, -59.3], [9.5, -59.6]];
const STAB_TE = [[0, -59.8], [3, -60.2], [4.5, -60.6], [7.5, -60.9], [9, -61.3], [9.5, -61.4]];
const FIN_LE = [[7.5, -49.5], [9, -51.4], [10.5, -53.3], [13.5, -55.2], [15, -57.1], [16.5, -59], [17, -59.3]];
const FIN_TE = [[7.5, -59], [9, -59.7], [10.5, -60.3], [13.5, -61], [15, -61.6], [16.5, -62.3], [17, -62.4]];

function lerpTable(t, x) {
  if (x <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) {
    if (x <= t[i][0]) {
      const [x0, y0] = t[i - 1], [x1, y1] = t[i];
      return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return t[t.length - 1][1];
}
const hingeZ = (le, te, s, f) => { const a = lerpTable(le, s), b = lerpTable(te, s); return a + (b - a) * f; };

/* ---------- surface definitions ---------- */
// kind: 'flap' | 'aileron' | 'elevator' | 'rudder'. Spans and chord fractions are the usual
// layout for this class of aircraft, placed so they clear the engine pylons (|x| about 8 to 12).
export const SURFACE_DEFS = [
  { base: 'Inboard flap',  kind: 'flap',     src: 'wing', x: [3.6, 7.6],   f: 0.70 },
  { base: 'Outboard flap', kind: 'flap',     src: 'wing', x: [12.2, 19.8], f: 0.72 },
  { base: 'Aileron',       kind: 'aileron',  src: 'wing', x: [21.6, 28.6], f: 0.76 },
  { base: 'Elevator',      kind: 'elevator', src: 'stab', x: [1.1, 8.7],   f: 0.62 },
];
export const RUDDER_DEF = { base: 'Rudder', kind: 'rudder', src: 'fin', y: [8.7, 16.3], f: 0.66 };

/* ---------- triangle soup helpers ---------- */
function toTris(geo, matrix) {
  const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
  const nm = new THREE.Matrix3().getNormalMatrix(matrix);
  const vert = (i) => ({
    p: new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(matrix),
    n: nor ? new THREE.Vector3().fromBufferAttribute(nor, i).applyMatrix3(nm).normalize() : new THREE.Vector3(0, 1, 0),
    uv: uv ? new THREE.Vector2().fromBufferAttribute(uv, i) : new THREE.Vector2(),
  });
  const tris = [];
  const idx = geo.index;
  const count = idx ? idx.count : pos.count;
  for (let i = 0; i < count; i += 3) {
    const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2;
    tris.push([vert(a), vert(b), vert(c)]);
  }
  return tris;
}

function lerpVert(a, b, t) {
  return {
    p: a.p.clone().lerp(b.p, t),
    n: a.n.clone().lerp(b.n, t).normalize(),
    uv: a.uv.clone().lerp(b.uv, t),
  };
}

// plane: { n: Vector3 (unit), d }  inside = n.p - d >= 0
function splitTris(tris, plane, cutPts) {
  const inside = [], outside = [];
  const dist = (v) => plane.n.dot(v.p) - plane.d;
  for (const t of tris) {
    const d = [dist(t[0]), dist(t[1]), dist(t[2])];
    if (d[0] >= -EPS && d[1] >= -EPS && d[2] >= -EPS) { inside.push(t); continue; }
    if (d[0] <= EPS && d[1] <= EPS && d[2] <= EPS) { outside.push(t); continue; }
    const polyIn = [], polyOut = [];
    for (let i = 0; i < 3; i++) {
      const a = t[i], b = t[(i + 1) % 3], da = d[i], db = d[(i + 1) % 3];
      (da >= 0 ? polyIn : polyOut).push(a);
      if ((da > 0 && db < 0) || (da < 0 && db > 0)) {
        const x = lerpVert(a, b, da / (da - db));
        polyIn.push(x); polyOut.push(x);
        if (cutPts) cutPts.push(x.p.clone());
      }
    }
    for (const [poly, dst] of [[polyIn, inside], [polyOut, outside]]) {
      for (let i = 1; i + 1 < poly.length; i++) dst.push([poly[0], poly[i], poly[i + 1]]);
    }
  }
  return { inside, outside };
}

function trisToGeometry(tris, offset) {
  const p = new Float32Array(tris.length * 9), n = new Float32Array(tris.length * 9), u = new Float32Array(tris.length * 6);
  let k = 0, m = 0;
  for (const t of tris) {
    for (const v of t) {
      p[k] = v.p.x - offset.x; p[k + 1] = v.p.y - offset.y; p[k + 2] = v.p.z - offset.z;
      n[k] = v.n.x; n[k + 1] = v.n.y; n[k + 2] = v.n.z;
      u[m] = v.uv.x; u[m + 1] = v.uv.y;
      k += 3; m += 2;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2));
  return g;
}

// close an open cut: sort the cut points around their centroid in the plane and fan them
function capTris(points, outward) {
  if (points.length < 3) return [];
  const uniq = [];
  for (const q of points) if (!uniq.some((r) => r.distanceToSquared(q) < 1e-6)) uniq.push(q);
  if (uniq.length < 3) return [];
  const c = uniq.reduce((s, q) => s.add(q), new THREE.Vector3()).multiplyScalar(1 / uniq.length);
  const n = outward.clone().normalize();
  const ref = Math.abs(n.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const u = new THREE.Vector3().crossVectors(n, ref).normalize();
  const v = new THREE.Vector3().crossVectors(n, u).normalize();
  const ang = (q) => Math.atan2(q.clone().sub(c).dot(v), q.clone().sub(c).dot(u));
  uniq.sort((a, b) => ang(a) - ang(b));
  const mk = (p) => ({ p, n: n.clone(), uv: new THREE.Vector2(0.5, 0.5) });
  const out = [];
  const cv = mk(c);
  for (let i = 0; i < uniq.length; i++) {
    const a = mk(uniq[i]), b = mk(uniq[(i + 1) % uniq.length]);
    const nn = new THREE.Vector3().crossVectors(a.p.clone().sub(c), b.p.clone().sub(c));
    out.push(nn.dot(n) >= 0 ? [cv, a, b] : [cv, b, a]);
  }
  return out;
}

/* ---------- main entry ---------- */
// srcMeshes: { wing: [meshes], stab: [meshes], fin: [meshes] }
// returns the list of created nodes: { node, pivot, def, side, name, axis, pivotPoint }
export function buildControlSurfaces(modelRoot, nodes) {
  modelRoot.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(modelRoot.matrixWorld).invert();
  const sources = {};   // key -> [{mesh, tris, mat}]
  for (const [key, nodeName] of Object.entries({ wing: 'Wings', stab: 'Tail', fin: 'Tail' })) {
    const group = nodes[nodeName];
    if (!group) continue;
    const want = key === 'wing' ? /^Wings_[13]$/ : key === 'stab' ? /^Tail_2$/ : /^Tail_1$/;
    sources[key] = [];
    group.traverse((o) => {
      if (o.isMesh && want.test(o.name)) {
        const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
        sources[key].push({ mesh: o, tris: toTris(o.geometry, m), mat: o.material });
      }
    });
  }

  const created = [];
  const make = (def, side) => {
    const srcs = sources[def.src];
    if (!srcs || !srcs.length) return;
    const s = side === 'L' ? 1 : -1;      // +x is the pilot's left in this model (nose +z, up +y)
    const name = def.kind === 'rudder' ? def.base : `${def.base} ${side}`;

    // planes
    let planes;
    let aftHint = new THREE.Vector3(0, 0, -1);
    if (def.src === 'fin') {
      const [y1, y2] = def.y;
      const A = new THREE.Vector3(0, y1, hingeZ(FIN_LE, FIN_TE, y1, def.f));
      const B = new THREE.Vector3(0, y2, hingeZ(FIN_LE, FIN_TE, y2, def.f));
      const t = B.clone().sub(A);
      const n = new THREE.Vector3(0, t.z, -t.y).normalize();
      if (n.z > 0) n.negate();
      planes = [
        { n, d: n.dot(A) },
        { n: new THREE.Vector3(0, 1, 0), d: y1 },
        { n: new THREE.Vector3(0, -1, 0), d: -y2 },
      ];
    } else {
      const [x1, x2] = def.x;
      const le = def.src === 'wing' ? WING_LE : STAB_LE, te = def.src === 'wing' ? WING_TE : STAB_TE;
      const A = new THREE.Vector3(s * x1, 0, hingeZ(le, te, x1, def.f));
      const B = new THREE.Vector3(s * x2, 0, hingeZ(le, te, x2, def.f));
      const t = B.clone().sub(A);
      const n = new THREE.Vector3(t.z, 0, -t.x).normalize();
      if (n.z > 0) n.negate();
      planes = [
        { n, d: n.dot(A) },
        { n: new THREE.Vector3(s, 0, 0), d: x1 },
        { n: new THREE.Vector3(-s, 0, 0), d: -x2 },
      ];
    }

    const pieces = [];   // per source mesh: surface tris
    const hingePts = [], allCuts = [[], [], []];
    for (const src of srcs) {
      let cur = src.tris;
      const leftovers = [];
      for (let i = 0; i < 3; i++) {
        const cut = [];
        const r = splitTris(cur, planes[i], cut);
        if (i === 0) {
          // the hinge plane cuts the whole wing; only the stretch between the span stations belongs to this surface
          const lo = def.src === 'fin' ? def.y[0] : def.x[0], hi = def.src === 'fin' ? def.y[1] : def.x[1];
          const keep = cut.filter((q) => { const v = def.src === 'fin' ? q.y : side === 'L' ? q.x : -q.x; return v >= lo - 1e-3 && v <= hi + 1e-3; });
          allCuts[0].push(...keep); hingePts.push(...keep);
        } else allCuts[i].push(...cut);
        leftovers.push(r.outside);
        cur = r.inside;
      }
      src.tris = leftovers.flat();     // what stays on the wing or tail
      pieces.push({ src, tris: cur });
    }
    if (!pieces.some((p) => p.tris.length)) return;

    // hinge axis from the cut points on the hinge plane
    const c = hingePts.reduce((a, q) => a.add(q), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, hingePts.length));
    const planeN = planes[0].n;
    const along = new THREE.Vector3().crossVectors(planeN, new THREE.Vector3(0, 1, 0));
    if (def.src === 'fin') along.set(0, 1, 0);
    along.normalize();
    const proj = hingePts.map((q) => q.clone().sub(c).dot(along));
    const lo = Math.min(...proj), hi = Math.max(...proj), band = (hi - lo) * 0.15;
    const A = new THREE.Vector3(), B = new THREE.Vector3(); let na = 0, nb = 0;
    hingePts.forEach((q, i) => { if (proj[i] <= lo + band) { A.add(q); na++; } if (proj[i] >= hi - band) { B.add(q); nb++; } });
    A.multiplyScalar(1 / Math.max(1, na)); B.multiplyScalar(1 / Math.max(1, nb));
    const axis = B.sub(A).normalize();
    // positive angle = trailing edge down (flap, aileron, elevator) or to the pilot's right (rudder)
    if (def.src === 'fin') { if (axis.y < 0) axis.negate(); }
    else if (axis.x > 0) axis.negate();

    // ribs that close the cuts (surface side faces outward, away from the wing, hence -n for "inside")
    const ribs = [];
    for (let i = 0; i < 3; i++) ribs.push(capTris(allCuts[i], planes[i].n.clone().negate()));
    const wingRibs = [];
    for (let i = 0; i < 3; i++) wingRibs.push(capTris(allCuts[i], planes[i].n.clone()));

    // build the node: part node (explodes) -> pivot (rotates) -> meshes
    const node = new THREE.Group();
    node.name = name;
    const pivot = new THREE.Group();
    pivot.position.copy(c);
    node.add(pivot);
    for (const p of pieces) {
      if (!p.tris.length) continue;
      const mesh = new THREE.Mesh(trisToGeometry(p.tris, c), p.src.mat);
      pivot.add(mesh);
    }
    const ribMat = new THREE.MeshStandardMaterial({ color: 0x9aa5ae, roughness: 0.8, metalness: 0.2, side: THREE.DoubleSide });
    const ribTris = ribs.flat();
    if (ribTris.length) pivot.add(new THREE.Mesh(trisToGeometry(ribTris, c), ribMat));
    modelRoot.add(node);
    created.push({ node, pivot, def, side, name, axis, pivotPoint: c.clone(), wingRibs: wingRibs.flat(), ribMat, srcKey: def.src });
  };

  for (const d of SURFACE_DEFS) { make(d, 'L'); make(d, 'R'); }
  make(RUDDER_DEF, 'C');

  // rebuild the host meshes from what is left, plus the rib faces that now show
  for (const [key, list] of Object.entries(sources)) {
    for (const src of list) {
      if (key === 'fin' && !created.some((c) => c.srcKey === 'fin')) continue;
      src.mesh.geometry.dispose();
      const m = new THREE.Matrix4().copy(modelRoot.matrixWorld).invert();
      // meshes live under scaled groups: bake the remaining triangles back into the mesh's own space
      const local = new THREE.Matrix4().copy(src.mesh.matrixWorld).invert().multiply(modelRoot.matrixWorld);
      const g = trisToGeometry(src.tris, new THREE.Vector3());
      g.applyMatrix4(local);
      g.computeBoundingSphere(); g.computeBoundingBox();
      src.mesh.geometry = g;
      void m;
    }
  }
  // add the wing-side ribs once per host group
  const hostRibs = new Map();
  for (const c of created) {
    const host = c.srcKey === 'wing' ? nodes.Wings : nodes.Tail;
    if (!host) continue;
    const list = hostRibs.get(host) || [];
    list.push(...c.wingRibs);
    hostRibs.set(host, list);
  }
  for (const [host, tris] of hostRibs) {
    if (!tris.length) continue;
    const local = new THREE.Matrix4().copy(host.matrixWorld).invert().multiply(modelRoot.matrixWorld);
    const g = trisToGeometry(tris, new THREE.Vector3());
    g.applyMatrix4(local);
    const ribMat = new THREE.MeshStandardMaterial({ color: 0x9aa5ae, roughness: 0.8, metalness: 0.2, side: THREE.DoubleSide });
    host.add(new THREE.Mesh(g, ribMat));
  }
  return created;
}

/* ---------- deflection API ---------- */
export function setDeflection(created, name, deg) {
  const c = created.find((x) => x.name === name);
  if (!c) return;
  c.pivot.quaternion.setFromAxisAngle(c.axis, THREE.MathUtils.degToRad(deg));
  c.angle = deg;
}
