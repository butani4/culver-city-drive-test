// Street network around the Culver City DMV.
// Frame: u = along Washington Blvd toward NE, v = toward NW, in miles, origin = Washington Blvd & Purdue Ave.
// Segment lengths are fitted to the distances published with the turn-by-turn route lists (see routes.js).
export const MI = 1609.344, MPH = 0.44704, FT = 0.3048;

// n lanes per direction, w lane width, c centre lane/median width, b bike lane, p parking lane
export const PROF = {
  blvd:   { n: 2, w: 3.35, c: 3.4, b: 0,   p: 2.4, rank: 4, zone: 'com', marked: 1, walk: 3.4 },
  venice: { n: 3, w: 3.3,  c: 4.2, b: 1.8, p: 0,   rank: 5, zone: 'com', marked: 1, walk: 3.4, raised: 1 },
  culver: { n: 2, w: 3.35, c: 0,   b: 0,   p: 2.3, rank: 4, zone: 'mix', marked: 1, walk: 2.4 },
  lculver:{ n: 1, w: 3.4,  c: 0,   b: 0,   p: 2.3, rank: 2, zone: 'res', marked: 1, walk: 2.2 },
  coll:   { n: 1, w: 3.4,  c: 3.2, b: 1.6, p: 2.3, rank: 3, zone: 'res', marked: 1, walk: 2.4 },
  coll0:  { n: 1, w: 3.5,  c: 0,   b: 0,   p: 2.3, rank: 3, zone: 'res', marked: 1, walk: 2.4 },
  res:    { n: 1, w: 3.2,  c: 0,   b: 0,   p: 2.2, rank: 1, zone: 'res', marked: 0, walk: 2.0 },
  lot:    { n: 1, w: 4.2,  c: 0,   b: 0,   p: 0,   rank: 0, zone: 'lot', marked: 0, walk: 0 },
  fwy5:   { n: 5, w: 3.6, c: 0, b: 0, p: 0, sr: 3, sl: 1.6, rank: 6, zone: 'fwy', marked: 1, walk: 0 },
  fwy4:   { n: 4, w: 3.6, c: 0, b: 0, p: 0, sr: 3, sl: 1.6, rank: 6, zone: 'fwy', marked: 1, walk: 0 },
  fwy3:   { n: 3, w: 3.6, c: 0, b: 0, p: 0, sr: 2.6, sl: 1.4, rank: 6, zone: 'fwy', marked: 1, walk: 0 },
  fwy2:   { n: 2, w: 3.6, c: 0, b: 0, p: 0, sr: 2.4, sl: 1.2, rank: 6, zone: 'fwy', marked: 1, walk: 0 },
  ramp:   { n: 1, w: 4.2, c: 0, b: 0, p: 0, sr: 1.6, sl: 1.0, rank: 3.5, zone: 'fwy', marked: 1, walk: 0 },
};

