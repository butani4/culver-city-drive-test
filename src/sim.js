import { MPH, MI, FT, NO_RED_TURN } from './map.js';
import { expand, buildPlan, reroute, bez, endNode, startNode } from './routes.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), hyp = Math.hypot;
export const angd = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const inPoly = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].z > z) !== (P[j].z > z) && x < (P[j].x - P[i].x) * (z - P[i].z) / (P[j].z - P[i].z) + P[i].x) c = !c; return c; };

export function buildParking(map, skip) {
  const R = rng(77), list = [];
  for (const e of map.edges) {
    e.parked = { 1: [], '-1': [] }; const p = e.prof; if (!p.p || e.one) continue;
    for (const dir of [1, -1]) {
      if (skip.has(e.key)) { R(); continue; }
      const lo = (dir > 0 ? e.stopA : e.stopB) + 16, hi = e.len - (dir > 0 ? e.stopB : e.stopA) - 24; const dens = p.zone === 'com' ? .42 : .5;
      for (let s = lo; s < hi; s += 6.6) if (R() < dens) { const c = e.pos(dir > 0 ? s : e.len - s, dir, e.hr - 1.08 - R() * .1); const o = { x: c.x, z: c.z, y: c.y, h: Math.atan2(c.dz, c.dx) + (R() - .5) * .03, kind: R() * 4 | 0, tint: R(), s: dir > 0 ? s : e.len - s, L: 4.6, parked: 1, v: 0 }; e.parked[dir].push(o); list.push(o); }
    }
  }
  return list;
}

// ---------------------------------------------------------------- player car
export class Car {
  constructor() { Object.assign(this, { x: 0, z: 0, y: 0, h: 0, v: 0, a: 0, steer: 0, gear: 'D', sig: 0, sigT: 0, look: 0, lookT: 0, back: false, L: 4.7, W: 1.85, gas: 0, brake: 0, player: 1, pitch: 0, lights: false, hazard: false, turned: 0, latA: 0 }); }
  front(d = 2.35) { return { x: this.x + Math.cos(this.h) * d, z: this.z + Math.sin(this.h) * d }; }
  step(dt, c) { // c: {gas, brake, steer(rad), accel?}
    this.steer += clamp(c.steer - this.steer, -1.5 * dt, 1.5 * dt); this.gas = c.gas; this.brake = c.brake;
    let a; const v = Math.abs(this.v), sg = this.gear === 'R' ? -1 : 1;
    if (c.accel != null) a = c.accel; else { a = c.gas * (3.4 - v * .065) - c.brake * 7.2 - (v > .05 ? .22 + v * v * .00055 : 0); if (!c.gas && !c.brake && v < 1.6 && this.gear !== 'P') a += c.creep === false ? 0 : .75 * (1 - v / 1.6) + .22; if (this.gear === 'R') a = v > 3.2 && a > 0 ? 0 : a; }
    let nv = v + a * dt; if (nv < 0) nv = 0; if (c.brake > .05 && nv < .06) nv = 0; this.a = (nv - v) / dt; this.v = nv * sg;
    const L = 2.75, rx = this.x - Math.cos(this.h) * 1.35, rz = this.z - Math.sin(this.h) * 1.35, w = this.v * Math.tan(this.steer) / L, mh = this.h + w * dt / 2;
    const nx = rx + Math.cos(mh) * this.v * dt, nz = rz + Math.sin(mh) * this.v * dt; this.h += w * dt; this.latA = Math.abs(w * this.v);
    this.x = nx + Math.cos(this.h) * 1.35; this.z = nz + Math.sin(this.h) * 1.35;
    // self-cancelling indicator
    if (this.sig) { const k = this.steer * this.sig; if (k > .16) this.turned = 1; if (this.turned && k < .035) { this.sig = 0; this.turned = 0; this.autoOff = 1; } } else this.turned = 0;
    const tgt = c.look ?? 0; this.look += clamp(tgt - this.look, -7 * dt, 7 * dt);
  }
}
const circles = o => { const c = Math.cos(o.h), s = Math.sin(o.h), d = o.L / 2 - .9; return [[o.x + c * d, o.z + s * d], [o.x, o.z], [o.x - c * d, o.z - s * d]]; };

