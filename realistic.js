'use strict';
// A small pure-JS ray marcher that draws the Thanksgiving dishes as soft-lit 3D food on a wooden table:
// smooth shapes, textured surfaces, soft shadows, ambient occlusion and a warm key light. No dependencies.
const { encodePng } = require('./isorender');

const lin = (hex) => { const n = parseInt(hex.slice(1, 7), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map((c) => Math.pow(c, 2.2)); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const hsh = (x, y, z) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function vn(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const a = hsh(xi, yi, zi), b = hsh(xi + 1, yi, zi), c = hsh(xi, yi + 1, zi), d = hsh(xi + 1, yi + 1, zi), e = hsh(xi, yi, zi + 1), f = hsh(xi + 1, yi, zi + 1), g = hsh(xi, yi + 1, zi + 1), h = hsh(xi + 1, yi + 1, zi + 1);
  return (a + (b - a) * u) * (1 - v) * (1 - w) + (c + (d - c) * u) * v * (1 - w) + (e + (f - e) * u) * (1 - v) * w + (g + (h - g) * u) * v * w;
}
const fbm = (x, y, z) => vn(x, y, z) * 0.6 + vn(x * 2.1, y * 2.1, z * 2.1) * 0.3 + vn(x * 4.3, y * 4.3, z * 4.3) * 0.1;

// ---- distance functions ----
const ell = (x, y, z, rx, ry, rz) => { const k0 = Math.hypot(x / rx, y / ry, z / rz), k1 = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz)); return k0 * (k0 - 1) / (k1 || 1e-6); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const rbox = (x, y, z, bx, by, bz, r) => { const qx = Math.abs(x) - bx + r, qy = Math.abs(y) - by + r, qz = Math.abs(z) - bz + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; };
const cyl = (x, y, z, r, h) => { const dx = Math.hypot(x, z) - r, dy = Math.abs(y) - h; return Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0)); };
const sph = (x, y, z, r) => Math.hypot(x, y, z) - r;
function cap(x, y, z, ax, ay, az, bx, by, bz, r) { const px = x - ax, py = y - ay, pz = z - az, bax = bx - ax, bay = by - ay, baz = bz - az; const h = clamp((px * bax + py * bay + pz * baz) / (bax * bax + bay * bay + baz * baz), 0, 1); return Math.hypot(px - bax * h, py - bay * h, pz - baz * h) - r; }
function sector2(x, z, R, ang) { // a pie wedge in the xz plane, axis along +z, tip at the origin
  const px = Math.abs(x), cx = Math.sin(ang), cz = Math.cos(ang), l = Math.hypot(px, z) - R, t = clamp(px * cx + z * cz, 0, R), m = Math.hypot(px - cx * t, z - cz * t);
  return Math.max(l, m * (cz * px - cx * z > 0 ? 1 : -1));
}

const INK = [0.022, 0.014, 0.012], PINK = lin('#ff8c9c');
// the little happy face drawn onto the surface facing the camera
function faceCol(x, y, n, F, base) {
  if (n[2] < 0.12) return base;
  const e = 0.012 * F.s;
  let c = base;
  for (const sg of [-1, 1]) {
    const bx = (x - F.cx - sg * F.ex) / (F.er * 0.82), by = (y - F.ey) / (F.er * 1.18), d = Math.hypot(bx, by);
    c = mix(c, PINK, 0.55 * (1 - sstep(0.6 * F.er, 1.0 * F.er, Math.hypot(x - F.cx - sg * F.cheek, (y - F.my - F.er * 0.5) * 1.6))));
    if (d < 1.15) c = mix(c, INK, 1 - sstep(1 - 0.15, 1.1, d));
    const gx = bx - 0.32, gy = by - 0.42, g = Math.hypot(gx, gy);
    if (d < 1) c = mix(c, [1, 1, 1], 1 - sstep(0.2, 0.34, g));
  }
  // smile: an arc under the middle
  const sr = F.er * 2.1, sx = x - F.cx, sy = y - (F.my + sr);
  const ring = Math.abs(Math.hypot(sx, sy) - sr);
  if (sy < -sr * 0.62 && ring < e + F.er * 0.2) c = mix(c, INK, 1 - sstep(F.er * 0.13, F.er * 0.2 + e, ring));
  return c;
}