export const NODE_DEF = {
  // Washington Blvd
  wW: [-1.15, 0], wCen: [-.90, 0], wIng: [-.50, 0], wCoo: [-.30, 0], wMcL: [-.19, 0], wBer: [-.06, 0], wPur: [0, 0],
  wCor: [.0385, 0], wAlb: [.056, 0], wGlo: [.091, 0], wSaw: [.125, 0], wSep: [.35, 0], wEle: [.87, 0], wE: [1.1, 0],
  // DMV lot
  dPur: [0, -.0245], dCor: [.0385, -.0245],
  // Herbert St
  hCen: [-.872, .10], hIng: [-.50, .10], hCoo: [-.30, .10], hMcL: [-.19, .10], hAlb: [.056, .10], hGlo: [.091, .10],
  // Washington Pl
  pW: [-1.0, .222], pCen: [-.83, .25], pMar: [-.68, .277], pEas: [-.585, .294], pIng: [-.50, .31], pCoo: [-.30, .35], pMcL: [-.19, .37],
  pAlb: [.056, .395], pGlo: [.091, .398], pSaw: [.125, .40], pSep: [.35, .42], pE: [.55, .435],
  // Park Ave / Matteson Ave
  kMar: [-.68, .375], kEas: [-.585, .392], mIng: [-.50, .42], mCoo: [-.30, .445], mMcL: [-.19, .46], mAlb: [.056, .482],
  // Venice Blvd
  vW: [-1.0, .482], vCen: [-.79, .50], vMar: [-.68, .51], vEas: [-.585, .517], vIng: [-.50, .525], vCoo: [-.30, .545], vMcL: [-.19, .555],
  vSaw: [.125, .58], vSep: [.35, .60], vE: [.55, .615],
  cN: [-.765, .64],
  // Culver Blvd ("Little" = north roadway, "Big" = south roadway, bike-path median between)
  lcLin: [.52, -.128], lcSep: [.35, -.129], lcSaw: [.125, -.137], lcCor: [.0385, -.153], lcPur: [0, -.16], lcBer: [-.06, -.176], lcMcL: [-.19, -.221],
  lcCoo: [-.30, -.261], lcIng: [-.505, -.335], lcCen: [-.872, -.468],
  bcE: [1.1, -.15], bcEle: [.87, -.15], bcLin: [.52, -.15], bcSep: [.35, -.151], bcSaw: [.125, -.159], bcBer: [-.06, -.198], bcSla: [-.19, -.243],
  bcIng: [-.507, -.357], bcCen: [-.868, -.490], bcAll: [-1.59, -1.06], bcX: [-1.79, -1.232], bcW: [-1.93, -1.35],
  eN: [.87, .14], eS: [.87, -.32],
  cSho: [-.884, -.41], cMar: [-.86, -.73], cS: [-.852, -.92],
  mdMs: [-.725, -.685], mdCdr: [-.715, -.865], iCdr: [-.525, -.81], iBra: [-.515, -.58], iS: [-.53, -.98],
  sBra: [-.21, -.465], sB: [.10, -1.66], s90W: [.12, -1.985], s90E: [.122, -2.01], sS: [.13, -2.14],
  sA: [.28, -1.66], sAE: [.45, -1.665], sSepN: [.35, .75], sawN: [.125, .72],
  sawR: [.125, -.29], sawS: [.15, -.36],
  alMin: [-1.62, -.575], mOff: [-1.962, -.62], mOn: [-2.004, -.625], mW: [-2.12, -.64],
  // freeway
  f5N: [.235, .72, 7], mg: [.118, -.60, 7], ex: [-.155, -1.66, 7], f5S: [-.33, -2.25, 7],
  iW: [-.50, -1.80, 0], xE: [-1.36, -1.475, 4],
  n5S: [-.30, -2.26, 7], n5N: [.262, .72, 7],
};

