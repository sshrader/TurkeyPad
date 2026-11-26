'use strict';
// Thanksgiving voxel dishes for TurkeyPad, built from cubes in a 32 x 48 x 32 grid from a server secret.
// Eight original dishes in two teams. Sweet: sweet potato, pumpkin pie. Savory: dinner roll, green bean casserole.
// Even slots are sweet and odd slots are savory, so the table stays level. The founder's flagship is the roast turkey.
// The same model drives the 3D views and the flat logos. The dishes are a cosmetic logo for the coin, nothing more.
const crypto = require('crypto');

const W = 32, H = 48, D = 32, CX = 15.5, CZ = 16;
const INK = '#2a1d16', BLUSH = '#ff9aa8';

// ---- looks: each dish has a few colour sets ----
const SPECIES = {
  sweet: {
    potato: { name: 'Sweet potato', w: 14, looks: [
      { n: 'Orange', a: '#e0803c', b: '#c96a2a', c: '#8f4a1c' }, { n: 'Garnet', a: '#b5532f', b: '#9a4224', c: '#6b2b14' },
      { n: 'Purple', a: '#8a5a9c', b: '#704580', c: '#4b2c58' }, { n: 'Marshmallow', a: '#d9873f', b: '#c0702f', c: '#8a4b1e', m: '#fff4e0' }] },
    pie: { name: 'Pumpkin pie', w: 14, looks: [
      { n: 'Classic', a: '#e8903a', b: '#f2b062', c: '#c58a3c' }, { n: 'Spiced', a: '#d9742c', b: '#ee9a4c', c: '#b07230' },
      { n: 'Golden', a: '#efa94e', b: '#f7c985', c: '#d4a24a' }, { n: 'Maple', a: '#c8662a', b: '#e08a46', c: '#9a6a2c' }] },
  },
  savory: {
    roll: { name: 'Dinner roll', w: 14, looks: [
      { n: 'Golden', top: '#c98334', a: '#e6b062', c: '#d49a4a', t2: '#a56522' }, { n: 'Honey', top: '#d99a3e', a: '#f0c77c', c: '#dba85a', t2: '#b57226' },
      { n: 'Wheat', top: '#9a6a3a', a: '#c49a62', c: '#a87d46', t2: '#74491f' }, { n: 'Pale', top: '#e8c27a', a: '#f6e0b0', c: '#e4c488', t2: '#c49a52' }] },
    casserole: { name: 'Green bean casserole', w: 14, looks: [
      { n: 'Blue rim', a: '#f3f1ec', b: '#5b86c9', g: '#cdbf86', gb: '#5e9e4a', o: '#e2b24a' }, { n: 'Cream', a: '#f0e4c8', b: '#c9a86a', g: '#cdbf86', gb: '#5e9e4a', o: '#e2b24a' },
      { n: 'Red enamel', a: '#c0443a', b: '#e0695e', g: '#cdbf86', gb: '#5e9e4a', o: '#e2b24a' }, { n: 'Speckled', a: '#d8d4cc', b: '#9a9a94', g: '#cdbf86', gb: '#5e9e4a', o: '#e2b24a' }] },
  },
};
const ACCS = [['none', 30], ['butter', 24], ['parsley', 24], ['cranberries', 22]];
const BGS = { sweet: ['#4a2a18', '#55301a', '#5a3a20', '#4a2f22'], savory: ['#3a2f1a', '#413320', '#2f3a22', '#463022'] };
const NAMES = {
  sweet: ['MAPLE', 'YAMMY', 'SUGAR', 'CANDY', 'HONEY', 'COZY', 'NUTMEG', 'CINNAMON', 'CARAMEL', 'SYRUP', 'PRALINE', 'TOFFEE', 'MOLASSES', 'SWEETIE', 'CLOVE', 'PUMPKIN', 'SPICE', 'BUTTERCUP', 'JAMMY', 'MALLOW', 'DRIZZLE', 'PECAN', 'GINGER', 'TREACLE', 'SUNDAE', 'FUDGE', 'CUSTARD', 'MERINGUE'],
  savory: ['GRAVY', 'BISCUIT', 'CRUMB', 'SAGE', 'THYME', 'ROSEMARY', 'CRISPY', 'TOASTY', 'HERBY', 'BUTTERY', 'STUFFY', 'CRUNCH', 'PEPPER', 'ONION', 'PARSLEY', 'DOUGHY', 'FLUFFY', 'GOLDEN', 'SALTY', 'ROLLO', 'BASTE', 'CARVE', 'GARLIC', 'BREADY', 'CHIVE', 'SKILLET', 'BROTH', 'MUSHY'],
};