// ---------------------------------------------------------------- simulation
export class Sim {
  constructor(map, route, opt = {}) {
    this.map = map; this.route = route; this.opt = opt; this.t = opt.t0 ?? 0; this.R = rng(opt.seed ?? 1);
    this.ev = opt.on || (() => { }); // (type, data)
    this.legs = expand(map, route.via); this.plan = buildPlan(map, this.legs, { startS: 27, endS: 31 });
    this.parked = buildParking(map, new Set([route.curb]));
    this.car = new Car(); this.cars = []; this.peds = []; this.nid = 1; this.density = opt.density ?? 1;
    this.marks = []; this.cool = {}; this.critical = null; this.done = false; this.stats = { dist: 0, time: 0, turns: 0, stops: 0, lc: 0 };
    this.conns = new Map(); this.clock = { ntor: opt.ntor ?? true };
    this.leg = 0; this.pi = 0; this.said = new Set(); this.curb = { st: route.curb ? 'wait' : 'none' };
    this.place(0); this.spawnT = 0; this.trafficFill();
  }
  // ---- placement / progress
  place(pi) {
    const p = this.plan.path[pi], q = this.plan.path[Math.min(pi + 1, this.plan.path.length - 1)], c = this.car; c.h = Math.atan2(q.z - p.z, q.x - p.x); if (pi >= this.plan.path.length - 1) { const o = this.plan.path[pi - 1]; c.h = Math.atan2(p.z - o.z, p.x - o.x); }
    c.x = p.x; c.z = p.z; c.y = p.y; c.v = 0; c.steer = 0; c.gear = 'D'; c.sig = 0; this.pi = pi; this.S = p.s; this.leg = p.leg; const l = this.plan.legs[p.leg];
    if (p.node) this.loc = { node: this.map.nodes[p.node], from: this.plan.legs[p.leg - 1]?.e || l.e }; else this.loc = { e: l.e, ...l.e.project(p.x, p.z) };
    this.cars = this.cars.filter(o => hyp(o.x - c.x, o.z - c.z) > 22); this.peds = [];
    this.newApproach(); this.lane = null; this.lc = null; this.cmd = null; this.inNode = 0;
  }
  skip() { // jump to just before the next instruction
    const s = this.plan.path[this.pi].s; const pts = [];
    if (this.curb.st !== 'none' && this.curb.st !== 'done' && this.curb.st !== 'wait') return;
    for (const m of this.plan.mans) pts.push(m.s - 95); for (const c of this.plan.cmds) pts.push(c.s0 - 18);
    if (this.curb.st === 'wait') { const i = this.plan.legs.findIndex(l => l.e.key === this.route.curb); const k = this.plan.path.findIndex(p => p.leg === i && !p.node); if (k >= 0) pts.push(this.plan.path[k].s - 4); }
    const nx = pts.filter(q => q > s + 30).sort((a, b) => a - b)[0]; if (nx == null) return;
    let i = this.plan.path.findIndex(p => p.s >= nx); while (i < this.plan.path.length - 1 && this.plan.path[i].node) i++;
    for (const c of this.plan.cmds) if (c.s0 < nx && !c.state) c.state = 'skipped'; this.place(i); this.trafficFill(); this.ev('skip');
  }
  heading() { return [Math.cos(this.car.h), Math.sin(this.car.h)]; }
  newApproach() {
    const L = this.loc; if (!L.e) { this.ap = null; return; } const p = L.e.at(L.s), [hx, hz] = this.heading(), dir = p.dx * hx + p.dz * hz >= 0 ? 1 : -1;
    const n = dir > 0 ? L.e.b : L.e.a; this.ap = { e: L.e, dir, n, ctl: this.map.control(n, L.e), lookL: -99, lookR: -99, sig: { '-1': null, 1: null }, stopped: false, t0: this.t, v0: this.car.v, minSeen: 99 };
  }
  lineDist(o = this.car) { const a = this.ap; if (!a) return null; const s = a.dir > 0 ? this.loc.s : a.e.len - this.loc.s; return a.e.len - (a.dir > 0 ? a.e.stopB : a.e.stopA) - s - 2.35; }
  planned() { const l = this.plan.legs[this.leg], nx = this.plan.legs[this.leg + 1], a = this.ap; return a && l && l.e === a.e && l.dir === a.dir && nx ? nx : null; }
  updateLoc() {
    const c = this.car, L = this.loc;
    if (L.e) {
      const e = L.e, p = e.project(c.x, c.z, L.s); L.s = p.s; L.lat = p.lat; c.y = e.at(p.s).y;
      const n = p.s < e.trimA ? e.a : p.s > e.len - e.trimB ? e.b : null;
      if (n) { if (n.dead) { this.ev('deadend'); this.recover(); return; } this.ex = { ap: this.ap, e, n, lane: this.lane, t: this.t }; this.loc = { node: n, from: e }; this.inNode = this.t; this.maxLat = 0; this.lane = null; this.ap = null; }
    } else {
      const n = L.node; let best = null;
      for (const e of n.edges) { const p = e.project(c.x, c.z), s = e.a === n ? p.s - e.trimA : e.len - e.trimB - p.s; if (s > .3 && Math.abs(p.lat) < (e.one ? e.hr : e.hr) + 1.2) { const sc = Math.abs(p.lat) / e.hr + (Math.abs((e.at(p.s).dx) * Math.cos(c.h) + e.at(p.s).dz * Math.sin(c.h)) < .6 ? 2 : 0); if (!best || sc < best.sc) best = { e, p, sc }; } }
      let w = 0, y = 0; for (const e of n.edges) { const q = e.a === n ? e.trimA : e.len - e.trimB, r = e.at(q), k = 1 / (1 + (r.x - c.x) ** 2 + (r.z - c.z) ** 2); w += k; y += r.y * k; } c.y += clamp(y / w - c.y, -.05, .05);
      if (best && best.sc < 2) { const f = best.e; this.loc = { e: f, s: best.p.s, lat: best.p.lat }; this.newApproach(); this.enter(L.from, n, f); }
    }
  }
  enter(e, n, f) {
    const exam = this.exam; if (f === e) return; const nx = this.plan.legs[this.leg + 1], dir = f.dirFrom(n);
    if (nx && nx.e === f && nx.dir === dir) { this.leg++; this.onRoute = true; }
    else if (!(this.plan.legs[this.leg].e === f)) {
      const rest = this.plan.legs.slice(this.leg + 1), from = { e: f, dir }; const r = f.one && dir < 0 ? null : reroute(this.map, from, rest);
      if (r) { const j = this.leg + 1 + r.join, legs = [...r.legs, ...this.plan.legs.slice(j + 1)]; this.plan = buildPlan(this.map, legs, this.planOpt = { startS: f.trimAt(n) + 1, endS: 31, lane: 0 }); this.leg = 0; this.pi = 0; this.said.clear(); this.cmd = null; this.ev('reroute'); exam && exam.say("That's okay. Keep going and I'll route you back.", 2); }
      else { this.ev('deadend'); this.recover(); return; }
    }
    exam && this.ex && exam.turnDone(e, n, f, this.ex);
  }
  recover() { const i = this.plan.path.findIndex((p, k) => k > this.pi + 6 && !p.node && p.leg > this.leg); this.place(i > 0 ? i : this.pi); }
  progress() {
    const P = this.plan.path, c = this.car; let b = 1e9, bi = this.pi; for (let i = Math.max(0, this.pi - 8); i < Math.min(P.length, this.pi + 45); i++) { const d = (P[i].x - c.x) ** 2 + (P[i].z - c.z) ** 2; if (d < b) { b = d; bi = i; } }
    if (b < 400) this.pi = bi; this.S = P[this.pi].s;
  }
  shiftEv(ev, by) { // push a planned lane change further down the road when the gap isn't there
    if (!ev.key) return false; const o = this.planOpt || (this.planOpt = { startS: 27, endS: 31 }); o.shift = { ...(o.shift || {}) }; o.shift[ev.key] = (o.shift[ev.key] || 0) + by; const old = this.plan, p = buildPlan(this.map, old.legs, o); if (p.cmds.length !== old.cmds.length || p.mans.length !== old.mans.length) return false;
    const was = ev.d; let now = 0; for (const s of p.secs) for (const e of s.ev) if (e.key === ev.key) now = e.d; if (now < was + 5) return false;
    p.cmds.forEach((c, i) => { const q = old.cmds[i]; c.state = q.state; c.done = q.done; if (q.end) c.end = q.end + by; if (this.cmd === q) this.cmd = c; }); p.mans.forEach((m, i) => { if (this.said.has(old.mans[i])) this.said.add(m); }); this.plan = p; return true;
  }
  nextMan() { return this.plan.mans.find(m => m.s > this.S - 2 && m.legIn >= this.leg) || this.plan.mans[this.plan.mans.length - 1]; }