export const STREETS = [
  { name: 'Washington Blvd', prof: 'blvd', mph: 35, via: ['wW', 'wCen', 'wIng', 'wCoo', 'wMcL', 'wBer', 'wPur', 'wCor', 'wAlb', 'wGlo', 'wSaw', 'wSep', 'wEle', 'wE'] },
  { name: 'Washington Pl', prof: 'blvd', mph: 35, via: ['pW', 'pCen', 'pMar', 'pEas', 'pIng', 'pCoo', 'pMcL', 'pAlb', 'pGlo', 'pSaw', 'pSep', 'pE'] },
  { name: 'Venice Blvd', prof: 'venice', mph: 35, via: ['vW', 'vCen', 'vMar', 'vEas', 'vIng', 'vCoo', 'vMcL', 'vSaw', 'vSep', 'vE'] },
  { name: 'Centinela Ave', prof: 'blvd', mph: 35, via: ['cN', 'vCen', 'pCen', 'hCen', 'wCen', 'cSho', 'lcCen', 'bcCen', 'cMar', 'cS'] },
  { name: 'Inglewood Blvd', prof: 'coll', mph: 30, via: ['vIng', 'mIng', 'pIng', 'hIng', 'wIng', 'lcIng', 'bcIng', 'iBra', 'iCdr', 'iS'] },
  { name: 'McLaughlin Ave', prof: 'coll0', mph: 30, via: ['vMcL', 'mMcL', 'pMcL', 'hMcL', 'wMcL', 'lcMcL'] },
  { name: 'Coolidge Ave', prof: 'res', mph: 25, via: ['vCoo', 'mCoo', 'pCoo', 'hCoo', 'wCoo', 'lcCoo'] },
  { name: 'Herbert St', prof: 'res', mph: 25, via: ['hCen', 'hIng', 'hCoo', 'hMcL', 'hAlb', 'hGlo'] },
  { name: 'Matteson Ave', prof: 'res', mph: 25, via: ['mIng', 'mCoo', 'mMcL', 'mAlb'] },
  { name: 'Park Ave', prof: 'res', mph: 25, via: ['kMar', 'kEas'] },
  { name: 'Marcasel Ave', prof: 'res', mph: 25, via: ['pMar', 'kMar', 'vMar'] },
  { name: 'East Blvd', prof: 'res', mph: 25, via: ['pEas', 'kEas', 'vEas'] },
  { name: 'Albright Ave', prof: 'res', mph: 25, via: ['wAlb', 'hAlb', 'pAlb', 'mAlb'] },
  { name: 'Globe Ave', prof: 'res', mph: 25, via: ['wGlo', 'hGlo', 'pGlo'] },
  { name: 'Purdue Ave', prof: 'res', mph: 25, via: ['wPur', 'dPur', 'lcPur'] },
  { name: 'Corinth Ave', prof: 'res', mph: 25, via: ['wCor', 'dCor', 'lcCor'] },
  { name: 'DMV lot', prof: 'lot', mph: 10, via: ['dPur', 'dCor'] },
  { name: 'Berryman Ave', prof: 'res', mph: 25, via: ['wBer', 'lcBer', 'bcBer'] },
  { name: 'Sawtelle Blvd', prof: 'coll0', mph: 35, via: ['sawN', 'vSaw', 'pSaw', 'wSaw', 'lcSaw', 'bcSaw', 'sawR', 'sawS'] },
  { name: 'Sepulveda Blvd', prof: 'blvd', mph: 35, via: ['sSepN', 'vSep', 'pSep', 'wSep', 'lcSep', 'bcSep', [.35, -.6], [.33, -1.0], [.285, -1.38], 'sA'] },
  { name: 'Sepulveda Blvd', prof: 'blvd', mph: 35, via: ['sB', 'sA'] },
  { name: '', prof: 'blvd', mph: 35, via: ['sA', 'sAE'] },
  { name: 'Elenda St', prof: 'coll0', mph: 25, via: ['eN', 'wEle', 'bcEle', 'eS'] },
  { name: 'Culver Blvd', prof: 'lculver', mph: 25, via: ['lcLin', 'lcSep', 'lcSaw', 'lcCor', 'lcPur', 'lcBer', 'lcMcL', 'lcCoo', 'lcIng', 'lcCen'] },
  { name: 'Culver Blvd', prof: 'culver', mph: 35, via: ['bcE', 'bcEle', 'bcLin', 'bcSep', 'bcSaw', 'bcBer', 'bcSla', 'bcIng', 'bcCen', [-1.2, -.64], [-1.45, -.885], 'bcAll', 'bcX', 'bcW'] },
  { name: 'Lindblade St', prof: 'lculver', mph: 25, via: ['lcLin', 'bcLin'] },
  { name: 'Slauson Ave', prof: 'coll0', mph: 30, via: ['bcSla', 'sBra', [-.2, -.8], [-.1, -1.15], [.04, -1.45], 'sB'] },
  { name: 'Slauson Ave', prof: 'blvd', mph: 35, via: ['sB', 's90W', 's90E', 'sS'] },
  { name: 'Braddock Dr', prof: 'coll0', mph: 25, via: ['iBra', 'sBra'] },
  { name: 'Culver Dr', prof: 'res', mph: 25, via: ['iCdr', 'mdCdr'] },
  { name: 'Marshall Dr', prof: 'res', mph: 25, via: ['mdMs', 'mdCdr'] },
  { name: 'Marshall St', prof: 'res', mph: 25, via: ['cMar', 'mdMs'] },
  { name: 'Short Ave', prof: 'coll0', mph: 30, via: ['cSho', [-1.25, -.49], 'alMin'] },
  { name: 'Mindanao Way', prof: 'blvd', mph: 35, via: ['alMin', 'mOff', 'mOn', 'mW'] },
  { name: 'Alla Rd', prof: 'coll0', mph: 30, via: ['alMin', [-1.605, -.8], 'bcAll'] },
  // freeway carriageways (one-way, in travel order)
  { name: 'I-405 South', prof: 'fwy4', mph: 65, one: 1, deco: 1, via: ['f5N', [.235, .1, 7], [.215, -.2, 7], [.17, -.4, 7], 'mg'] },
  { name: 'I-405 South', prof: 'fwy5', mph: 65, one: 1, via: ['mg', [.07, -.75, 7], [-.0, -1.05, 7], [-.08, -1.4, 7], 'ex'] },
  { name: 'I-405 South', prof: 'fwy4', mph: 65, one: 1, deco: 1, via: ['ex', [-.21, -1.85, 7], 'f5S'] },
  { name: 'I-405 North', prof: 'fwy4', mph: 65, one: 1, deco: 1, via: ['n5S', [-.178, -1.84, 7], [-.05, -1.39, 7], [.03, -1.04, 7], [.1, -.74, 7], [.148, -.585, 7], [.199, -.39, 7], [.243, -.2, 7], [.262, .1, 7], 'n5N'] },
  { name: 'I-405 South on-ramp', prof: 'ramp', mph: 40, one: 1, via: ['sawR', [.112, -.36, 1.5], [.105, -.47, 6], 'mg'] },
  { name: 'CA-90 West connector', prof: 'ramp', mph: 45, one: 1, via: ['ex', [-.21, -1.745, 5], [-.33, -1.79, .6], 'iW'] },
  { name: 'CA-90 West', prof: 'fwy2', mph: 55, one: 1, deco: 1, via: ['s90W', [-.15, -1.925], 'iW'] },
  { name: 'CA-90 West', prof: 'fwy3', mph: 55, one: 1, via: ['iW', [-1.0, -1.60, 0], [-1.35, -1.44, 4], [-1.53, -1.32, 7], [-1.73, -1.11, 7], [-1.86, -.90, 4], [-1.94, -.74, 0], 'mOff'] },
  { name: 'CA-90 East', prof: 'fwy2', mph: 55, one: 1, via: ['mOn', [-1.975, -.75, 0], [-1.885, -.92, 4], [-1.75, -1.135, 7], [-1.55, -1.345, 7], 'xE'] },
  { name: 'CA-90 East on-ramp', prof: 'ramp', mph: 40, one: 1, via: ['bcX', [-1.725, -1.315, 1], [-1.63, -1.375, 3.5], [-1.50, -1.43, 5.5], 'xE'] },
  { name: 'CA-90 East', prof: 'fwy3', mph: 55, one: 1, via: ['xE', [-1.0, -1.625, 0], [-.5, -1.825, 0], [-.15, -1.95, 0], 's90E'] },
];