// ---- classes: each is an ability that works from real chain numbers (fn names the report in report.js) ----
const ROLES = {
  SIFTER: { team: 'sweet', fn: 'HUNTER', blurb: 'Sifts out the wallets that bought in the launch block.' },
  KEEPER: { team: 'sweet', fn: 'ARCHIVIST', blurb: 'Keeps the recipe card of milestones, one pinch at a time.' },
  TASTER: { team: 'sweet', fn: 'SCOUT', blurb: 'Counts the guests at the table: how many holders there are.' },
  PLATER: { team: 'sweet', fn: 'COURIER', blurb: 'Plates up the coin’s best moments, its records and highs.' },
  TIMER: { team: 'savory', fn: 'SENTRY', blurb: 'Watches the dev wallet like a pot about to boil over.' },
  THERMO: { team: 'savory', fn: 'ANALYST', blurb: 'Takes the temperature: market cap against where it started and peaked.' },
  CARVER: { team: 'savory', fn: 'WARDEN', blurb: 'Works out exactly how deep a big sale would cut.' },
  INSPECTOR: { team: 'savory', fn: 'AUDITOR', blurb: 'Trusts nothing until the mint and freeze authority are revoked.' },
};
const ABILITIES = {
  SIFTER: { name: 'Launch Block Scan', fn: 'HUNTER', does: 'Finds the wallets that bought in the same block as the launch or the next, and how much of the supply they hold now.' },
  KEEPER: { name: 'Milestone Log', fn: 'ARCHIVIST', does: 'Writes down the moment the coin first passes 25%, 50%, 75% and 90% of the curve, and when it graduates.' },
  TASTER: { name: 'Holder Radar', fn: 'SCOUT', does: 'Tracks how many wallets hold the coin and how that count has changed since it first looked.' },
  PLATER: { name: 'Record Board', fn: 'COURIER', does: 'Keeps the coin’s records: its highest market cap, most holders and furthest curve progress, with when each was seen.' },
  TIMER: { name: 'Dev Watch', fn: 'SENTRY', does: 'Watches the dev wallet and the top ten holders, and sounds the alarm if the dev’s share drops.' },
  THERMO: { name: 'Cap Tracker', fn: 'ANALYST', does: 'Follows market cap against where it started and where it peaked, and shows how far it is from the high.' },
  CARVER: { name: 'Sell Impact', fn: 'WARDEN', does: 'Uses the curve’s real reserves to work out what would happen if the dev or the biggest holder sold everything right now.' },
  INSPECTOR: { name: 'Authority Audit', fn: 'AUDITOR', does: 'Reads the token itself and says whether its mint authority and freeze authority are revoked.' },
  FLAGSHIP: { name: 'Command Sweep', fn: 'FLAGSHIP', does: 'Runs every other dish’s ability on the coin at once and reports the headline from each.' },
};
const TEAM_ROLES = { sweet: Object.keys(ROLES).filter((k) => ROLES[k].team === 'sweet'), savory: Object.keys(ROLES).filter((k) => ROLES[k].team === 'savory') };