// ---- the dishes ----
function table(x, z) { // walnut boards running along x
  const board = Math.floor(z / 1.1), f = z / 1.1 - board, seam = sstep(0.0, 0.02, f) * sstep(0, 0.02, 1 - f);
  const g = vn(x * 0.5 + board * 7, 0, z * 22), g2 = vn(x * 2.2, board * 3, z * 60), t = 0.55 + g * 0.5 + g2 * 0.18;
  return mul(mix(lin('#3a2312'), lin('#6b4426'), clamp(t - 0.35, 0, 1)), 0.55 + 0.45 * seam);
}

function potato(P, acc) {
  const ca = lin(P.a), cb = lin(P.b), cc = lin(P.c), cm = P.m ? lin(P.m) : null;
  const yaw = 0.22, cs = Math.cos(yaw), sn = Math.sin(yaw);
  const o = { cam: { t: [0, 0.75, 0], d: 6.2, fov: 30 }, top: [0.05, P.m ? 1.55 : 1.28, 0.1] };
  o.face = { cx: -0.18, ex: 0.27, er: 0.075, ey: 0.88, my: 0.62, cheek: 0.46, s: 1 };
  o.sdf = (x, y, z, id) => {
    const qx = x * cs - z * sn, qz = x * sn + z * cs, qy = y - 0.62, k = 1 + 0.2 * qx;
    let d = ell(qx, qy * k, qz * k, 1.2, 0.64, 0.62) - 0.03 * (vn(x * 3, y * 3, z * 3) - 0.5) - 0.012 * vn(x * 9, y * 9, z * 9);
    let m = 1;
    const r = cap(qx, qy, qz, 1.12, -0.02, 0, 1.55, 0.08, 0.04, 0.06 - 0.0 * qx);
    if (r < d) { d = smin(d, r, 0.1); m = 3; }
    if (cm) {
      let md = 1e9;
      for (const [mx, my, mz, s] of [[-0.45, 1.32, -0.05, 0.25], [0.12, 1.38, 0.16, 0.27], [0.55, 1.3, -0.1, 0.24]]) md = Math.min(md, rbox(x - mx, y - my, z - mz, s, s * 0.85, s, 0.1));
      if (md < d) { d = smin(d, md, 0.02); if (md < d + 0.01) m = 2; }
    }
    return [d, m];
  };
  o.mat = (m, x, y, z, n) => {
    if (m === 2) { const toast = sstep(0.12, 0.5, vn(x * 5, y * 5, z * 5) + (n[1] > 0.5 ? 0.35 : -0.1)); return { c: mix(cm, lin('#8a4a1a'), toast * 0.85), sp: 0.15, sh: 12 }; }
    if (m === 3) return { c: mul(cc, 0.9), sp: 0.1, sh: 10 };
    let c = mix(ca, cb, sstep(0.3, 0.7, fbm(x * 1.6, y * 1.6, z * 1.6)));
    c = mix(c, cc, sstep(0.62, 0.9, vn(x * 7, y * 7, z * 7)) * 0.7);
    c = mul(c, 0.82 + hsh(Math.floor(x * 40), Math.floor(y * 40), Math.floor(z * 40)) * 0.3);
    return { c: faceCol(x, y, n, o.face, c), sp: 0.28, sh: 26 };
  };
  return o;
}

