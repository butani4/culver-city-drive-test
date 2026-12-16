import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const col = (g, c) => { const C = new T.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; } g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; };
const clean = g => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); if (q.attributes.uv1) q.deleteAttribute('uv1'); return q; };
export const merge = list => mergeGeometries(list.map(clean), false);
export const box = (w, h, d, x, y, z, c, ry = 0, rz = 0) => { const g = new T.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); return c != null ? col(g, c) : g; };
const cyl = (r, r2, h, x, y, z, c, seg = 12, ax) => { const g = new T.CylinderGeometry(r, r2, h, seg); if (ax === 'z') g.rotateX(Math.PI / 2); if (ax === 'x') g.rotateZ(Math.PI / 2); g.translate(x, y, z); return col(g, c); };
function prism(b, t, c) { // b,t: 4 corners [x,y,z]; counter-clockwise from above
  const v = [...b, ...t], f = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]], p = []; for (const q of f) for (const i of [q[0], q[1], q[2], q[0], q[2], q[3]]) p.push(...v[i]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return c != null ? col(g, c) : g;
}
// x forward, y up, z right
const CAR = [
  { L: 4.7, sil: [[-2.3, .34], [-2.34, .62], [-2.26, .93], [-1.5, 1.0], [.85, .96], [1.85, .84], [2.28, .68], [2.34, .42], [2.28, .26], [-2.2, .24]], gh: [-1.75, 1.0, -.95, .28], top: 1.43, wb: [1.42, -1.38] },
  { L: 4.6, sil: [[-2.2, .36], [-2.26, .8], [-2.18, 1.08], [-1.5, 1.12], [1.0, 1.08], [1.9, .98], [2.24, .8], [2.28, .44], [2.2, .32], [-2.1, .3]], gh: [-2.1, 1.12, -1.75, .3], top: 1.68, wb: [1.36, -1.34], suv: 1 },
  { L: 4.5, sil: [[-2.2, .34], [-2.26, .74], [-2.16, 1.02], [-1.6, 1.04], [1.0, .95], [1.8, .8], [2.2, .62], [2.24, .4], [2.18, .26], [-2.1, .24]], gh: [-2.05, 1.25, -.75, .15], top: 1.46, wb: [1.38, -1.34] },
  { L: 5.0, sil: [[-2.5, .46], [-2.52, .92], [-2.48, 1.08], [-.75, 1.1], [1.15, 1.1], [2.1, 1.02], [2.42, .86], [2.46, .5], [2.4, .38], [-2.4, .38]], gh: [-.8, 1.2, -.62, .42], top: 1.8, wb: [1.5, -1.5], truck: 1 },
];
export function carGeo(k) {
  const d = CAR[k], s = new T.Shape(); d.sil.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath();
  const ex = new T.ExtrudeGeometry(s, { depth: 1.62, bevelEnabled: true, bevelThickness: .09, bevelSize: .07, bevelSegments: 3, steps: 1 }); ex.translate(0, 0, -.81);
  const [x0, x1, x2, x3] = d.gh, belt = d.suv || d.truck ? 1.1 : .98, t = d.top, wb = .8, wt = .62;
  const glass = prism([[x0, belt, wb], [x1, belt, wb], [x1, belt, -wb], [x0, belt, -wb]], [[x2, t, wt], [x3, t, wt], [x3, t, -wt], [x2, t, -wt]], '#10161c');
  const roof = box(x3 - x2 + .1, .06, wt * 2 + .07, (x2 + x3) / 2, t + .01, 0);
  const pil = []; for (const z of [1, -1]) { const A = (xa, xb, w) => prism([[xa - w, belt, z * (wb + .012)], [xa + w, belt, z * (wb + .012)], [xa + w, belt, z * (wb - .04)], [xa - w, belt, z * (wb - .04)]].sort((p, q) => 0), [[xb - w, t, z * (wt + .012)], [xb + w, t, z * (wt + .012)], [xb + w, t, z * (wt - .04)], [xb - w, t, z * (wt - .04)]]); const g1 = A(x0 + .06, x2 + .05, .06), g2 = A(x1 - .05, x3 - .03, .045), g3 = A((x0 + x1) / 2 - .05, (x2 + x3) / 2 - .05, .045); pil.push(g1, g2, g3); }
  const strip = g => { g.deleteAttribute('color'); return g; };
  const body = merge([ex, roof, ...pil.map(strip), box(.16, .12, .18, x1 - .28, belt + .1, .95), box(.16, .12, .18, x1 - .28, belt + .1, -.95)].map(g => { if (g.attributes.color) g.deleteAttribute('color'); return g; })); body.computeVertexNormals();
  const tr = [glass], f = d.sil.reduce((a, p) => Math.max(a, p[0]), 0), r = -d.sil.reduce((a, p) => Math.min(a, p[0]), 0), hy = d.suv || d.truck ? .84 : .68;
  for (const wx of d.wb) for (const z of [1, -1]) { tr.push(cyl(.34, .34, .24, wx, .34, z * .8, '#0d0d0e', 18, 'z'), cyl(.215, .215, .26, wx, .34, z * .8, '#9aa0a6', 12, 'z'), cyl(.4, .4, .06, wx, .36, z * .9 * .985, '#15161a', 18, 'z')); }
  for (const z of [1, -1]) { tr.push(box(.1, .13, .42, f - .06, hy, z * .62, '#f3f6f8'), box(.08, .16, .3, -r + .03, hy + .12, z * .68, '#7d0e12')); }
  tr.push(box(.06, .14, .9, f + .03, .42, 0, '#1a1c20'), box(.04, .13, .32, -r - .02, .6, 0, '#e8e6da'), box(.04, .13, .32, f + .08, .42, 0, '#e8e6da'));
  if (d.truck) tr.push(box(1.55, .05, 1.4, -1.65, 1.13, 0, '#1c1d20'));
  return { body, trim: merge(tr), L: d.L, f, r, hy };
}
export const CAR_COLORS = ['#e9eaec', '#d9dbde', '#16181b', '#2a2d31', '#8d9298', '#b4b9be', '#f4f4f2', '#1f3350', '#7c1a1e', '#5a6a5e', '#33475c', '#c9c2b4', '#0f1113', '#a8332c'];