function prng(seedBytes) {
  let a = seedBytes.readUInt32LE(0) ^ seedBytes.readUInt32LE(4);
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function pickW(list, r) { const tot = list.reduce((a, x) => a + x[1], 0); let t = r * tot; for (const x of list) { t -= x[1]; if (t < 0) return x; } return list[list.length - 1]; }
const hash3 = (x, y, z) => (Math.imul(x * 73856093 ^ y * 19349663 ^ z * 83492791, 2654435761) >>> 0) % 1000;


// ---- traits: the same look is never handed out twice in one set ----
const traitCache = new Map();
function traitsFor(slot, secret) {
  const ck = String(secret);
  let list = traitCache.get(ck);
  if (!list) { list = { rnd: prng(crypto.createHmac('sha256', ck).update('turkey').digest()), items: [], seen: new Set(), names: new Set(), kinds: new Set() }; traitCache.set(ck, list); }
  while (list.items.length <= slot) {
    const idx = list.items.length, team = idx % 2 === 0 ? 'sweet' : 'savory', sp = SPECIES[team], keys = Object.keys(sp);
    let t, key, tries = 0;
    do {
      const k = pickW(keys.map((x) => [x, sp[x].w]), list.rnd())[0], look = Math.floor(list.rnd() * sp[k].looks.length);
      t = { team, species: k, look, acc: pickW(ACCS, list.rnd())[0], bg: Math.floor(list.rnd() * 4), seed: Math.floor(list.rnd() * 1e9) };
      key = [k, look, t.acc].join('|');
      tries++;
    } while ((list.seen.has(key) || (tries < 120 && list.kinds.has(t.species + t.look) && list.kinds.size < keys.length * 4)) && tries < 200);
    list.seen.add(key); list.kinds.add(t.species + t.look);
    let nm, nt = 0;
    do { nm = NAMES[team][Math.floor(list.rnd() * NAMES[team].length)]; nt++; } while (list.names.has(nm) && nt < 200);
    list.names.add(nm);
    t.name = nm; t.role = TEAM_ROLES[team][Math.floor(list.rnd() * TEAM_ROLES[team].length)];
    list.items.push(t);
  }
  return list.items[slot];
}
function agentFor(slot, secret) {
  const t = traitsFor(slot, secret), sp = SPECIES[t.team][t.species];
  return { name: t.name, role: t.role, team: t.team === 'sweet' ? 'SWEET' : 'SAVORY', blurb: ROLES[t.role].blurb, ability: ABILITIES[t.role], chassis: sp.looks[t.look].n, breed: sp.name, accessory: t.acc === 'none' ? null : t.acc };
}

// ---- the voxel grid ----
class Vox {
  constructor() { this.m = new Map(); this.g = 0; this.pv = { leg: 10, arm: 20 }; }
  set(x, y, z, c, e) {
    x = Math.round(x); y = Math.round(y); z = Math.round(z);
    if (x < 0 || x >= W || y < 0 || y >= H || z < 0 || z >= D) return;
    this.m.set((y * D + z) * W + x, { x, y, z, c, e: e ? 1 : 0, g: this.g });
  }
  box(x0, y0, z0, x1, y1, z1, c, e) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c, e); }
  // a box and its mirror image across the middle; gR and gL are the swing groups of the two sides
  mb(x0, y0, z0, x1, y1, z1, c, e, gR, gL) {
    const g = this.g;
    if (gR != null) this.g = gR; this.box(x0, y0, z0, x1, y1, z1, c, e);
    if (gL != null) this.g = gL; this.box(W - 1 - x1, y0, z0, W - 1 - x0, y1, z1, typeof c === 'function' ? (x, y, z) => c(W - 1 - x, y, z) : c, e);
    this.g = g;
  }
}


// the happy face, drawn on the front plane z = zf: bright eyes with a glint, a smile and rosy cheeks
function face(v, o) {
  const { zf, ex, ey, my } = o, X = 16 + ex;
  v.face = { y: ey, z: zf, x: X + 1 - CX };
  v.mb(X, ey, zf, X + 1, ey + 1, zf, INK, 0);
  v.mb(X + 1, ey + 1, zf, X + 1, ey + 1, zf, '#ffffff', 1);
  v.mb(16, my, zf, 17, my, zf, INK, 0); v.mb(18, my + 1, zf, 18, my + 1, zf, INK, 0);
  v.mb(X + 2, my + 1, zf, X + 3, my + 1, zf, BLUSH, 0);
}