const SIGNALS = ['wCen', 'wIng', 'wMcL', 'wSaw', 'wSep', 'wEle', 'pCen', 'pIng', 'pMcL', 'pSaw', 'pSep', 'vCen', 'vIng', 'vMcL', 'vSaw', 'vSep',
  'bcEle', 'bcSep', 'bcSaw', 'bcIng', 'bcCen', 'lcIng', 'lcCen', 'lcSep', 'lcSaw', 'bcAll', 'bcX', 'sB', 'sA', 's90W', 's90E', 'mOff', 'mOn', 'cSho', 'iBra'];
const FREE = ['mg', 'ex', 'iW', 'xE'];
const ALLSTOP = ['kMar', 'kEas', 'mMcL', 'hMcL', 'mdMs', 'mdCdr', 'alMin', 'lcBer', 'mCoo'];
// Washington Pl is posted 25 from Centinela until the next light, then 35 (route source note)
const SPEED = { 'pCen-pMar': 25, 'pMar-pEas': 25, 'pEas-pIng': 25, 'sawR-sawS': 25 };
// No right on red, weekdays 7:30-10:00 and 13:30-16:30 (route source note). Key: node:approach edge's far node
export const NO_RED_TURN = { 'wEle:wSep': 'right' };

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

function smoothStreet(defs) {
  // centripetal Catmull-Rom through all points; returns samples and index of every control point
  const P = defs.map(d => ({ x: d[0] * MI, z: -d[1] * MI, y: d[2] || 0 }));
  const out = [], idx = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p1 = P[i], p2 = P[i + 1];
    const ext = (a, b) => ({ x: 2 * a.x - b.x, z: 2 * a.z - b.z, y: a.y });
    const p0 = P[i - 1] || ext(p1, p2), p3 = P[i + 2] || ext(p2, p1);
    const d = (a, b) => Math.max(1e-3, Math.sqrt(Math.hypot(a.x - b.x, a.z - b.z)));
    const t0 = 0, t1 = d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
    const L = Math.hypot(p2.x - p1.x, p2.z - p1.z), N = Math.max(2, Math.ceil(L / 5));
    idx.push(out.length);
    for (let k = 0; k < N; k++) {
      const t = t1 + (t2 - t1) * k / N, o = {};
      for (const c of ['x', 'z']) {
        const A1 = (t1 - t) / (t1 - t0) * p0[c] + (t - t0) / (t1 - t0) * p1[c];
        const A2 = (t2 - t) / (t2 - t1) * p1[c] + (t - t1) / (t2 - t1) * p2[c];
        const A3 = (t3 - t) / (t3 - t2) * p2[c] + (t - t2) / (t3 - t2) * p3[c];
        const B1 = (t2 - t) / (t2 - t0) * A1 + (t - t0) / (t2 - t0) * A2;
        const B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3;
        o[c] = (t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2;
      }
      const f = k / N, sm = f * f * (3 - 2 * f);
      o.y = p1.y + (p2.y - p1.y) * sm;
      out.push(o);
    }
  }
  idx.push(out.length); out.push({ ...P[P.length - 1] });
  return { out, idx };
}