function pie(P) {
  const fill = mul(lin(P.a), 0.62), fill2 = mul(lin(P.b), 0.6), crust = mix(lin('#9a5a24'), lin(P.c), 0.25);
  const o = { pit: 34, cam: { t: [0, 0.4, 0], d: 5.2, fov: 30 }, top: [0, 0.78, 0.2] };
  o.face = { cx: 0, ex: 0.24, er: 0.065, ey: 0.34, my: 0.14, cheek: 0.4, s: 1 };
  const R = 1.55, A = 0.58, H = 0.62;
  o.sdf = (x, y, z) => {
    const zz = z + 0.55, fl = 1 + 0.015 * Math.cos(Math.atan2(x, zz) * 26);
    const d2 = sector2(x, zz, R * fl, A), inner = d2 + 0.17;
    const hgt = H - 0.11 * sstep(0.02, -0.03, inner) + 0.012 * (vn(x * 7, 1, zz * 7) - 0.5) * sstep(0.02, -0.03, inner);
    let d = Math.max(d2 + 0.04, y - hgt) - 0.04;
    d = Math.max(d, -y - 0.0);
    let m = 1;
    // whipped cream swirl
    const cz = 0.55, cd = smin(smin(ell(x, y - 0.56, zz - cz, 0.26, 0.15, 0.24), ell(x, y - 0.7, zz - cz, 0.18, 0.12, 0.17), 0.08), ell(x, y - 0.82, zz - cz, 0.1, 0.12, 0.09), 0.06);
    if (cd < d) { d = smin(d, cd, 0.04); if (cd < d + 0.02) m = 2; }
    return [d, m];
  };
  o.mat = (m, x, y, z, n) => {
    if (m === 2) return { c: lin('#fff8ec'), sp: 0.2, sh: 20 };
    const zz = z + 0.55, r = Math.hypot(x, zz), d2 = sector2(x, zz, R, A);
    const isCrust = d2 > -0.19 || y < 0.14 || n[1] < 0.5;
    if (isCrust) {
      let c = mix(mix(crust, lin('#b87630'), 0.3), lin('#6e3f17'), sstep(0.5, 0.85, vn(x * 6, y * 6, z * 6)) * 0.55);
      c = mix(c, lin('#7a4a1c'), sstep(0.35, 0.0, Math.abs(y - 0.5)) * 0.0 + 0.0);
      c = mix(c, mul(c, 0.75), sstep(0.05, 0.25, y) * 0.0);
      return { c: faceCol(x, y, n, o.face, c), sp: 0.3, sh: 24 };
    }
    let c = mix(fill, fill2, sstep(0.3, 0.9, fbm(x * 1.6, 0, zz * 1.6)) * 0.5);
    c = mix(c, lin('#8a4312'), sstep(0.8, 0.97, vn(x * 30, y * 30, zz * 30)) * 0.35); // cinnamon flecks
    c = mix(c, mul(c, 1.25), 0.5 * (1 - sstep(0.0, 1.0, r / R)) * 0.3);
    return { c, sp: 0.35, sh: 30 };
  };
  return o;
}

function roll(P) {
  const top = lin(P.top), mid = lin(P.a), low = lin(P.c), dark = lin(P.t2);
  const o = { cam: { t: [0, 0.55, 0], d: 5.4, fov: 30 }, top: [0, 1.02, 0.02] };
  o.face = { cx: 0, ex: 0.27, er: 0.075, ey: 0.6, my: 0.32, cheek: 0.46, s: 1 };
  o.sdf = (x, y, z) => {
    let d = smin(ell(x + 0.46, y - 0.52, z - 0.1, 0.66, 0.52, 0.64), ell(x - 0.46, y - 0.52, z - 0.1, 0.66, 0.52, 0.64), 0.22);
    d = smin(d, ell(x, y - 0.5, z + 0.5, 0.7, 0.5, 0.6), 0.22);
    d -= 0.022 * (vn(x * 4, y * 4, z * 4) - 0.5) + 0.01 * vn(x * 11, y * 11, z * 11);
    d = Math.max(d, -(y - 0.02));
    return [d, 1];
  };
  o.mat = (m, x, y, z, n) => {
    const h = sstep(0.15, 0.95, y) + 0.25 * (n[1] - 0.5);
    let c = mix(mix(low, mid, sstep(0.0, 0.45, h)), top, sstep(0.4, 0.95, h));
    c = mix(c, dark, sstep(0.55, 0.9, vn(x * 3.2, y * 3.2, z * 3.2)) * sstep(0.45, 0.9, h) * 0.6);
    c = mul(c, 0.9 + hsh(Math.floor(x * 50), Math.floor(y * 50), Math.floor(z * 50)) * 0.2);
    c = mix(c, lin('#fff3d8'), sstep(0.8, 0.95, vn(x * 30, y * 30, z * 30)) * 0.25 * (1 - sstep(0.4, 0.9, h))); // flour dust
    return { c: faceCol(x, y, n, o.face, c), sp: 0.55, sh: 38 };
  };
  return o;
}