// ---- the dishes. Each returns where its top and face are, for the accessories ----
function buildPotato(v, P) {
  for (let y = 1; y <= 30; y++) {
    const t = (y - 1) / 29, hw = Math.max(2, Math.round(2 + 6.5 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.02)), 0.55)));
    v.mb(16, y, 12, 15 + hw, y, 21, (x, yy, z) => (yy <= 2 || yy >= 29 ? P.c : hash3(x, yy, z) < 40 ? P.c : (x + yy) % 7 === 0 ? P.b : P.a));
  }
  let top = 30;
  if (P.m) {
    for (const [x, z] of [[14, 13], [17, 13], [14, 17], [17, 17], [12, 15]]) { v.box(x, 31, z, x + 2, 33, z + 2, P.m); v.box(x, 33, z, x + 2, 33, z + 2, '#d9a35a'); }
    top = 33;
  }
  face(v, { zf: 21, ex: 3, ey: 17, my: 11 });
  return { top, hw: 3, z0: 12, z1: 21, zf: 21, cheek: [6, 12] };
}
function buildPie(v, P) {
  const CRUST = P.c;
  for (let y = 0; y <= 17; y++) {
    const hw = Math.round(9 - y * 0.36);
    v.mb(16, y, 12, 15 + hw, y, 21, (x, yy) => (yy <= 3 || x >= 15 + hw - 1 ? CRUST : hash3(x, yy, 5) < 120 ? P.b : P.a));
  }
  v.mb(16, 18, 13, 20, 19, 20, '#fffdf5'); v.mb(16, 20, 14, 19, 21, 19, '#fffdf5'); v.mb(16, 22, 15, 17, 22, 18, '#fffdf5');
  v.set(18, 19, 20, '#b5834a'); v.set(14, 20, 19, '#b5834a'); v.set(16, 22, 17, '#b5834a');
  face(v, { zf: 21, ex: 3, ey: 9, my: 5 });
  return { top: 22, hw: 2, z0: 15, z1: 18, zf: 21, cheek: [6, 6] };
}
function buildRoll(v, P) {
  for (let y = 0; y <= 15; y++) {
    const u = Math.abs(y - 7) / 9.5, hw = Math.max(3, Math.round(9.5 * Math.cbrt(Math.max(0, 1 - u * u * u))));
    v.mb(16, y, 11, 15 + hw, y, 21, (x, yy, z) => (yy >= 12 ? (x === 16 && yy === 15 ? P.t2 : P.top) : yy >= 5 ? P.a : P.c));
  }
  v.mb(16, 15, 12, 16, 15, 20, P.t2); v.mb(16, 14, 16, 18, 14, 16, P.t2); // a score across the top
  face(v, { zf: 21, ex: 3, ey: 9, my: 5 });
  return { top: 15, hw: 5, z0: 11, z1: 21, zf: 21, cheek: [7, 6] };
}
function buildCasserole(v, P) {
  v.mb(16, 0, 10, 25, 9, 21, (x, y) => (y >= 8 ? P.b : P.a));
  v.mb(26, 4, 14, 27, 7, 17, P.a);
  v.mb(16, 10, 11, 24, 11, 20, P.g);
  for (let z = 11; z <= 20; z++) for (let x = 16; x <= 24; x++) { const h = hash3(x, 12, z); if (h < 420) { v.mb(x, 12, z, x, 12, z, P.o); if (h < 120) v.mb(x, 13, z, x, 13, z, P.o); } else if (h < 560) v.mb(x, 12, z, x, 12, z, P.gb); }
  v.box(14, 12, 14, 17, 13, 14, P.gb); v.box(19, 12, 18, 22, 13, 18, P.gb);
  face(v, { zf: 21, ex: 3, ey: 5, my: 2 });
  return { top: 13, hw: 7, z0: 11, z1: 20, zf: 21, cheek: [7, 3] };
}
const BUILD = { potato: buildPotato, pie: buildPie, roll: buildRoll, casserole: buildCasserole };

// accessories sit on the top of whichever dish it is
function accessory(v, a, acc) {
  const zm = (a.z0 + a.z1) >> 1, t = a.top;
  if (acc === 'butter') { v.box(14, t + 1, zm - 1, 17, t + 2, zm + 1, '#ffe27a'); v.set(17, t + 2, zm + 1, '#fff4b8'); }
  else if (acc === 'parsley') { v.box(15, t + 1, zm, 16, t + 2, zm, '#3f9a4a'); v.box(13, t + 3, zm - 1, 14, t + 3, zm + 1, '#4fb25a'); v.box(17, t + 3, zm - 1, 18, t + 3, zm + 1, '#4fb25a'); v.box(15, t + 3, zm, 16, t + 4, zm, '#4fb25a'); }
  else if (acc === 'cranberries') { v.set(14, t + 1, zm, '#c8233a'); v.set(17, t + 1, zm + 1, '#c8233a'); v.set(16, t + 1, zm - 1, '#d93a4e'); v.set(15, t + 2, zm, '#3f9a4a'); }
}