export class Edge {
  constructor(o) {
    Object.assign(this, o);
    const c = [0];
    for (let i = 1; i < this.pts.length; i++) c.push(c[i - 1] + Math.hypot(this.pts[i].x - this.pts[i - 1].x, this.pts[i].z - this.pts[i - 1].z));
    this.cum = c; this.len = c[c.length - 1];
    const p = this.prof;
    if (this.one) { this.hr = p.n * p.w / 2 + p.sr; this.hl = p.n * p.w / 2 + p.sl; }
    else this.hr = this.hl = p.c / 2 + p.n * p.w + p.b + p.p;
    this.trimA = this.trimB = 0;
    let a = 1e9, b = -1e9, c2 = 1e9, d = -1e9;
    for (const q of this.pts) { a = Math.min(a, q.x); b = Math.max(b, q.x); c2 = Math.min(c2, q.z); d = Math.max(d, q.z); }
    this.box = [a - 30, b + 30, c2 - 30, d + 30];
  }
  seg(s) { const c = this.cum; let lo = 0, hi = c.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (c[m] <= s) lo = m; else hi = m - 1; } return lo; }
  at(s) {
    s = clamp(s, 0, this.len); const i = this.seg(s), a = this.pts[i], b = this.pts[i + 1], L = this.cum[i + 1] - this.cum[i] || 1, f = (s - this.cum[i]) / L;
    // blend tangents so headings are continuous along curves
    const tan = (j) => { const k = clamp(j, 0, this.pts.length - 2), p = this.pts[k], q = this.pts[k + 1], l = Math.hypot(q.x - p.x, q.z - p.z) || 1; return [(q.x - p.x) / l, (q.z - p.z) / l]; };
    const t0 = tan(i), tn = f < .5 ? tan(i - 1) : tan(i + 1), g = Math.abs(f - .5);
    let dx = t0[0] * (1 - g) + tn[0] * g, dz = t0[1] * (1 - g) + tn[1] * g; const l = Math.hypot(dx, dz); dx /= l; dz /= l;
    return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, y: a.y + (b.y - a.y) * f, dx, dz };
  }
  // position with lateral offset to the right of travel direction dir (+1: a->b)
  pos(s, dir, off) { const p = this.at(s), dx = p.dx * dir, dz = p.dz * dir; return { x: p.x - dz * off, z: p.z + dx * off, y: p.y, dx, dz }; }
  project(x, z, hint) {
    let best = 1e18, bs = 0, bl = 0, i0 = 0, i1 = this.pts.length - 2;
    if (hint != null) { const k = this.seg(clamp(hint, 0, this.len)); i0 = Math.max(0, k - 6); i1 = Math.min(i1, k + 6); }
    for (let i = i0; i <= i1; i++) {
      const a = this.pts[i], b = this.pts[i + 1], L = this.cum[i + 1] - this.cum[i] || 1, ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
      let t = (x - a.x) * ux + (z - a.z) * uz; const tc = clamp(t, 0, L);
      const px = a.x + ux * tc, pz = a.z + uz * tc, d = (x - px) ** 2 + (z - pz) ** 2;
      if (d < best) { best = d; const ext = (i === 0 && t < 0) || (i === this.pts.length - 2 && t > L); bs = this.cum[i] + (ext ? t : tc); bl = (x - px) * -uz + (z - pz) * ux; if (ext) bl = (x - a.x) * -uz + (z - a.z) * ux; }
    }
    return { s: bs, lat: bl, d: Math.sqrt(best) }; // lat: + = right of a->b
  }
  other(n) { return n === this.a ? this.b : this.a; }
  dirFrom(n) { return this.a === n ? 1 : -1; }
  // lane k counted from the left; -1 = centre turn lane
  off(k) { const p = this.prof; return this.one ? -p.n * p.w / 2 + p.w * (k + .5) : k < 0 ? 0 : p.c / 2 + p.w * (k + .5); }
  offF(k) { const a = Math.floor(k), f = k - a; return f < 1e-6 ? this.off(a) : this.off(a) * (1 - f) + this.off(a + 1) * f; }
  trimAt(n) { return n === this.a ? this.trimA : this.trimB; }
  stopAt(n) { return n === this.a ? this.stopA : this.stopB; } // distance of limit line from node end
}