export function houseGeo(v) { // unit footprint facing +z (street side); returns walls / roof / detail
  const W = [], R = [], D = []; const win = (x, y, z, w, h, ry = 0) => { D.push(box(w + .18, h + .18, .08, x, y, z, '#f1efe9', ry), box(w, h, .12, x, y, z, '#2b3a46', ry)); };
  const hip = (w, d, y, h, x = 0, z = 0) => { const o = .55, a = [[-w / 2 - o, y, d / 2 + o], [w / 2 + o, y, d / 2 + o], [w / 2 + o, y, -d / 2 - o], [-w / 2 - o, y, -d / 2 - o]].map(p => [p[0] + x, p[1], p[2] + z]), r = Math.max(.4, Math.abs(w - d) / 2); const t = w >= d ? [[-r, y + h, .05], [r, y + h, .05], [r, y + h, -.05], [-r, y + h, -.05]] : [[-.05, y + h, r], [.05, y + h, r], [.05, y + h, -r], [-.05, y + h, -r]]; R.push(prism(a, t.map(p => [p[0] + x, p[1], p[2] + z]))); R.push(box(w + 2 * o, .14, d + 2 * o, x, y, z)); };
  const gable = (w, d, y, h, x, z) => { const o = .4, p = [], a = [x - w / 2 - o, x + w / 2 + o], zf = z + d / 2 + o, zb = z - d / 2 - o; const q = (A, B, C, E) => p.push(...A, ...B, ...C, ...A, ...C, ...E); q([a[0], y, zf], [x, y + h, zf], [x, y + h, zb], [a[0], y, zb]); q([x, y + h, zf], [a[1], y, zf], [a[1], y, zb], [x, y + h, zb]); const g = new T.BufferGeometry(); const q2 = []; for (let i = 0; i < p.length; i += 9) q2.push(p[i], p[i + 1], p[i + 2], p[i + 6], p[i + 7], p[i + 8], p[i + 3], p[i + 4], p[i + 5]); g.setAttribute('position', new T.Float32BufferAttribute([...p, ...q2], 3)); g.computeVertexNormals(); R.push(g); const t = [x - w / 2, y, z + d / 2, x + w / 2, y, z + d / 2, x, y + h * .86, z + d / 2]; const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.Float32BufferAttribute(t, 3)); g2.computeVertexNormals(); W.push(g2); };
  if (v === 0) { W.push(box(11, 3, 9, 0, 1.5, 0), box(4.4, 3, 2.4, -2.9, 1.5, 5.6)); hip(11, 9, 3, 1.7); gable(4.4, 2.6, 3, 1.15, -2.9, 5.6); win(-2.9, 1.55, 6.83, 2.1, 1.3); win(3.6, 1.6, 4.53, 1.8, 1.2); D.push(box(1.05, 2.1, .1, .6, 1.05, 4.54, '#6b3b2a'), box(2.6, .16, 1.6, .9, .1, 5.2, '#b8b2a6')); }
  if (v === 1) { W.push(box(10, 3.1, 9, 0, 1.55, 0)); gable(10, 9, 3.1, 1.9, 0, 0); R.push(box(5.4, .16, 2.4, -1.6, 2.75, 5.6)); D.push(box(.2, 2.7, .2, -4.1, 1.35, 6.6, '#f3f1ea'), box(.2, 2.7, .2, .9, 1.35, 6.6, '#f3f1ea'), box(5.4, .25, 2.4, -1.6, .14, 5.6, '#aaa398'), box(1, 2.1, .1, -1.4, 1.2, 4.54, '#27424b')); win(-3.4, 1.6, 4.53, 1.5, 1.2); win(3, 1.6, 4.53, 2.3, 1.25); }
  if (v === 2) { W.push(box(10.5, 6.2, 10, 0, 3.1, 0), box(5, 3.1, 2, 2.4, 1.55, 5.9)); R.push(box(10.9, .3, 10.4, 0, 6.3, 0), box(5.3, .22, 2.3, 2.4, 3.2, 5.9)); D.push(box(4, 2.3, .1, 2.4, 1.2, 6.94, '#3b3f42'), box(1.1, 2.3, .1, -1.6, 1.2, 5.04, '#8a5a34'), box(3.2, 2.6, .1, -3.2, 4.6, 5.04, '#7a5232')); win(2.4, 4.7, 5.04, 3.4, 1.5); win(-3.2, 4.6, 5.1, 1.6, 1.4); win(-3.6, 1.6, 5.04, 1.8, 1.3); }
  if (v === 3) { W.push(box(16, 3.6, 16, 0, 4.9, 0), box(15.2, 3.1, 11, 0, 1.55, -2.4), box(16, 2.6, 16, 0, 7.9, 0)); R.push(box(16.4, .35, 16.4, 0, 9.3, 0)); for (const x of [-7.6, -2.6, 2.6, 7.6]) D.push(box(.22, 3.1, .22, x, 1.55, 7.7, '#e8e4da')); for (const x of [-5.2, 0, 5.2]) { win(x, 4.9, 8.03, 2.6, 1.3); win(x, 7.8, 8.03, 2.6, 1.3); } D.push(box(6, .5, .1, 0, 6.3, 8.06, '#c96f3b')); }
  return { walls: merge(W), roof: merge(R.map(g => { if (g.attributes.color) g.deleteAttribute('color'); return g; })), det: merge(D) };
}
export function palmGeo() {
  const P = [], tr = []; const H = 1; for (let i = 0; i < 4; i++) tr.push(cyl(.17 - i * .015, .2 - i * .015, 4, Math.sin(i * .5) * .08, 2 + i * 4, 0, i % 2 ? '#7b6a55' : '#85735d', 7)); tr.push(cyl(.34, .24, 1.3, .08, 15.5, 0, '#8e7347', 8));
  for (let i = 0; i < 26; i++) { const a = i * 2.399, el = .95 - (i / 26) * 1.75, L = 2.0 + (i % 3) * .25, w = .36, ca = Math.cos(a), sa = Math.sin(a), pt = (t, s) => { const r = L * t * Math.cos(el * (1 - t * .5)), y = 16.1 + L * t * Math.sin(el) - t * t * .9; return [.08 + ca * r - sa * s, y, sa * r + ca * s]; }; const q = []; for (const [t0, t1, w0, w1] of [[0, .45, .08, w], [.45, 1, w, .06]]) { const A = pt(t0, -w0), B = pt(t0, w0), C = pt(t1, w1), E = pt(t1, -w1); q.push(...A, ...B, ...C, ...A, ...C, ...E, ...A, ...C, ...B, ...A, ...E, ...C); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(q, 3)); g.computeVertexNormals(); P.push(col(g, i > 19 ? '#8a7a4c' : i % 2 ? '#5f7a3e' : '#6d8a48')); }
  return merge([...tr, ...P]);
}
export function treeGeo(k) {
  const L = []; const blob = (r, x, y, z, s) => { const g = new T.IcosahedronGeometry(r, 3), p = g.attributes.position, nn = []; for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getX(i), p.getY(i), p.getZ(i)); nn.push(p.getX(i) / l, p.getY(i) / l, p.getZ(i) / l); const n = 1 + .16 * Math.sin(p.getX(i) / r * 4.2 + s) * Math.cos(p.getY(i) / r * 3.6 + s * 2) + .08 * Math.sin(p.getZ(i) / r * 6 + s); p.setXYZ(i, p.getX(i) * n, p.getY(i) * n * .8, p.getZ(i) * n); } g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.translate(x, y, z); const c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const v = .5 + .14 * Math.sin(p.getX(i) * 9 + p.getY(i) * 11) * Math.sin(p.getZ(i) * 10 + s) + .42 * Math.max(0, Math.min(1, (p.getY(i) - y) / r * .6 + .5)); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = v; } g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; };
  if (k === 0) L.push(blob(2.1, 0, 5.2, 0, 1), blob(1.6, 1.3, 4.5, .6, 2), blob(1.5, -1.2, 4.7, -.5, 3), blob(1.4, .1, 4.3, -1.3, 5)); else L.push(blob(1.3, 0, 3.6, 0, 4), blob(1.0, .6, 3.1, .5, 7), blob(.95, -.6, 3.2, -.3, 9));
  return { crown: merge(L), trunk: merge([cyl(.13, .2, k ? 2.8 : 3.8, 0, k ? 1.4 : 1.9, 0, '#6d5a48', 7)]) };
}
export { cyl, col, prism };