const GLOW = '#ffb347';
const mixHex = (hex, k) => { const n = parseInt(hex.slice(1, 7), 16); return '#' + [16, 8, 0].map((sh) => Math.max(0, Math.min(255, Math.round(((n >> sh) & 255) * k))).toString(16).padStart(2, '0')).join(''); };
function finish(v, extra) {
  const palette = [], index = new Map(), cells = [];
  for (const q of v.m.values()) {
    let c = q.c;
    if (!q.e) { const h = Math.imul(q.x * 73856093 ^ q.y * 19349663 ^ q.z * 83492791, 2654435761) >>> 0; c = mixHex(c, 0.93 + (h % 1000) / 1000 * 0.12); }
    let pi = index.get(c); if (pi == null) { pi = palette.length; palette.push(c); index.set(c, pi); }
    cells.push([q.x, q.y, q.z, q.e + 2 * q.g, pi]);
  }
  cells.sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0]);
  return Object.assign({ pet: true, zoom: 0.8, w: W, h: H, d: D, cx: CX, cz: CZ, pivot: [v.pv.leg, v.pv.arm], pz: [16, 16], tailZ: 0, gun: null, muz: [], face: v.face || null, palette, cells }, extra || {});
}

const modelCache = new Map();
function agentVoxels(slot, secret) {
  const key = String(secret) + ':' + slot;
  let m = modelCache.get(key);
  if (!m) {
    const t = traitsFor(slot, secret), sp = SPECIES[t.team][t.species], v = new Vox();
    const a = BUILD[t.species](v, sp.looks[t.look], false);
    accessory(v, a, t.acc);
    m = finish(v); m.scheme = BGS[t.team][t.bg]; m.glow = GLOW; modelCache.set(key, m);
  }
  return m;
}

// ---- the flagship: a roast turkey on a silver platter, in a gold crown. Only the founder wallet launches it. ----
let flagCache = null;
function buildTurkey(v) {
  const A = '#c97a2b', B = '#e0a14a', C = '#8f5420';
  v.mb(16, 0, 4, 29, 1, 27, '#c8ccd6'); v.mb(16, 1, 5, 28, 1, 26, '#e3e6ee');
  for (let y = 2; y <= 19; y++) {
    const hw = Math.max(3, Math.round(11 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 10) / 9.8, 2)))));
    v.mb(16, y, 9, 15 + hw, y, 22, (x, yy, z) => (yy >= 15 ? B : hash3(x, yy, z) < 150 ? C : (x + yy) % 6 === 0 ? B : A));
  }
  v.mb(24, 14, 10, 25, 14, 21, C); v.mb(25, 8, 10, 26, 13, 20, C); // wings tucked at the sides
  v.mb(27, 3, 13, 29, 9, 18, A); v.mb(30, 5, 14, 31, 8, 17, '#f4ecd8'); // drumsticks with bone tips
  v.mb(27, 9, 13, 29, 9, 18, B);
  for (const [x, z] of [[6, 24], [8, 25], [23, 25], [25, 24]]) { v.set(x, 2, z, '#4fb25a'); v.set(x, 3, z, '#3f9a4a'); }
  for (const [x, z] of [[7, 25], [24, 25], [9, 26], [22, 26]]) v.set(x, 2, z, '#c8233a');
  v.face = null;
  face(v, { zf: 22, ex: 3, ey: 11, my: 6 });
  // the gold crown
  v.mb(16, 20, 11, 20, 20, 20, '#ffc84a');
  for (const x of [16, 18, 20]) for (const z of [11, 15, 20]) { v.set(x, 21, z, '#ffc84a'); v.set(31 - x, 21, z, '#ffc84a'); }
  v.set(16, 22, 20, '#ff4d4d', 1); v.set(15, 22, 20, '#ff4d4d', 1);
}
function founderVoxels() {
  if (flagCache) return flagCache;
  const v = new Vox(); buildTurkey(v);
  flagCache = finish(v); flagCache.scheme = '#4a2a14'; flagCache.glow = '#ffc84a';
  return flagCache;
}