export function buildMap() {
  const nodes = {}, edges = [];
  for (const id in NODE_DEF) { const d = NODE_DEF[id]; nodes[id] = { id, x: d[0] * MI, z: -d[1] * MI, y: d[2] || 0, edges: [], free: FREE.includes(id) }; }
  STREETS.forEach((st, si) => {
    const defs = st.via.map(v => typeof v === 'string' ? NODE_DEF[v] : v);
    const { out, idx } = smoothStreet(defs);
    let prev = -1;
    st.via.forEach((v, i) => {
      if (typeof v !== 'string') return;
      if (prev >= 0) {
        const a = st.via[prev], b = v, key = a + '-' + b;
        const e = new Edge({ id: edges.length, key, street: si, name: st.name, prof: PROF[st.prof], pn: st.prof, mph: SPEED[key] || st.mph, one: !!st.one, deco: !!st.deco, a: nodes[a], b: nodes[b], pts: out.slice(idx[prev], idx[i] + 1) });
        edges.push(e); nodes[a].edges.push(e); nodes[b].edges.push(e);
      }
      prev = i;
    });
  });
  for (const id of FREE) { // ramps join beside the outside lane instead of through the node centre
    const n = nodes[id], r = n.edges.find(e => e.pn === 'ramp'), m = n.edges.filter(e => e !== r).reduce((a, b) => b.prof.n > a.prof.n ? b : a), end = r.b === n, off = m.off(m.prof.n - 1);
    const L = r.len, P = r.pts.map((p, i) => { const s = end ? L - r.cum[i] : r.cum[i], q = r.at(r.cum[i]), f = Math.max(0, Math.min(1, 1 - (s - 50) / Math.min(150, L * .6))), k = off * f * f * (3 - 2 * f); return { x: p.x - q.dz * k, z: p.z + q.dx * k, y: p.y }; });
    const ne = new Edge({ id: r.id, key: r.key, street: r.street, name: r.name, prof: r.prof, pn: r.pn, mph: r.mph, one: r.one, deco: r.deco, a: r.a, b: r.b, pts: P }); edges[r.id] = ne; for (const q of [r.a, r.b]) q.edges[q.edges.indexOf(r)] = ne;
  }
  for (const id in nodes) {
    const n = nodes[id];
    n.arms = n.edges.map(e => { const out = e.a === n, p = e.at(out ? 12 : e.len - 12); let dx = p.x - n.x, dz = p.z - n.z; const l = Math.hypot(dx, dz); return { e, dx: dx / l, dz: dz / l, ang: Math.atan2(dz, dx) }; }).sort((a, b) => a.ang - b.ang);
    n.dead = n.arms.length === 1;
    const top = Math.max(...n.edges.map(e => e.prof.rank));
    n.ctl = n.dead || n.free ? 'none' : SIGNALS.includes(id) ? 'signal' : ALLSTOP.includes(id) ? 'all' : 'minor';
    const set = (e, t) => { if (e.a === n) e.trimA = Math.max(e.trimA, t); else e.trimB = Math.max(e.trimB, t); };
    if (n.free) { for (const a of n.arms) set(a.e, 45); }
    else if (!n.dead) for (let i = 0; i < n.arms.length; i++) for (let j = 0; j < n.arms.length; j++) {
      if (i === j) continue; const A = n.arms[i], B = n.arms[j];
      const cos = A.dx * B.dx + A.dz * B.dz, th = Math.acos(clamp(cos, -1, 1)); if (th > 2.75) continue;
      const r = Math.min(A.e.prof.rank, B.e.prof.rank) >= 3 ? 6.5 : B.e.prof.rank === 0 || A.e.prof.rank === 0 ? 4 : 5;
      set(A.e, Math.min(34, (B.e.hr + A.e.hr * Math.abs(cos)) / Math.max(.35, Math.sin(th)) + r));
    }
    n.green = new Map();
    if (n.ctl === 'signal') {
      // two-phase: arms aligned with the reference street = group 0
      const ref = n.arms.reduce((a, b) => b.e.prof.rank > a.e.prof.rank ? b : a);
      const g = new Map(n.arms.map(a => [a.e, Math.abs(a.dx * ref.dx + a.dz * ref.dz) > .75 ? 0 : 1]));
      n.arms.forEach(a => n.green.set(a.e, [g.get(a.e), g.get(a.e)])); n.phaseOff = (n.x * .013 + n.z * .021) % 45; n.ph = [19, 13]; n.red = 2;
    }
    // minor: pick the through pair (highest rank, most collinear); everything else stops
    n.stops = new Set();
    if (n.ctl === 'all') n.edges.forEach(e => n.stops.add(e));
    if (n.ctl === 'minor') {
      let best = -9, pair = [];
      for (let i = 0; i < n.arms.length; i++) for (let j = i + 1; j < n.arms.length; j++) { const A = n.arms[i], B = n.arms[j], sc = A.e.prof.rank + B.e.prof.rank - (A.dx * B.dx + A.dz * B.dz); if (sc > best) { best = sc; pair = [A.e, B.e]; } }
      n.edges.forEach(e => { if (!pair.includes(e)) n.stops.add(e); });
    }
  }
  for (const e of edges) {
    const room = e.len - 3; if (e.trimA + e.trimB > room) { const k = room / (e.trimA + e.trimB); e.trimA *= k; e.trimB *= k; }
    e.use = e.len - e.trimA - e.trimB;
    for (const [n, K] of [[e.a, 'A'], [e.b, 'B']]) {
      const ctl = n.ctl === 'signal' || n.stops.has(e), xw = ctl && e.use > 14 && (n.ctl === 'signal' || e.prof.rank >= 2);
      e['xw' + K] = xw && e.prof.walk > 0; e['link' + K] = e.len < 45 && e.prof.rank > 0 && e.a.ctl === 'signal' && e.b.ctl === 'signal';
      e['stop' + K] = e['trim' + K] + (e['xw' + K] ? 4.6 : ctl ? Math.min(1.2, e.use * .1) : 0);
    }
  }
  for (const e of edges) if (e.linkA) { // both halves of a split crossing run on one three-phase controller
    e.b.phaseOff = e.a.phaseOff; [e.a, e.b].forEach((n, i) => {
      n.ph = [14, 16, 10]; n.red = 3.6; const L = n.arms.find(a => a.e === e), own = i ? 2 : 0;
      n.arms.forEach(a => n.green.set(a.e, a === L ? (i ? [0, 1] : [1, 2]) : Math.abs(a.dx * L.dx + a.dz * L.dz) > .7 ? [1, 1] : [own, own]));
    });
  }
  for (const id in nodes) { // kerb-return polygon for each intersection
    const n = nodes[id]; n.poly = null; n.corners = []; if (n.free) continue;
    const A = n.arms, poly = [];
    const end = (e) => { const o = e.a === n, t = o ? e.trimA : e.trimB; return { p: e.pos(o ? t : e.len - t, o ? 1 : -1, 0), r: o ? e.hr : e.hl, l: o ? e.hl : e.hr }; };
    const pt = (E, o) => ({ x: E.p.x - E.p.dz * o, z: E.p.z + E.p.dx * o, y: E.p.y });
    for (let i = 0; i < A.length; i++) {
      const a = end(A[i].e), b = end(A[(i + 1) % A.length].e), R = pt(a, a.r), L = pt(b, -b.l);
      if (A.length === 1) { poly.push(R, L); break; }
      const den = a.p.dx * b.p.dz - a.p.dz * b.p.dx, cv = [R];
      if (Math.abs(den) > .25) { // intersection of the two kerb lines is the control point
        const t = ((L.x - R.x) * b.p.dz - (L.z - R.z) * b.p.dx) / den, cx = R.x + a.p.dx * t, cz = R.z + a.p.dz * t;
        if (t < 0.5 && Math.hypot(cx - n.x, cz - n.z) < 60) for (let k = 1; k < 8; k++) { const f = k / 8, g = 1 - f; cv.push({ x: g * g * R.x + 2 * g * f * cx + f * f * L.x, z: g * g * R.z + 2 * g * f * cz + f * f * L.z, y: R.y }); }
      }
      cv.push(L); n.corners.push({ pts: cv, wa: A[i].e.prof.walk, wb: A[(i + 1) % A.length].e.prof.walk }); poly.push(...cv);
    }
    n.poly = poly;
  }
  const map = { nodes, edges };
  map.control = (n, e) => {
    if (n.dead || n.free) return 'none';
    if (n.ctl === 'signal') return 'signal';
    return n.stops.has(e) ? (n.ctl === 'all' ? 'all' : 'stop') : 'free';
  };
  map.light = (n, e, t) => {
    const Y = 3.8, R = n.red, ph = n.ph, [i, j] = n.green.get(e); let C = 0; const st = ph.map(g => { const q = C; C += g + Y + R; return q; });
    if (e.linkA) t -= 2.5; // far half of a split crossing clears a little later
    const G = st[j] + ph[j] - st[i], q = (((t + n.phaseOff - st[i]) % C) + C) % C;
    return q < G ? { c: 'g', left: G - q } : q < G + Y ? { c: 'y', left: G + Y - q } : { c: 'r', left: C - q };
  };
  // outgoing options from a node arriving on edge e
  map.exits = (n, e) => n.edges.filter(f => f !== e && (!f.one || f.a === n)).filter(f => !n.free || map.laneMap(n, e, f));
  // lane mapping across freeway merges/diverges: returns in-lane -> out-lane or null
  map.laneMap = (n, e, f) => {
    const ni = e.prof.n, no = f.prof.n;
    if (e.pn === 'ramp' && f.pn !== 'ramp') return k => no - 1;
    if (f.pn === 'ramp') return k => k === ni - 1 ? 0 : null;
    return k => k < no ? k : null;
  };
  map.turn = (e, n, f) => {
    if (n.free) return f.pn === 'ramp' ? 'exit' : e.pn === 'ramp' ? 'merge' : 'straight';
    const p = e.pos(n === e.a ? e.trimA : e.len - e.trimB, -e.dirFrom(n), 0), q = f.pos(n === f.a ? f.trimA : f.len - f.trimB, f.dirFrom(n), 0);
    const cr = p.dx * q.dz - p.dz * q.dx, dt = p.dx * q.dx + p.dz * q.dz, a = Math.atan2(cr, dt) * 57.3;
    return a > 32 ? 'right' : a < -32 ? 'left' : 'straight';
  };
  map.find = key => edges.find(e => e.key === key);
  return map;
}