function casserole(P) {
  const ware = lin(P.a), band = lin(P.b), cream = lin(P.g), bean = lin(P.gb), onion = lin(P.o);
  const o = { cam: { t: [0, 0.5, 0], d: 6.0, fov: 30 }, top: [0, 0.78, 0] };
  o.face = { cx: 0, ex: 0.3, er: 0.075, ey: 0.34, my: 0.14, cheek: 0.5, s: 1 };
  const heightField = (x, z) => 0.6 + 0.11 * (Math.abs(vn(x * 4.5, 3, z * 4.5) - 0.5) * 2) + 0.07 * vn(x * 11, 1, z * 11);
  o.sdf = (x, y, z) => {
    let d = rbox(x, y - 0.38, z, 1.2, 0.38, 0.82, 0.16);
    d = Math.max(d, -rbox(x, y - 0.62, z, 1.02, 0.36, 0.64, 0.1));
    d = Math.min(d, Math.min(rbox(x - 1.3, y - 0.52, z, 0.14, 0.09, 0.26, 0.07), rbox(x + 1.3, y - 0.52, z, 0.14, 0.09, 0.26, 0.07)));
    let m = 1;
    const tp = Math.max(rbox(x, 0, z, 1.0, 1, 0.62, 0.1), y - heightField(x, z)) * 0.8;
    if (tp < d) { d = tp; m = 2; }
    // a few whole green beans lying on top
    for (const [bx, bz, ang] of [[-0.4, 0.15, 0.5], [0.35, -0.2, -0.7], [0.1, 0.3, 1.2]]) { const dx = Math.cos(ang) * 0.3, dz = Math.sin(ang) * 0.3, c = cap(x, y, z, bx - dx, heightField(bx, bz) + 0.05, bz - dz, bx + dx, heightField(bx, bz) + 0.05, bz + dz, 0.045); if (c < d) { d = c; m = 3; } }
    return [d, m];
  };
  o.mat = (m, x, y, z, n) => {
    if (m === 3) return { c: bean, sp: 0.3, sh: 24 };
    if (m === 2) {
      const r = Math.abs(vn(x * 4.5, 3, z * 4.5) - 0.5) * 2, s = vn(x * 11, 1, z * 11), g = vn(x * 18, 2, z * 18);
      let c = mix(cream, onion, sstep(0.25, 0.55, r + s * 0.3));
      c = mix(c, bean, sstep(0.55, 0.8, g) * (1 - sstep(0.3, 0.6, r)) * 0.9);
      c = mix(c, mul(onion, 0.6), sstep(0.7, 0.9, vn(x * 25, y * 25, z * 25)) * 0.5);
      return { c, sp: 0.2, sh: 14 };
    }
    let c = ware;
    if (y > 0.5 && y < 0.62 || y > 0.7) c = band;
    if (x > 1.12 || x < -1.12) c = ware;
    return { c: faceCol(x, y, n, o.face, c), sp: 0.7, sh: 70 };
  };
  return o;
}