  // ---- traffic
  conn(n, e, k, f, k2) {
    const key = n.id + ':' + e.id + ':' + k + ':' + f.id + ':' + k2; let c = this.conns.get(key); if (c) return c;
    const d1 = -e.dirFrom(n), d2 = f.dirFrom(n), p = e.pos(n === e.a ? e.trimA : e.len - e.trimB, d1, e.off(k)), q = f.pos(n === f.a ? f.trimA : f.len - f.trimB, d2, f.off(k2));
    const pts = bez(p, q, 20); let L = 0; const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(L += hyp(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
    c = { pts, cum, len: L, n, e, f, k2, d2, turn: this.map.turn(e, n, f) }; this.conns.set(key, c); return c;
  }
  connAt(c, s) { let i = 0; while (i < c.cum.length - 2 && c.cum[i + 1] < s) i++; const a = c.pts[i], b = c.pts[i + 1], f = clamp((s - c.cum[i]) / (c.cum[i + 1] - c.cum[i] || 1), 0, 1); return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, y: a.y + (b.y - a.y) * f, h: Math.atan2(b.z - a.z, b.x - a.x) }; }
  pickNext(o) {
    const n = o.dir > 0 ? o.e.b : o.e.a, ex = this.map.exits(n, o.e).filter(f => f.prof.rank > 0), N = o.e.prof.n, opts = []; o.n = n; o.next = null; o.cn = null; if (n.dead) return;
    for (const f of ex) { const t = this.map.turn(o.e, n, f); let k2 = null, w = 1;
      if (n.free) { const m = this.map.laneMap(n, o.e, f)(o.k); if (m == null) continue; k2 = m; w = 3; }
      else if (t === 'right') { if (o.k !== N - 1) continue; k2 = f.prof.n - 1; w = .8; } else if (t === 'left') { if (o.k > 0) continue; k2 = 0; w = .55; } else { k2 = Math.min(o.k, f.prof.n - 1); w = 4; }
      w *= .3 + f.prof.rank * .4; opts.push([w, f, k2, t]); }
    if (!opts.length) { if (ex.length) { const f = ex.find(f => this.map.turn(o.e, n, f) === 'straight') || ex[0]; opts.push([1, f, Math.min(o.k, f.prof.n - 1), 'straight']); } else return; }
    let r = this.R() * opts.reduce((a, b) => a + b[0], 0); const c = opts.find(q => (r -= q[0]) <= 0) || opts[0]; o.next = c[1]; o.k2 = c[2]; o.turn = c[3]; const pk = c[3] === 'left' && o.e.prof.c > 0 ? -1 : o.k; o.pk = pk; o.cn = this.conn(n, o.e, pk, c[1], c[2]);
  }
  trafficFill() { for (let i = 0; i < 60; i++) this.spawn(true); }
  spawn(init) {
    const c = this.car, want = Math.round(18 * this.density); if (this.cars.length >= want) return; if (!init && this.ap && this.ap.stopped && c.v < .2 && this.ap.ctl !== 'signal' && this.t - this.ap.stopAt > 12) return; // let a gap open up
    const near = this.near || (this.near = []); if (!this.nearT || this.t - this.nearT > 1 || init) { this.nearT = this.t; near.length = 0; for (const e of this.map.edges) { if (e.use < 30 || e.prof.rank < 1) continue; if (c.x < e.box[0] - 250 || c.x > e.box[1] + 250 || c.z < e.box[2] - 250 || c.z > e.box[3] + 250) continue; near.push(e); } }
    if (!near.length) return; let tot = 0; for (const e of near) tot += e.prof.rank * e.prof.n; let r = this.R() * tot, e = near[0]; for (const q of near) { r -= q.prof.rank * q.prof.n; if (r <= 0) { e = q; break; } }
    const dir = e.one ? 1 : this.R() < .5 ? 1 : -1, k = this.R() * e.prof.n | 0, s = (dir > 0 ? e.trimA : e.trimB) + 4 + this.R() * (e.use - 22), p = e.pos(dir > 0 ? s : e.len - s, dir, e.off(k)), d = hyp(p.x - c.x, p.z - c.z);
    const ahead = (p.x - c.x) * Math.cos(c.h) + (p.z - c.z) * Math.sin(c.h) > 0; if (d > 290 || d < (init ? 34 : ahead ? 190 : 95)) return;
    for (const o of this.cars) if (hyp(o.x - p.x, o.z - p.z) < 13) return;
    const o = { id: this.nid++, e, dir, k, s, v: e.mph * MPH * .8, v0: e.mph * MPH * (.88 + this.R() * .16), x: p.x, z: p.z, y: p.y, h: Math.atan2(p.dz, p.dx), L: 4.6, kind: this.R() * 4 | 0, tint: this.R(), off: e.off(k), wait: 0, stuck: 0, sig: 0, a: 0 }; this.pickNext(o); this.cars.push(o);
  }
  // upcoming world-space points of a vehicle's path
  ahead(o, D) {
    const out = []; for (let d = 2.5; d <= D; d += 2) {
      if (o.cur) { const s = o.cs + d; if (s <= o.cur.len) { const p = this.connAt(o.cur, s); out.push([p.x, p.z, d]); } else { const f = o.cur.f, q = (s - o.cur.len) + (o.cur.d2 > 0 ? f.trimA : f.trimB); if (q > f.len) break; const p = f.pos(o.cur.d2 > 0 ? q : f.len - q, o.cur.d2, f.off(o.cur.k2)); out.push([p.x, p.z, d]); } }
      else { const e = o.e, s = o.s + d, end = e.len - (o.dir > 0 ? e.trimB : e.trimA); if (s <= end) { const p = e.pos(o.dir > 0 ? s : e.len - s, o.dir, o.off); out.push([p.x, p.z, d]); } else if (o.cn && s - end < o.cn.len) { const p = this.connAt(o.cn, s - end); out.push([p.x, p.z, d]); } else if (o.cn) { const f = o.cn.f, q = s - end - o.cn.len + (o.cn.d2 > 0 ? f.trimA : f.trimB); if (q > f.len) break; const p = f.pos(o.cn.d2 > 0 ? q : f.len - q, o.cn.d2, f.off(o.cn.k2)); out.push([p.x, p.z, d]); } else break; }
    } return out;
  }
  // gap to first obstacle on a list of points; returns {gap, v, o}
  scan(self, pts, r = 1.85) {
    let best = null; const test = (o, ci, rad) => { for (const p of pts) { if (best && p[2] >= best.d) break; for (const c of ci) if ((c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2 < rad * rad) { best = { d: p[2], o }; return; } } };
    const X = self.x, Z = self.z, far = pts.length ? pts[pts.length - 1][2] + 8 : 0;
    for (const o of this.cars) if (o !== self && Math.abs(o.x - X) < far && Math.abs(o.z - Z) < far && Math.abs(o.y - self.y) < 3 && !(self.ignore > this.t && !o.player)) test(o, circles(o), r);
    if (self !== this.car) { const o = this.car; if (Math.abs(o.x - X) < far && Math.abs(o.z - Z) < far && Math.abs(o.y - self.y) < 3) test(o, circles(o), this.curb.busy ? 1.35 : r + .05); }
    for (const p of this.peds) if (p.st === 'walk' && Math.abs(p.x - X) < far && Math.abs(p.z - Z) < far) { if (p.f < .02 || p.f > .985) continue; test(p, [[p.x, p.z], [p.x + p.vx * .9, p.z + p.vz * .9], [p.x + p.vx * 2, p.z + p.vz * 2]], 2.0); }
    if (!best) return null; const o = best.o; const vl = Math.max(0, (o.v || 0) * Math.cos(angd(o.h || 0, self.h))); const ow = o.ped ? 1.2 : 0; return { gap: Math.max(.1, best.d - 2.35 - 1.2 - ow - (o.player && this.curb.busy ? 15 : 0)), v: o.ped ? 0 : vl, o };
  }
  playerConn(n) { // where the examiner's instruction takes the player through node n
    const out = []; for (let i = Math.max(0, this.pi - 4); i < Math.min(this.plan.path.length, this.pi + 70); i++) { const p = this.plan.path[i]; if (p.node === n.id) out.push(p); } return out;
  }
  // may vehicle `self` (arriving on e, path pts my) proceed through n right now?
  clear(self, n, e, my, turn, need, wide) {
    const ctl = this.map.control(n, e), hit = (A, B, r = 2.5) => { for (const a of A) for (const b of B) if ((a.x - b.x) ** 2 + (a.z - b.z) ** 2 < r * r) return true; return false; };
    const chk = (w, we, wdist, wpts, wstop) => {
      if (wpts.length && !wide && !hit(my, wpts)) return true; const wc = this.map.control(n, we); let prio = false;
      if (wc === 'signal') { const l = this.map.light(n, we, this.t); prio = l.c === 'g' && l.left > 0 ? true : l.c === 'y' && w.v > 5; if (ctl === 'signal' && this.map.light(n, e, this.t).c === 'g' && turn === 'left' && w.turn === 'left') prio = false; }
      else if (wc === 'free' || wc === 'none') { prio = true; if (ctl === 'free' && (turn !== 'left' || w.turn === 'left')) prio = false; }
      else if (wc === 'all') prio = wstop && wstop < (self.stopAt ?? 1e9) && wdist < 5; 
      if (!prio) return true; if (wdist < 4 && w.v < .4 && wc !== 'all') return w === this.car ? this.t - (w.idle || this.t) > 4 : true; return wdist / Math.max(w.v, 4) > need;
    };
    const all = self === this.car ? this.cars : [...this.cars, this.car];
    for (const w of all) {
      if (w === self) continue; if (Math.abs(w.x - n.x) > 130 || Math.abs(w.z - n.z) > 130) continue;
      if (w.player) { const L = this.loc; if (L.node === n) { const p = this.playerConn(n).slice(0), rem = p.filter(q => (q.x - w.x) * Math.cos(w.h) + (q.z - w.z) * Math.sin(w.h) > -3); if (L.from !== e && (!rem.length || hit(my, rem))) return false; } else if (L.e && L.e !== e && this.ap && this.ap.n === n) { w.turn = this.planned() ? this.map.turn(L.e, n, this.planned().e) : 'straight'; if (!chk(w, L.e, Math.max(0, this.lineDist()), this.planned() ? this.playerConn(n) : [], this.ap.stopAt)) return false; } }
      else if (w.cur && w.cur.n !== n && w.cur.f !== e && n.edges.includes(w.cur.f) && !(w.cur.f.one && w.cur.f.a === n)) { const f = w.cur.f, d = w.cur.len - w.cs + f.len - (n === f.a ? f.stopA : f.stopB) - (n === f.a ? f.trimB : f.trimA) - 2.3; if (d < 110 && !chk({ ...w, turn: '' }, f, d, [], null)) return false; }
      else if (!w.cur && w.n !== n && w.cn && w.turn === 'straight' && w.cn.f !== e && n.edges.includes(w.cn.f) && !(w.cn.f.one && w.cn.f.a === n)) { const f = w.cn.f, d = w.e.len - (w.dir > 0 ? w.e.trimB : w.e.trimA) - w.s + w.cn.len + f.use; if (d < 110 && (this.map.control(w.n, w.e) !== 'signal' || this.map.light(w.n, w.e, this.t).c === 'g') && this.map.control(w.n, w.e) !== 'stop' && this.map.control(w.n, w.e) !== 'all' && !chk({ ...w, turn: '' }, f, d, [], null)) return false; }
      else if (w.cur) { if (w.cur.n === n && w.cur.e !== e) { const rem = w.cur.pts.filter((q, i) => w.cur.cum[i] > w.cs - 3); if (hit(my, rem)) return false; } }
      else if (w.n === n && w.e !== e && w.cn) { const d = w.e.len - (w.dir > 0 ? w.e.stopB : w.e.stopA) - w.s - 2.3; if (d < 110 && !chk(w, w.e, Math.max(0, d), w.cn.pts, w.stopAt)) return false; }
    }
    return true;
  }
  stepCar(o, dt) {
    let acc = 0; const lim = o.v0; const line = o.cur ? null : o.e.len - (o.dir > 0 ? o.e.stopB : o.e.stopA) - o.s - 2.3; let vt = lim, stop = null;
    if (o.cur) { if (o.cur.turn === 'left' || o.cur.turn === 'right') vt = Math.min(vt, o.cur.turn === 'right' ? 4.8 : 6.5); }
    else if (o.cn) {
      const n = o.n, ctl = this.map.control(n, o.e), tv = o.turn === 'right' ? 4.8 : o.turn === 'left' ? 6.5 : 99; if (tv < 99) { vt = Math.min(vt, Math.sqrt(tv * tv + 2 * 1.6 * Math.max(0, line + 3))); } o.sig = line < 50 ? (o.turn === 'right' ? 1 : o.turn === 'left' ? -1 : 0) : 0;
      if (line > -1.2) {
        let go = true; const need = o.turn === 'left' ? 6.5 : o.turn === 'right' ? 5 : 6;
        if (ctl === 'signal') { const l = this.map.light(n, o.e, this.t); if (l.c === 'g') go = o.turn !== 'left' || line > 12 || this.clear(o, n, o.e, o.cn.pts, o.turn, 5.5); else if (l.c === 'y') go = line < o.v * o.v / 6; else go = false; }
        else if (ctl === 'stop' || ctl === 'all') { if (o.v < .25 && line < 2.5) { if (!o.stopAt) o.stopAt = this.t; o.wait += dt; } go = o.wait > 1.3 && this.clear(o, n, o.e, o.cn.pts, o.turn, need); }
        else if (ctl === 'free' && o.turn === 'left' && line < 14) go = this.clear(o, n, o.e, o.cn.pts, 'left', 5.5);
        if (!go) stop = Math.max(.05, line - .5);
      }
    }
    const c = this.car; if (c.sig && !o.cur && this.loc.e === o.e && Math.cos(angd(o.h, c.h)) > .7) { // drivers make room for an indicated lane change
      const dx = o.x - c.x, dz = o.z - c.z, g = dx * Math.cos(c.h) + dz * Math.sin(c.h), r = (-dx * Math.sin(c.h) + dz * Math.cos(c.h)) * c.sig; if (r > 1.8 && r < 5) { if (g < 3 && g > -18) vt = Math.min(vt, Math.max(1.5, Math.abs(c.v) - 3)); else if (g >= 3 && g < 12) vt *= 1.15; } }
    const IDM = (gap, vl) => { const s0 = 1.6, ss = s0 + Math.max(0, o.v * 1.25 + o.v * (o.v - vl) / (2 * Math.sqrt(1.9 * 2.6))); return 1.9 * (1 - (o.v / Math.max(vt, .5)) ** 4 - (ss / gap) ** 2); };
    acc = 1.9 * (1 - (o.v / Math.max(vt, .5)) ** 4); if (stop != null) { const need = o.v * o.v / (2 * stop); if (need > 1.5 || stop < 6) acc = Math.min(acc, stop < .4 ? -4 : -need * 1.04); else acc = Math.min(acc, IDM(stop + 2.5, 0)); if (o.v < .8 && stop > 1.2) acc = Math.max(acc, .5); }
    const ob = this.scan(o, this.ahead(o, clamp(o.v * 2.6 + 8, 10, 46))); o.block = ob;
    if (ob) { const a2 = IDM(ob.gap, ob.v); acc = Math.min(acc, a2); if (o.v < .3 && !ob.o.player && !ob.o.ped) { o.stuck += dt; if (o.stuck > 5 && (o.cur || ob.o.cur) && o.id < (ob.o.id || 1e9)) { o.ignore = this.t + 2.5; o.stuck = 0; } } else o.stuck = 0; if (ob.o.player && a2 < -4.6 && o.v > 4 && stop == null && (o.cur ? o.cur.turn : o.turn) === 'straight' && (Math.abs(angd(o.h, this.car.h)) > .5 || this.t - ((this.exam && this.exam.lcT) || -99) < 3)) { o.evade = (o.evade || 0) + dt; if (o.evade > .25) this.exam && this.exam.evasive(o); } else o.evade = 0; }
    acc = clamp(acc, -7.5, 2.1); o.a = acc; o.v = Math.max(0, o.v + acc * dt); const ds = o.v * dt;
    if (o.cur) { o.cs += ds; if (o.cs >= o.cur.len) { const f = o.cur.f; o.e = f; o.dir = o.cur.d2; o.k = o.cur.k2; o.s = (o.dir > 0 ? f.trimA : f.trimB) + o.cs - o.cur.len; o.cur = null; o.off = f.off(o.k); o.v0 = f.mph * MPH * (.88 + (o.tint * 7 % 1) * .16); o.sig = 0; o.wait = 0; o.stopAt = null; this.pickNext(o); } else { const p = this.connAt(o.cur, o.cs); o.x = p.x; o.z = p.z; o.y = p.y; o.h = p.h; } }
    if (!o.cur) {
      o.s += ds; const e = o.e, end = e.len - (o.dir > 0 ? e.trimB : e.trimA);
      if (o.cn && o.pk !== o.k && line != null && line < 60) { // slide into the centre pocket if it's free, otherwise give up the left turn
        const tgt = e.off(o.pk), busy = [...this.cars, this.car].some(w => { if (w === o || Math.abs(w.x - o.x) > 9 || Math.abs(w.z - o.z) > 9) return false; const dx = w.x - o.x, dz = w.z - o.z, f = dx * Math.cos(o.h) + dz * Math.sin(o.h), r = -(-dx * Math.sin(o.h) + dz * Math.cos(o.h)); return Math.abs(f) < 7.5 && r > .9 && r < 4.6; });
        if (!busy) o.off += clamp(tgt - o.off, -o.v * .09 * dt, o.v * .09 * dt); else if (line < 22 && Math.abs(tgt - o.off) > 1) { const f = this.map.exits(o.n, e).find(q => this.map.turn(e, o.n, q) === 'straight' && !q.deco); if (f) { o.next = f; o.turn = 'straight'; o.pk = o.k; o.k2 = Math.min(o.k, f.prof.n - 1); o.cn = this.conn(o.n, e, o.k, f, o.k2); o.off = e.off(o.k); } } }
      if (o.s >= end) { if (!o.cn) { o.dead = 1; return; } o.cur = o.cn; o.cs = o.s - end; o.cn = null; if (o.pk !== o.k) o.off = e.off(o.pk); return; }
      const p = e.pos(o.dir > 0 ? o.s : e.len - o.s, o.dir, o.off); o.x = p.x; o.z = p.z; o.y = p.y; o.h = Math.atan2(p.dz, p.dx);
    }
  }
  // ---- pedestrians
  stepPeds(dt) {
    const c = this.car, ap = this.ap;
    if (ap && this.peds.length < 5 && !ap.pedRoll && !ap.n.dead && !ap.n.free && ap.ctl !== 'none') { const d = this.lineDist(); if (d < 75 && d > 30) { ap.pedRoll = 1; const cand = ap.n.edges.filter(e => e['xw' + (e.a === ap.n ? 'A' : 'B')]); if (cand.length && this.R() < .5 * Math.min(1.4, this.density)) for (let q = 0; q < (this.R() < .4 ? 2 : 1); q++) { const e = cand[this.R() * cand.length | 0], A = e.a === ap.n, s = A ? e.trimA + 2.2 : e.len - e.trimB - 2.2, side = this.R() < .5 ? 1 : -1; this.peds.push({ ped: 1, id: this.nid++, e, n: ap.n, s: s + (this.R() - .5) * 1.4, side, f: 0, st: 'wait', v: 0, sp: 1.2 + this.R() * .4, tint: this.R(), L: .5, w0: this.R() * 2, y: 0, vx: 0, vz: 0 }); } } }
    for (const p of this.peds) {
      const H = p.e.hr + 1.4, o = (p.f * 2 - 1) * H * p.side, q = p.e.pos(p.s, 1, o); p.x = q.x; p.z = q.z; const sx = -q.dz * p.side, sz = q.dx * p.side; p.h = Math.atan2(sz, sx);
      if (p.st === 'wait') { p.w0 -= dt; p.vx = p.vz = 0; const ctl = this.map.control(p.n, p.e); let go = false; const T = 2 * H / p.sp;
        if (ctl === 'signal') { const l = this.map.light(p.n, p.e, this.t); go = l.c === 'r' && l.left > T * .8 && l.left > 9; } else go = ![...this.cars, c].some(o => hyp(o.x - p.x, o.z - p.z) < 26 && o.v > 2.5);
        if (go && p.w0 < 0) { p.st = 'walk'; p.v = p.sp; } }
      else if (p.st === 'walk') { p.vx = sx * p.sp; p.vz = sz * p.sp; p.f += p.sp * dt / (2 * H); if (p.f >= 1) { p.st = 'gone'; p.f = 1; } }
      if (p.st === 'gone') { p.f += 0; p.gone = (p.gone || 0) + dt; }
    }
    this.peds = this.peds.filter(p => (p.gone || 0) < 6 && hyp(p.x - c.x, p.z - c.z) < 120);
  }
  onRoad(x, z) {
    const L = this.loc, near = L.e ? [L.e] : L.node.edges; for (const e of near) { const p = e.project(x, z, L.e ? L.s : null); if (p.s > -.5 && p.s < e.len + .5 && p.lat < e.hr + .06 && p.lat > -e.hl - .06) { if (!(L.e && (p.s < e.trimA - 1 || p.s > e.len - e.trimB + 1))) return true; } }
    for (const n of L.e ? [L.e.a, L.e.b] : [L.node]) { if (n.free) return true; if (n.poly && inPoly(n.poly, x, z)) return true; } return L.node ? L.node.free : false;
  }
  step(dt, ctl) {
    if (this.done) return; this.t += dt; this.stats.time += dt; const c = this.car, v0 = c.v; c.step(dt, ctl); c.back = !!ctl.back; this.stats.dist += Math.abs(c.v) * dt;
    if (Math.abs(c.v) < .1) c.idle = c.idle || this.t; else c.idle = 0; c.stopAt = this.ap ? this.ap.stopAt : null;
    this.updateLoc(); this.progress(); if (this.loc.node) this.maxLat = Math.max(this.maxLat || 0, c.latA);
    for (const o of this.cars) this.stepCar(o, dt); this.cars = this.cars.filter(o => !o.dead && hyp(o.x - c.x, o.z - c.z) < 320);
    this.spawnT -= dt; if (this.spawnT < 0) { this.spawnT = .12; this.spawn(false); }
    this.stepPeds(dt); this.exam && this.exam.step(dt, v0);
  }
}

// ---------------------------------------------------------------- reference driver (demo mode + self-test)
export class Auto {
  constructor(sim) { this.s = sim; sim.curb.auto = true; this.lookQ = []; this.lookTill = 0; this.look = 0; this.done = new Map(); this.done.add = k => this.done.set(k, 1); }
  q(dir, sh) { this.lookQ.push([dir * (sh ? 2.1 : 1.1), sh ? .75 : .55]); }
  step(dt) {
    const s = this.s, c = s.car, P = s.plan.path, pl = s.plan; if (pl !== this.pl) { this.pl = pl; }
    const ctl = { gas: 0, brake: 0, steer: 0, accel: 0 }; const here = P[s.pi];
    // steering: pure pursuit from the rear axle
    const rx = c.x - Math.cos(c.h) * 1.35, rz = c.z - Math.sin(c.h) * 1.35, la = clamp(3.2 + Math.abs(c.v) * .62, 3.6, 24); let j = s.pi; while (j < P.length - 1 && hyp(P[j].x - rx, P[j].z - rz) < la) j++;
    let tx = P[j].x, tz = P[j].z; const K = s.curb; let curbing = false;
    if (K.auto && s.loc.e === K.e && ['pull', 'pulled', 'back', 'backed'].includes(K.st)) { curbing = true; const dd = K.dir > 0 ? s.loc.s : K.e.len - s.loc.s, p = K.e.pos(K.dir > 0 ? dd + la + 1 : K.e.len - dd - la - 1, K.dir, K.e.hr - 1.24); tx = p.x; tz = p.z; }
    const al = angd(Math.atan2(tz - rz, tx - rx), c.h), ld = hyp(tx - rx, tz - rz); ctl.steer = clamp(Math.atan2(2 * 2.75 * Math.sin(al), ld), -.6, .6);
    // speed
    let vt = P[Math.min(P.length - 1, s.pi + 1)].v, acc; const ap = s.ap; let stop = null; const man = s.nextMan(), dm = man.s - s.S - 2.35;
    if (s.S > pl.length - 5) stop = Math.max(.05, pl.length - s.S - 1.5);
    if (ap && !ap.n.dead && !ap.n.free) {
      const d = s.lineDist(), nx = s.planned(), tn = nx ? s.map.turn(ap.e, ap.n, nx.e) : 'straight', my = s.playerConn(ap.n);
      if (d > -.5 && d < 110) {
        let go = true; const ctlT = ap.ctl, need = tn === 'left' ? 6.2 : tn === 'right' ? 5.5 : 6;
        if (ctlT === 'signal') { const l = s.map.light(ap.n, ap.e, s.t); if (l.c === 'g') go = tn !== 'left' || d > c.v * c.v / 4.5 + 8 || s.clear(c, ap.n, ap.e, my, 'left', 6.5); else if (l.c === 'y') go = d < c.v * c.v / 6; else { go = false; const nr = NO_RED_TURN[ap.n.id + ':' + ap.e.other(ap.n).id] && s.clock.ntor; if (tn === 'right' && !nr && !(nx.e.linkA && s.map.light(endNode(nx), nx.e, s.t).c === 'r') && ap.stopped && s.t - ap.stopAt > 2.2 && this.ready(ap)) go = s.clear(c, ap.n, ap.e, my, 'right', 6.5); } }
        else if (ctlT === 'stop' || ctlT === 'all') { const ns = pl.secs.find(q => q.legs[0] === nx), wide = tn === 'right' && ns && ns.ev[0] && ns.ev[0].quick; go = ap.stopped && s.t - ap.stopAt > 1.8 && this.ready(ap) && s.clear(c, ap.n, ap.e, my, tn, wide ? 8.5 : need, wide); }
        else if (ctlT === 'free' && tn === 'left' && d < c.v * c.v / 4.5 + 8) go = s.clear(c, ap.n, ap.e, my, 'left', 6.5);
        if (!go) stop = Math.max(.02, d - .55);
        if (d < 48 && !this.done.has(ap)) { this.done.add(ap); this.q(-1); this.q(1); }
        if (ap.stopped && !this.done.has(ap.stopAt)) { this.done.add(ap.stopAt); this.q(-1); this.q(1); }
        if (d < 13 && !this.lookQ.length && s.t - Math.min(ap.lookL, ap.lookR) > 6.5) { this.q(-1); this.q(1); }
        if (tn === 'right' && ap.e.prof.b && d < 22 && !this.lookQ.length && s.t - (ap.shR ?? -99) > 6) this.q(1, 1);
      }
    }
    if (s.loc.node) { const nl = s.plan.legs[s.leg + 1]; if (nl && nl.e.linkA && s.map.turn(s.loc.from, s.loc.node, nl.e) === 'straight' && s.map.light(endNode(nl), nl.e, s.t).c === 'r') vt = Math.min(vt, 2.4); }
    // signals + shoulder checks for planned lateral moves
    let sig = 0, holding = false; if (man.type !== 'finish' && dm < Math.max(50, c.v * 4) && !s.loc.node) sig = man.type === 'left' ? -1 : man.type === 'right' || man.type === 'exit' ? 1 : man.type === 'merge' ? -1 : 0;
    if (s.loc.node && c.sig) sig = c.sig;
    for (const sec of pl.secs) for (const e of sec.ev) { const d = e.s - s.S, T = c.v * 2.6 + 8; if ((d < T && s.S < e.s1 - 3) || (this.hold && this.hold.e === e)) { if (this.hold && this.hold.e !== e) continue; sig = e.to < e.from ? -1 : 1; const id = 'ev' + pl.legs.length + (e.key || e.s.toFixed(0)); if (d < T - 4 && (this.done.get(id) ?? -99) < s.t - 6) { this.done.set(id, s.t); this.q(sig, 1); } if (d > -2 && d < 9 && !this.hold && this.laneBusy(sig)) { if (!s.shiftEv(e, 45)) this.hold = { e, t: s.t, sg: sig }; else return this.step(0); } if (this.hold && this.hold.e === e) { const so = s.exam.sigOn[this.hold.sg]; if (s.loc.e && s.lane === Math.max(0, e.from) && (this.laneBusy(this.hold.sg) || so == null || s.t - so < 1.5 || s.t - (this.hold.sg < 0 ? s.exam.hist.ls : s.exam.hist.rs) > 4)) { const dr = s.ap.dir, q = (dr > 0 ? s.loc.s : s.loc.e.len - s.loc.s) + la, pp = s.loc.e.pos(dr > 0 ? q : s.loc.e.len - q, dr, s.loc.e.off(Math.max(0, e.from))); ctl.steer = clamp(Math.atan2(2 * 2.75 * Math.sin(angd(Math.atan2(pp.z - rz, pp.x - rx), c.h)), la), -.6, .6); vt = Math.min(vt, Math.max(3, c.v - 3)); holding = true; sig = this.hold.sg; this.hold.t = s.t; if ((this.hold.lk ?? -99) < s.t - 4) { this.hold.lk = s.t; this.q(sig, 1); } } else { sig = this.hold.sg; if (s.lane === e.to || s.t - this.hold.t > 7 || (e.to < 0 && s.lane === -1)) this.hold = null; } } }
    if (this.hold && s.S > this.hold.e.s1 + 60) this.hold = null; }
    // kerb exercise
    if (K.auto) { const st = K.st; if (['pull', 'pulled', 'back', 'backed'].includes(st)) { sig = st === 'pull' ? 1 : c.sig; if (st === 'pull') { if (!this.done.has('kp')) { this.done.add('kp'); this.q(1, 1); } const gap = s.exam.curbGap(); vt = Math.min(vt, 4.2); if (gap < .62 || s.S > K.s0 + 48) stop = .02; } if (st === 'pulled' && s.t - K.t1 < 1.6) { stop = .02; if (Math.abs(c.v) < .05) c.gear = 'R'; c.sig = 0; sig = 0; ctl.back = s.t - K.t1 > .7; } else if (st === 'back' || st === 'pulled') { c.gear = 'R'; ctl.back = true; ctl.steer = clamp(-(angd(c.h, K.h)) * -1.2, -.2, .2); stop = null; vt = K.rev > 13.2 ? 0 : 1.1; sig = 0; } if (st === 'backed') { stop = .02; } } else if (st === 'resume') { c.gear = 'D'; sig = -1; if (!this.done.has('kr')) { this.done.add('kr'); this.krT = s.t; this.q(-1, 1); } if (s.t - this.krT < 2.2 || (this.laneBusy(-1) && Math.abs(c.v) < 1)) stop = .02; } }
    const v = Math.abs(c.v); acc = clamp((vt - v) * 1.3, -3.2, 1.9); if (stop != null) { const need = v * v / (2 * Math.max(stop, .05)); if (stop < .5 || vt < .01) acc = Math.min(acc, -2.6); else if (need > 1.25 || stop < 8) acc = Math.min(acc, v < .9 && stop > .6 ? .35 * (1 - v) : -need * 1.03); }
    if (K.auto && (K.st === 'back' || (K.st === 'pulled' && s.t - K.t1 >= 1.6))) acc = clamp((vt - v) * 2, -2.5, 1);
    else { const pts = []; if (holding && s.loc.e) { const E = s.loc.e, dr = s.ap.dir, q0 = dr > 0 ? s.loc.s : E.len - s.loc.s; for (let d = 3; d < v * 2.8 + 9; d += 2) { const pp = E.pos(dr > 0 ? q0 + d : E.len - q0 - d, dr, E.off(Math.max(0, this.hold.e.from))); pts.push([pp.x, pp.z, d]); } } else if (curbing) { for (let d = 3; d < 14; d += 2) pts.push([c.x + Math.cos(c.h) * d, c.z + Math.sin(c.h) * d, d]); } else for (let i = s.pi + 1; i < P.length && P[i].s - s.S < v * 2.8 + 9; i++) if (P[i].s - s.S > 2) pts.push([P[i].x, P[i].z, P[i].s - s.S]);
      const ob = s.scan(c, pts, 1.95); if (ob) { const ss = 2.6 + Math.max(0, v * 1.75 + v * (v - ob.v) / 4.2); acc = Math.min(acc, clamp(1.9 * (1 - (ss / ob.gap) ** 2), !ob.o.ped && ob.gap > 5 && v - ob.v < 2.5 ? -3 : -7, 1.9)); } }
    ctl.accel = acc; ctl.gas = Math.max(0, acc / 3); ctl.brake = Math.max(0, -acc / 7); if (v < .05 && acc <= 0) ctl.accel = 0;
    if (sig !== c.sig && !(c.turned && sig === 0)) { c.sig = sig; c.turned = 0; }
    if (this.lookTill < s.t) { if (this.lookQ.length) { const [y, T] = this.lookQ.shift(); this.look = y; this.lookTill = s.t + T; } else this.look = 0; } ctl.look = this.look; return ctl;
  }
  ready(ap) { const s = this.s; return s.t - ap.lookL < 9 && s.t - ap.lookR < 9 && !this.lookQ.length; }
  laneBusy(dir) { const s = this.s, c = s.car, fx = Math.cos(c.h), fz = Math.sin(c.h); return s.cars.some(o => { const dx = o.x - c.x, dz = o.z - c.z, f = dx * fx + dz * fz, r = (-dx * fz + dz * fx) * dir; return r > 1.4 && r < 5.2 && f > -9 - Math.max(0, o.v - c.v) * 2.5 && f < 7 + Math.abs(c.v) * .65 + Math.max(0, c.v - o.v) * 3 && Math.cos(angd(o.h, c.h)) > .5; }); }
}