// ---- flat pictures for logos and tiles, cached because drawing one takes a moment ----
const iso = require('./isorender');
const picCache = new Map();
function pngFor(model, key, size) {
  const k = key + ':' + size; let b = picCache.get(k);
  if (!b) { b = iso.renderPng(model, { size }); picCache.set(k, b); if (picCache.size > 120) picCache.delete(picCache.keys().next().value); }
  return b;
}
// ---- the soft-lit pictures: drawn once by realistic.js, then kept on disk so a restart never redraws them ----
const real = require('./realistic'), fs = require('fs'), path = require('path'), os = require('os');
const RENDER_VERSION = 'r1';
let cacheDir = null;
function renderDir() {
  if (cacheDir) return cacheDir;
  const base = process.env.DATA_DIR || (fs.existsSync('/data') ? '/data' : os.tmpdir());
  cacheDir = path.join(base, 'render-cache');
  try { fs.mkdirSync(cacheDir, { recursive: true }); } catch (e) { cacheDir = path.join(os.tmpdir(), 'turkeypad-render'); try { fs.mkdirSync(cacheDir, { recursive: true }); } catch (e2) { /* memory only */ } }
  return cacheDir;
}
function cachedFile(species, look, acc, bg, size) {
  return path.join(renderDir(), crypto.createHash('sha1').update([RENDER_VERSION, species, JSON.stringify(look), acc, bg].join('|')).digest('hex').slice(0, 16) + '-' + size + '.png');
}
// returns the finished picture, or null when it is not drawn yet and wait is false
function realPng(species, look, acc, bg, size, wait) {
  const f = cachedFile(species, look, acc, bg, size);
  try { return fs.readFileSync(f); } catch (e) { /* not drawn yet */ }
  if (!wait) return null;
  const b = real.render(species, look, acc, bg, size);
  try { fs.writeFileSync(f, b); } catch (e) { /* keep going without the cache */ }
  return b;
}
const FLAG_BG = '#4a2a14';
// Full size (512) is always the soft-lit picture. Smaller ones use it once drawn, and the cube picture until then.
function png(slot, secret, size) {
  size = size || 512;
  const t = traitsFor(slot, secret), look = SPECIES[t.team][t.species].looks[t.look], bg = BGS[t.team][t.bg];
  return realPng(t.species, look, t.acc, bg, size, size === 512) || pngFor(agentVoxels(slot, secret), 'a' + secret + ':' + slot, size);
}
function founderPng(size) {
  size = size || 512;
  return realPng('turkey', null, 'none', FLAG_BG, size, size === 512) || pngFor(founderVoxels(), 'turkey', size);
}
// draws every picture the site shows, so no visitor has to wait for one (run in a separate process)
function prewarm(total, secret) {
  const sizes = [512, 384, 180, 64];
  for (const sz of sizes) realPng('turkey', null, 'none', FLAG_BG, sz, true);
  for (let i = 0; i < total; i++) {
    const t = traitsFor(i, secret), look = SPECIES[t.team][t.species].looks[t.look], bg = BGS[t.team][t.bg];
    for (const sz of sizes) realPng(t.species, look, t.acc, bg, sz, true);
  }
}

// a pumpkin, as runs of cubes on a 64 x 64 grid, for the locked tiles and the logo
const SHAPE_ON = (x, y) => {
  const dy = (y - 40) * 1.15, inBall = (x - 32) ** 2 + dy * dy <= 22 * 22;
  const inStem = y >= 6 && y <= 16 && Math.abs(x - 32) <= 3;
  return inBall || inStem;
};
function silhouette() {
  const runs = [];
  for (let y = 0; y < 64; y++) { let x = 0; while (x < 64) { if (!SHAPE_ON(x, y)) { x++; continue; } let n = 1; while (x + n < 64 && SHAPE_ON(x + n, y)) n++; runs.push([y, x, n]); x += n; } }
  return runs;
}

module.exports = { prewarm, png, founderPng, silhouette, traitsFor, agentFor, agentVoxels, founderVoxels, ROLES, ABILITIES, SPECIES, W, H, D };