const PARSLEY = [], BERRY = [];
for (let i = 0; i < 7; i++) { const a = 0.9 + i * 0.37; PARSLEY.push([-1.55 + Math.cos(a * 5) * 0.28, 1.15 + Math.sin(i * 2.1) * 0.3, 0.2 + (i % 2) * 0.04, 0.12 + (i % 3) * 0.02]); }
for (let i = 0; i < 6; i++) BERRY.push([0.45 + (i % 3) * 0.19 + (i > 2 ? 0.1 : 0) + 0.9, 1.5 + Math.floor(i / 3) * 0.19 - 0.1]);
function turkey() {
  const skin = lin('#b8681f'), skin2 = lin('#e0a04a'), burnt = lin('#6b3512'), bone = lin('#f3ead6'), gold = lin('#ffc23a'), plat = lin('#c9ced8');
  const o = { cam: { t: [0, 0.95, 0], d: 8.2, fov: 30 }, top: [0, 1.95, 0] };
  o.face = { cx: 0, ex: 0.3, er: 0.085, ey: 1.1, my: 0.8, cheek: 0.5, s: 1 };
  o.sdf = (x, y, z) => {
    let d = ell(x, y - 0.07, z, 2.15, 0.08, 1.6), m = 4;
    d = Math.min(d, ell(x, y - 0.12, z, 1.95, 0.08, 1.42) - 0.0);
    let b = ell(x, y - 1.0, z, 1.25, 0.9, 1.0) - 0.03 * (vn(x * 3, y * 3, z * 3) - 0.5) - 0.012 * vn(x * 9, y * 9, z * 9);
    for (const sg of [-1, 1]) { b = smin(b, ell(x - sg * 1.1, y - 0.9, z + 0.05, 0.34, 0.2, 0.3), 0.12); }
    let leg = 1e9;
    if (Math.abs(x) > 0.5 && z > 0.1 && y < 1.1) for (const sg of [-1, 1]) leg = Math.min(leg, cap(x, y, z, sg * 0.9, 0.6, 0.5, sg * 1.35, 0.46, 0.95, 0.3));
    b = smin(b, leg, 0.1);
    if (b < d) { d = b; m = 1; }
    if (Math.abs(x) > 1.1 && z > 0.7 && y < 0.8) {
      let bn = 1e9;
      for (const sg of [-1, 1]) bn = Math.min(bn, cap(x, y, z, sg * 1.35, 0.46, 0.95, sg * 1.6, 0.42, 1.12, 0.11), sph(x - sg * 1.72, y - 0.42, z - 1.18, 0.14), sph(x - sg * 1.62, y - 0.3, z - 1.24, 0.12));
      if (bn < d) { d = bn; m = 2; }
    }
    // garnish: parsley and cranberries around the platter
    if (Math.hypot(x + 1.55, y - 0.2, z - 1.15) < 0.9) { let gr = 1e9; for (const [rx, rz, ry, rr] of PARSLEY) gr = Math.min(gr, sph(x - rx, y - ry, z - rz, rr)); if (gr < d) { d = gr; m = 5; } }
    if (Math.hypot(x - 1.4, y - 0.2, z - 1.5) < 0.9) { let rd = 1e9; for (const [rx, rz] of BERRY) rd = Math.min(rd, sph(x - rx, y - 0.22, z - rz, 0.1)); if (rd < d) { d = rd; m = 6; } }
    // the gold crown
    if (y > 1.55 && Math.hypot(x, z) < 0.8) {
    const tor = Math.hypot(Math.hypot(x, z) - 0.38, y - 1.8) - 0.07;
    let cr = tor;
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.3, px = Math.cos(a) * 0.38, pz = Math.sin(a) * 0.38; cr = Math.min(cr, cap(x, y, z, px, 1.8, pz, px * 1.15, 2.15, pz * 1.15, 0.05), sph(x - px * 1.15, y - 2.17, z - pz * 1.15, 0.075)); }
    if (cr < d) { d = cr; m = 7; }
    }
    return [d, m];
  };
  o.mat = (m, x, y, z, n) => {
    if (m === 4) return { c: plat, sp: 0.9, sh: 90 };
    if (m === 2) return { c: bone, sp: 0.4, sh: 30 };
    if (m === 5) return { c: mix(lin('#2f7a32'), lin('#58b04a'), vn(x * 20, y * 20, z * 20)), sp: 0.15, sh: 16 };
    if (m === 6) return { c: lin('#b01a2e'), sp: 0.9, sh: 70 };
    if (m === 7) return { c: gold, sp: 1, sh: 120, metal: true };
    const bc = mix(skin, skin2, sstep(0.3, 0.75, fbm(x * 1.8, y * 1.8, z * 1.8) + 0.25 * (n[1] - 0.3)));
    let c = mix(bc, burnt, sstep(0.55, 0.85, vn(x * 5, y * 5, z * 5)) * 0.65);
    c = mul(c, 0.86 + hsh(Math.floor(x * 45), Math.floor(y * 45), Math.floor(z * 45)) * 0.26);
    if (m === 1 && y < 1.5 && Math.abs(x) < 1.2 && z > 0.5) c = faceCol(x, y, n, o.face, c);
    return { c, sp: 0.42, sh: 32 };
  };
  return o;
}

function accessory(acc, top) {
  if (acc === 'butter') return (x, y, z) => [rbox(x - top[0], y - top[1] - 0.06, z - top[2], 0.2, 0.07, 0.15, 0.03), 8];
  if (acc === 'parsley') return (x, y, z) => { let d = 1e9; for (let i = 0; i < 6; i++) { const a = i * 1.05; d = Math.min(d, sph(x - top[0] - Math.cos(a) * 0.1, y - top[1] - 0.07 - (i % 2) * 0.05, z - top[2] - Math.sin(a) * 0.1, 0.075)); } return [d, 5]; };
  if (acc === 'cranberries') return (x, y, z) => { let d = 1e9; for (const [dx, dz, dy] of [[-0.12, 0, 0.07], [0.1, 0.06, 0.07], [0, -0.1, 0.07]]) d = Math.min(d, sph(x - top[0] - dx, y - top[1] - dy, z - top[2] - dz, 0.085)); return [d, 6]; };
  return null;
}

const SCENES = { potato, pie, roll, casserole };
const cache = new Map();

// species: potato | pie | roll | casserole | turkey; look: the colour set; acc: none | butter | parsley | cranberries
function drawRaw(species, look, acc, bgHex) {
  let size = 512;
  const sc = species === 'turkey' ? turkey() : SCENES[species](look);
  const ac = acc && acc !== 'none' ? accessory(acc, sc.top) : null;
  const bgc = lin(bgHex || '#4a2a18');
  const scene = (x, y, z) => { const r = sc.sdf(x, y, z); if (ac) { const a = ac(x, y, z); if (a[0] < r[0]) return a; } return r; };
  const dist = (x, y, z) => scene(x, y, z)[0];

  const S = size, c = sc.cam;
  const yaw = 22 * Math.PI / 180, pit = (sc.pit || 21) * Math.PI / 180;
  const ro = [c.t[0] + c.d * Math.sin(yaw) * Math.cos(pit), c.t[1] + c.d * Math.sin(pit), c.t[2] + c.d * Math.cos(yaw) * Math.cos(pit)];
  const fw = [c.t[0] - ro[0], c.t[1] - ro[1], c.t[2] - ro[2]], fl = Math.hypot(...fw); fw[0] /= fl; fw[1] /= fl; fw[2] /= fl;
  let rt = [-fw[2], 0, fw[0]]; const rl = Math.hypot(...rt); rt = [rt[0] / rl, 0, rt[2] / rl];
  const up = [rt[1] * fw[2] - rt[2] * fw[1], rt[2] * fw[0] - rt[0] * fw[2], rt[0] * fw[1] - rt[1] * fw[0]];
  const tf = Math.tan(c.fov * Math.PI / 360);
  const L = (() => { const v = [-0.55, 0.85, 0.5], l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; })();
  const L2 = (() => { const v = [0.8, 0.35, 0.4], l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; })();
  const buf = new Float32Array(S * S * 3);
  const bound = 3.6;

  function normal(x, y, z) {
    const e = 0.003, a = dist(x + e, y - e, z - e), b = dist(x - e, y - e, z + e), cc = dist(x - e, y + e, z - e), d = dist(x + e, y + e, z + e);
    const nx = a - b - cc + d, ny = -a - b + cc + d, nz = -a + b - cc + d, l = Math.hypot(nx, ny, nz) || 1;
    return [nx / l, ny / l, nz / l];
  }
  function shadow(px, py, pz, dir) {
    let t = 0.04, res = 1;
    for (let i = 0; i < 28; i++) { const h = dist(px + dir[0] * t, py + dir[1] * t, pz + dir[2] * t); if (h < 0.0015) return 0; res = Math.min(res, 9 * h / t); t += clamp(h, 0.03, 0.4); if (t > 5) break; }
    return clamp(res, 0, 1);
  }
  function ao(px, py, pz, n) {
    let occ = 0, w = 1;
    for (let i = 1; i <= 5; i++) { const h = 0.04 + 0.11 * i, d = dist(px + n[0] * h, py + n[1] * h, pz + n[2] * h); occ += (h - d) * w; w *= 0.7; }
    return clamp(1 - 1.8 * occ, 0, 1);
  }
  const KEY = [1.0, 0.88, 0.7], FILL = [0.32, 0.26, 0.3], BG1 = mul(bgc, 0.7);
  const bokeh = []; for (let i = 0; i < 9; i++) bokeh.push([hsh(i, 1, 7), hsh(i, 2, 7) * 0.35, 0.03 + hsh(i, 3, 7) * 0.05, 0.3 + hsh(i, 4, 7) * 0.7]);

  function pix(u, v) {
    const sx = (u * 2 - 1) * tf, sy = (1 - v * 2) * tf;
    let rdx = fw[0] + rt[0] * sx + up[0] * sy, rdy = fw[1] + rt[1] * sx + up[1] * sy, rdz = fw[2] + rt[2] * sx + up[2] * sy;
    const rl2 = Math.hypot(rdx, rdy, rdz); rdx /= rl2; rdy /= rl2; rdz /= rl2;
    // march the objects (inside a bounding sphere), and intersect the table analytically
    let tObj = -1, mat = 0;
    const ocx = ro[0] - c.t[0], ocy = ro[1] - c.t[1], ocz = ro[2] - c.t[2], bb = ocx * rdx + ocy * rdy + ocz * rdz, cc2 = ocx * ocx + ocy * ocy + ocz * ocz - bound * bound * (species === 'turkey' ? 1.5 : 1), disc = bb * bb - cc2;
    const tPlane = rdy < -1e-4 ? -ro[1] / rdy : 1e9;
    if (disc > 0) {
      let t = Math.max(0, -bb - Math.sqrt(disc)); const tEnd = Math.min(-bb + Math.sqrt(disc), tPlane + 0.5);
      for (let i = 0; i < 90 && t < tEnd; i++) { const r = scene(ro[0] + rdx * t, ro[1] + rdy * t, ro[2] + rdz * t); if (r[0] < 0.0008 * t) { tObj = t; mat = r[1]; break; } t += r[0] * 0.85; }
    }
    let col;
    const hitObj = tObj > 0 && tObj < tPlane;
    if (hitObj || tPlane < 60) {
      const t = hitObj ? tObj : tPlane, hx = ro[0] + rdx * t, hy = hitObj ? ro[1] + rdy * t : 0, hz = ro[2] + rdz * t;
      let n, m;
      if (hitObj) { n = normal(hx, hy, hz); m = sc.mat(mat, hx, hy, hz, n); if (mat === 8) m = { c: lin('#ffe27a'), sp: 0.4, sh: 30 }; else if ((mat === 5 || mat === 6) && species !== 'turkey') m = mat === 5 ? { c: mix(lin('#2f7a32'), lin('#58b04a'), vn(hx * 20, hy * 20, hz * 20)), sp: 0.15, sh: 16 } : { c: lin('#b01a2e'), sp: 0.9, sh: 70 }; }
      else { n = [0, 1, 0]; m = { c: table(hx, hz), sp: 0.12, sh: 14 }; }
      const sh1 = shadow(hx + n[0] * 0.01, hy + n[1] * 0.01, hz + n[2] * 0.01, L), occ = ao(hx, hy, hz, n);
      const nl = n[0] * L[0] + n[1] * L[1] + n[2] * L[2], wrap = clamp((nl + 0.35) / 1.35, 0, 1), diff = hitObj ? wrap : Math.max(nl, 0);
      const nl2 = Math.max(n[0] * L2[0] + n[1] * L2[1] + n[2] * L2[2], 0);
      const hemi = 0.5 + 0.5 * n[1];
      const amb = [0.34 * hemi + 0.1, 0.28 * hemi + 0.075, 0.22 * hemi + 0.06];
      const ha = [L[0] - rdx, L[1] - rdy, L[2] - rdz], hl = Math.hypot(...ha) || 1, nh = Math.max((n[0] * ha[0] + n[1] * ha[1] + n[2] * ha[2]) / hl, 0);
      const spec = m.sp * Math.pow(nh, m.sh) * sh1 * (m.metal ? 1.5 : 0.9);
      const fres = Math.pow(1 - Math.max(-(n[0] * rdx + n[1] * rdy + n[2] * rdz), 0), 4) * m.sp * 0.25;
      const albedo = m.c;
      col = [0, 0, 0];
      for (let k = 0; k < 3; k++) {
        const lightc = KEY[k] * 1.65 * diff * (0.18 + 0.82 * sh1) + FILL[k] * 1.1 * nl2 + amb[k] * occ * 1.35;
        col[k] = albedo[k] * lightc * (m.metal ? 0.9 : 1) + spec * (m.metal ? albedo[k] * 1.6 : 1) * KEY[k] * 1.2 + fres * bgc[k] * 3 * occ;
      }
      if (hitObj && n[1] > -0.2) { // warm bounce off the table
        const b = 0.1 * clamp(1 - hy / 1.5, 0, 1) * (0.6 - n[1] * 0.4);
        col[0] += albedo[0] * b * 1.5; col[1] += albedo[1] * b * 1.1; col[2] += albedo[2] * b * 0.8;
      }
      if (!hitObj) { const f = Math.exp(-t * 0.055); col = mix(BG1, col, f); }
    } else {
      // out beyond the table: a dark warm room with soft lights
      const v = clamp(0.5 + rdy * 3.2, 0, 1);
      col = mix(mul(bgc, 0.55), mul(bgc, 1.5), v);
      for (const b of bokeh) { const d = Math.hypot((u - b[0]) * 1.0, (v - b[1])); col = mix(col, [1.2, 0.8, 0.4], 0.28 * b[3] * (1 - sstep(b[2] * 0.8, b[2], d))); }
    }
    return col;
  }
  const tone = (v) => { v = v * (2.51 * v + 0.03) / (v * (2.43 * v + 0.59) + 0.14); return clamp(v, 0, 1); };
  for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) { const c0 = pix((px + 0.5) / S, (py + 0.5) / S), o = (py * S + px) * 3; buf[o] = c0[0]; buf[o + 1] = c0[1]; buf[o + 2] = c0[2]; }
  // anti-alias only where the picture has an edge: take four more samples there
  const lum = (o) => tone(buf[o]) * 0.3 + tone(buf[o + 1]) * 0.6 + tone(buf[o + 2]) * 0.1, edge = [];
  for (let py = 1; py < S - 1; py++) for (let px = 1; px < S - 1; px++) {
    const o = (py * S + px) * 3, l = lum(o);
    if (Math.abs(l - lum(o + 3)) > 0.06 || Math.abs(l - lum(o + S * 3)) > 0.06 || Math.abs(l - lum(o - 3)) > 0.06 || Math.abs(l - lum(o - S * 3)) > 0.06) edge.push(px, py);
  }
  for (let i = 0; i < edge.length; i += 2) {
    const px = edge[i], py = edge[i + 1], o = (py * S + px) * 3, acc = [0, 0, 0];
    for (const [dx, dy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) { const q = pix((px + dx) / S, (py + dy) / S); acc[0] += q[0]; acc[1] += q[1]; acc[2] += q[2]; }
    buf[o] = acc[0] / 4; buf[o + 1] = acc[1] / 4; buf[o + 2] = acc[2] / 4;
  }
  // vignette and tone map
  const out = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = x / size - 0.5, dy = y / size - 0.5, vig = 1 - 0.55 * Math.pow(Math.hypot(dx, dy) * 1.35, 2.2);
    for (let ch = 0; ch < 3; ch++) out[(y * size + x) * 3 + ch] = clamp(Math.round(Math.pow(tone(buf[(y * S + x) * 3 + ch] * vig), 1 / 2.2) * 255), 0, 255);
  }
  return out;
}

// the picture at any size (it is drawn once at 512 and shrunk)
function render(species, look, acc, bgHex, size) {
  size = size || 512;
  const key = [species, JSON.stringify(look), acc, bgHex].join('|');
  let big = cache.get(key);
  if (!big) { big = drawRaw(species, look, acc, bgHex); cache.set(key, big); if (cache.size > 12) cache.delete(cache.keys().next().value); }
  if (size === 512) return encodePng(big, 512, 512);
  const out = Buffer.alloc(size * size * 3), r = 512 / size;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const x0 = Math.floor(x * r), x1 = Math.max(x0 + 1, Math.floor((x + 1) * r)), y0 = Math.floor(y * r), y1 = Math.max(y0 + 1, Math.floor((y + 1) * r));
    for (let ch = 0; ch < 3; ch++) { let sum = 0, n = 0; for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { sum += big[(j * 512 + i) * 3 + ch]; n++; } out[(y * size + x) * 3 + ch] = Math.round(sum / n); }
  }
  return encodePng(out, size, size);
}

module.exports = { render };
