import { MPH, MI, FT, NO_RED_TURN } from './map.js';
import { endNode, startNode } from './routes.js';
import { angd } from './sim.js';

export const CATS = {
  traffic: 'Traffic checks', through: 'Intersections: through', stop: 'Intersections: stop', start: 'Intersections: start',
  approach: 'Turns: approach and signal', turn: 'Turns: steering and lane', lane: 'Lane changes', speed: 'Speed', follow: 'Following and lane position', back: 'Pull over and backing', critical: 'Critical driving errors',
};
const nameOf = (s) => s === 'DMV lot' ? 'the DMV lot' : s;

export class Exam {
  constructor(sim, opt = {}) { this.s = sim; sim.exam = this; this.on = opt.on || (() => { }); this.practice = !!opt.practice; this.marks = []; this.cool = {}; this.crit = []; this.over = 0; this.slow = 0; this.wrong = 0; this.drift = 0; this.tail = 0; this.pk = 0; this.bike = 0; this.ctr = 0; this.hist = { l: -99, r: -99, ls: -99, rs: -99, m: -99 }; this.sigOn = { '-1': null, 1: null }; this.sOn = { '-1': 1e9, 1: 1e9 }; this.lastSay = -9; this.started = false; this.moved = 0; this.calls = 0; this.green = 0; this.idle = 0; }
  say(t, pri = 1) { this.calls++; this.lastSay = this.s.t; this.on('say', { t, pri }); }
  where() { const L = this.s.loc; return L.e ? (L.e.name || 'Cross street') : [...new Set(L.node.edges.map(e => e.name).filter(Boolean))].slice(0, 2).join(' & '); }
  mark(cat, text, o = {}) {
    const k = o.key || text, s = this.s; if ((this.cool[k] || -99) > s.t) return; this.cool[k] = s.t + (o.cool ?? 12);
    const m = { cat: o.critical ? 'critical' : cat, sub: cat, text, critical: !!o.critical, where: o.where || this.where(), x: s.car.x, z: s.car.z, t: s.stats.time }; this.marks.push(m); if (m.critical) this.crit.push(m); this.on('mark', m);
    if (o.end) { if (this.practice) { s.pendingReset = s.t + 1.2; } else this.finish('ended', text); }
  }
  finish(how, why) { if (this.s.done) return; this.s.done = true; this.on('done', this.result(how, why)); }
  get errors() { return this.marks.filter(m => !m.critical).length; }
  result(how, why) { const e = this.errors; return { how, why, errors: e, critical: this.crit.length, pass: how === 'complete' && e <= 15 && !this.crit.length, marks: this.marks, stats: { ...this.s.stats } }; }
  curbGap() { const K = this.s.curb, s = this.s, p = K.e.project(s.car.x, s.car.z, s.loc.s); return K.e.hr - p.lat * K.dir - s.car.W / 2; }
  evasive(o) { const s = this.s; if (s.loc.node && s.loc.node.free) return; if (!(s.loc.node || s.t - (this.enterT || -99) < 4 || s.t - (this.lcT || -99) < 4)) return; if (Math.abs(s.car.v) < .3 && !s.loc.node) return; this.mark('through', 'Failed to yield: another driver had to brake hard', { critical: true, cool: 15 }); }

  step(dt, v0) {
    const s = this.s, c = s.car, L = s.loc, v = Math.abs(c.v), mph = v / MPH, h = this.hist, t = s.t;
    if (s.pendingReset && t > s.pendingReset) { s.pendingReset = 0; let i = s.plan.path.findIndex(p => p.s > s.S + 12 && !p.node); s.place(i > 0 ? i : s.pi); this.on('reset'); return; }
    if (s.pendingReset) { c.v *= .9; return; }
    if (c.look < -.75) h.l = t; if (c.look > .75) h.r = t; if (c.look < -1.6) h.ls = t; if (c.look > 1.6) h.rs = t; if (c.back) h.m = t;
    for (const d of [-1, 1]) { if (c.sig === d) { if (this.sigOn[d] == null) { this.sigOn[d] = t; this.sOn[d] = s.stats.dist; } } else { if (this.sigOn[d] != null) this.offT = t; this.sigOn[d] = null; } }
    if (!this.started) { this.started = true; this.firstInstr(); }
    if (v > .5) this.moved = 1;
    const a = s.ap;
    // ---------- physical events
    this.collide(v);
    if (s.done || s.pendingReset) return;
    // ---------- on a street segment
    if (a) {
      const e = a.e, dir = a.dir, d = s.lineDist(), off = L.lat * dir, p = e.prof, nx = s.planned(), tn = nx && !a.n.dead ? s.map.turn(e, a.n, nx.e) : null, lead = this.lead();
      if (c.look < -.75 && d < 70) a.lookL = t; if (c.look > .75 && d < 70) a.lookR = t;
      if (c.look > 1.6 && d < 70) a.shR = t;
      for (const q of [-1, 1]) { if (c.sig === q) { if (a.sig[q] == null) a.sig[q] = d; } else if (d > 1) a.sig[q] = null; }
      if (a.ctl !== 'none' && a.ctl !== 'free' && v < .14 && d < 14) { if (!a.stopped || d < a.stopD - 1) { if (!a.stopped) s.stats.stops++; a.stopped = true; a.stopAt = t; a.stopD = d; a.stopLead = !!lead && lead.gap < 9; } }
      if (d < 12 && d > -1) a.minSeen = Math.min(a.minSeen, v);
      const front = d < -.7 && !a.crossed; // bumper over the limit line
      if (front) { a.crossed = true; a.crossT = t; a.crossV = v; a.lane = s.lane; a.off = off; this.atLine(a, tn); }
      // --- speed
      if (!s.curb.busy) {
        const lim = e.mph, g = (t - a.t0) > 5 || a.v0 / MPH < lim + 3; if (g && mph > lim + 10) this.mark('speed', `10 mph or more over the ${lim} mph limit`, { critical: true, cool: 20 }); else if (g && mph > lim + 3.5) { this.over += dt; if (this.over > 2) { this.mark('speed', `Over the ${lim} mph limit`, { cool: 14 }); this.over = 0; } } else this.over = 0;
        const free = d > 130 || (a.ctl === 'free' || a.ctl === 'none') && (tn === 'straight' || !tn) && d > 5, mn = s.nextMan(); if (p.rank > 0 && mph < lim - 10 && free && mn.s - s.S > 110 && t - a.t0 > 5 && t - (this.enterT || -99) > 12 && !(lead && lead.gap < 45) && t - (this.lcCmdT || -99) > 12) { this.slow += dt; if (this.slow > 9) { this.mark('speed', `Driving 10 mph or more under the ${lim} mph limit`, { cool: 25 }); this.slow = 0; } } else this.slow = 0;
        const clearRoad = d > 14 && !lead && !this.pedNear() && this.moved && s.plan.length - s.S > 40; if (v < .3 && clearRoad) { this.idle += dt; if (this.idle > 4) { this.mark('through', 'Unnecessary stop', { cool: 20 }); this.idle = 0; } } else this.idle = 0;
        if (a.ctl === 'signal' && d < 10 && d > -1 && v < .2 && !lead && s.map.light(a.n, e, t).c === 'g' && tn !== 'left' && !this.pedNear()) { this.green += dt; if (this.green > 5) { this.mark('start', 'Did not go on a green light', { cool: 15 }); this.green = 0; } } else this.green = 0;
      }
      // --- lane tracking
      if (d > -1) this.lanes(dt, e, dir, off, d, tn, v, nx);
      if (!e.one && off < (p.c > 0 ? -p.c / 2 - .35 : p.marked ? -.75 : -1.5) && v > 1 && !(d < 3)) { this.wrong += dt; if (this.wrong > 1) { this.mark('turn', 'Drove in the oncoming lanes', { critical: true, cool: 12 }); this.wrong = 0; } } else this.wrong = 0;
      if (lead && v > 6.5 && lead.gap / v < 1.1) { this.tail += dt; if (this.tail > 2.5) { this.mark('follow', 'Following too closely', { cool: 15 }); this.tail = 0; } } else this.tail = 0;
      this.curbTask(dt, e, dir, d, v);
    }
    const dec = -(Math.abs(c.v) - Math.abs(v0)) / dt; this.dec = (this.dec || 0) * .85 + dec * .15; if (this.dec > 5.6 && v > 3 && !this.pedNear() && !(this.lead() && this.lead().gap < 14)) this.mark('stop', 'Braked too hard', { cool: 10 });
    if (c.sig && L.e && !s.curb.busy) { const nm = s.nextMan(), cm = s.cmd; const need = nm.s - s.S < 170 || (cm && !cm.done) || s.plan.secs.some(q => q.ev.some(r => r.s - s.S < 90 && r.s1 > s.S - 20)); if (!need && t - Math.max(this.sigOn[c.sig], this.enterT || -99) > 9 && v > 3) this.mark('approach', 'Left the turn signal on', { cool: 25 }); }
    this.instruct();
    const last = s.plan.mans[s.plan.mans.length - 1]; if (s.plan.length - s.S < 14 && s.leg === s.plan.legs.length - 1 && v < .1 && s.moved !== 0 && this.moved) this.finish('complete');
  }
  pedNear() { const c = this.s.car; return this.s.peds.some(p => (p.st === 'walk' || p.st === 'wait') && Math.hypot(p.x - c.x, p.z - c.z) < 20); }
  lead() { const s = this.s, c = s.car, fx = Math.cos(c.h), fz = Math.sin(c.h); let b = null; for (const o of s.cars) { if (Math.abs(o.y - c.y) > 3) continue; const dx = o.x - c.x, dz = o.z - c.z, f = dx * fx + dz * fz, r = Math.abs(-dx * fz + dz * fx); if (f > 0 && f < 60 && r < 1.7 && Math.cos(angd(o.h, c.h)) > .6) { const g = f - 4.65; if (!b || g < b.gap) b = { gap: g, o }; } } return b; }
  collide(v) {
    const s = this.s, c = s.car, C = o => { const x = Math.cos(o.h), z = Math.sin(o.h), d = o.L / 2 - .92; return [[o.x + x * d, o.z + z * d], [o.x, o.z], [o.x - x * d, o.z - z * d]]; }, me = C(c);
    const hit = (o, r) => { for (const a of me) for (const b of C(o)) if ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 < r * r) return true; return false; };
    for (const o of s.cars) if (Math.abs(o.x - c.x) < 7 && Math.abs(o.z - c.z) < 7 && Math.abs(o.y - c.y) < 3 && hit(o, 1.74)) { const ahead = (o.x - c.x) * Math.cos(c.h) + (o.z - c.z) * Math.sin(c.h); if (v < .4 || (ahead < -2 && o.v > v)) { o.dead = 1; continue; } o.dead = this.practice; this.on('crash'); return this.mark('follow', 'Collision with another vehicle', { critical: true, end: true }); }
    const es = s.loc.e ? [s.loc.e] : s.loc.node.edges; for (const e of es) for (const k of [1, -1]) for (const o of e.parked[k]) if (Math.abs(o.x - c.x) < 6 && Math.abs(o.z - c.z) < 6 && hit(o, 1.74) && v > .2) { this.on('crash'); return this.mark('follow', 'Hit a parked car', { critical: true, end: true }); }
    const f = c.front(1.2); for (const p of s.peds) if (p.st === 'walk') { const d = Math.min(Math.hypot(p.x - f.x, p.z - f.z), Math.hypot(p.x - c.x, p.z - c.z), Math.hypot(p.x - c.front().x, p.z - c.front().z)); if (d < 1.15 && v > .4) { this.on('crash'); return this.mark('traffic', 'Contact with a pedestrian', { critical: true, end: true }); } const ahead = (p.x - c.x) * Math.cos(c.h) + (p.z - c.z) * Math.sin(c.h); if (d < 2.3 && v > 2.2 && ahead > -1 && p.f > .03 && p.f < .97) this.mark('traffic', 'Failed to yield to a pedestrian', { critical: true, cool: 12 }); }
    if (v > .6) { const x = Math.cos(c.h), z = Math.sin(c.h); let off = 0; for (const [f, r] of [[1.4, .85], [1.4, -.85], [-1.35, .85], [-1.35, -.85]]) if (!s.onRoad(c.x + x * f - z * r, c.z + z * f + x * r)) off++; if (off) { this.offT2 = (this.offT2 || 0) + 1; if (this.offT2 > 2) { this.on('bump'); this.mark('turn', s.loc.e && s.loc.e.one ? 'Left the roadway' : 'Drove onto the curb', { critical: true, cool: 8, end: off >= 4 }); } } else this.offT2 = 0; }
    const L = s.loc; if (L.e && L.e.prof.raised && Math.abs(L.lat) < L.e.prof.c / 2 - .2 && L.s > L.e.stopA + 60 && L.s < L.e.len - L.e.stopB - 60 && v > .6) { this.on('bump'); this.mark('turn', 'Drove onto the median', { critical: true, cool: 8, end: true }); }
  }
  atLine(a, tn) {
    const s = this.s, t = s.t, v = a.crossV, c = s.car; this.enterT = t;
    if (a.ctl === 'stop' || a.ctl === 'all') {
      if (!a.stopped) { if (a.minSeen > 4 * MPH) this.mark('stop', 'Ran a stop sign', { critical: true }); else this.mark('stop', 'Rolling stop at a stop sign'); }
      else if (a.stopD > 6 * FT + 1 && !a.stopLead) this.mark('stop', 'Stopped more than 6 feet before the limit line'); else if (a.stopD < -.35) this.mark('stop', 'Stopped past the limit line');
    } else if (a.ctl === 'signal') {
      const l = s.map.light(a.n, a.e, t); a.light = l.c;
      if (l.c === 'r' && l.left < 1e9) {
        const C = s.map.light(a.n, a.e, t - (a.e.linkA ? 6 : .7)).c; if (a.e.linkA && this.viaTurn) { } else if ((C === 'y' || a.e.linkA && C === 'g') && (v > 3 || a.e.linkA)) { }
        else if (c.sig === 1 || tn === 'right') { if (NO_RED_TURN[a.n.id + ':' + a.e.other(a.n).id] && s.clock.ntor) this.mark('through', 'Turned right on red where it is prohibited', { critical: true }); else if (!a.stopped) this.mark('stop', a.minSeen > 4 * MPH ? 'Right on red without stopping' : 'Rolling right turn on red', { critical: a.minSeen > 4 * MPH }); a.rtor = true; }
        else this.mark('through', 'Ran a red light', { critical: true });
      }
    }
  }
  turnDone(e, n, f, ex) {
    const s = this.s, a = ex.ap; if (!a || a.n !== n) return; const tn = s.map.turn(e, n, f), t = s.t, dir = f.dirFrom(n), where = [e.name, f.name].filter(Boolean).join(' → ');
    this.enterT = t; this.viaTurn = tn !== 'straight'; if (n.free) return;
    if (f.one && dir < 0) this.mark('turn', 'Entered a one-way roadway the wrong way', { critical: true, where });
    const ct = a.crossT || t, rec = (x, T = 15) => ct - x < T && ct - x > -3, L = rec(a.lookL) || rec(this.hist.l, 8), R = rec(a.lookR) || rec(this.hist.r, 8), short = e.use < 25;
    if (a.rtor && tn !== 'right') this.mark('through', 'Ran a red light', { critical: true, where });
    if (tn !== 'straight') {
      s.stats.turns++; const sd = tn === 'right' ? 1 : -1, on = a.sig[sd], need = e.prof.rank === 0 ? 2 : Math.min(100 * FT, e.use > 40 ? e.use - 14 : Math.max(2.5, e.use * .35));
      if (on == null) this.mark('approach', `No signal for the ${tn} turn`, { where, cool: 3 }); else if (on < need - 2.5) this.mark('approach', `Signaled late for the ${tn} turn (less than 100 ft)`, { where, cool: 3 });
      if (!L || !R) this.mark('traffic', `Turned ${tn} without checking ${!L && !R ? 'both ways' : !L ? 'left' : 'right'}`, { where, cool: 3 });
      const N = e.prof.n, ln = a.lane, off = a.off; if (!short && off != null) { const right = e.off(N - 1) - 1.3, left = e.prof.c > 0 ? e.prof.w * .55 : e.off(0) + 1.5; if (tn === 'right' && off < right && e.prof.n > 1) this.mark('turn', 'Turned right from the wrong lane', { critical: true, where }); if (tn === 'left' && off > left && (e.prof.n > 1 || e.prof.c > 0)) this.mark('turn', 'Turned left from the wrong lane', { critical: true, where }); }
      if (tn === 'right' && e.prof.b && !(ct - (a.shR ?? -99) < 9)) this.mark('traffic', 'No blind-spot check before turning right across a bike lane', { critical: true, where });
      if (s.maxLat > 4.4) this.mark('turn', 'Took the turn too fast', { where });
      if (tn === 'right' && f.prof.n > 1 && f.use > 140) this.wide = { f, t };
    } else if (a.ctl === 'stop' || a.ctl === 'all') { if (!L || !R) this.mark('traffic', 'Left the stop sign without checking both ways', { where, cool: 3 }); }
    else if (a.ctl === 'signal' && !L && !R && !short) this.mark('through', 'Did not scan the intersection', { where, cool: 3 });
  }
  lanes(dt, e, dir, off, d, tn, v, nx) {
    const s = this.s, p = e.prof, t = s.t, N = p.n; if (p.rank === 0) return;
    let k = -2; const lo = e.one ? e.off(0) - p.w / 2 : p.c / 2; if (off < lo && !e.one) k = p.c > 0 && off > -p.c / 2 ? -1 : 0; else k = Math.min(N, Math.floor((off - lo) / p.w)); if (e.one) k = Math.max(0, Math.min(N - 1, k));
    const K = Math.min(k, N - 1); if (this.wide && this.wide.f === e && s.loc.s !== null) { const gone = dir > 0 ? s.loc.s - e.trimA : e.len - e.trimB - s.loc.s; if (gone > 9) { if (K < N - 1 && K >= 0) this.mark('turn', 'Wide right turn: finish in the right lane'); this.wide = null; } }
    if (s.lane == null) { s.lane = K; s.laneT = t; this.ctr = 0; }
    else if (K !== s.lane) { // crossed into another lane: needs to be clearly inside it
      const cen = e.off(K), inside = Math.abs(off - cen) < p.w * .36; if (inside) { const to = K < s.lane ? -1 : 1; this.laneChange(e, dir, to, K, d); s.lane = K; s.laneT = t; this.drift = 0; } else { this.drift += dt * (v > 2 ? 1 : 0); if (this.drift > 5) { this.mark('follow', 'Straddled the lane line', { cool: 12 }); this.drift = 0; } }
    } else this.drift = 0;
    const busy = s.curb.busy;
    if (p.b && k >= N && off < e.hr - p.p && v > 1) { this.bike += v * dt; if (this.bike > 61) { this.mark('follow', 'Drove more than 200 feet in a bike lane', { critical: true, cool: 20 }); this.bike = 0; } } else this.bike = 0;
    if (K === -1 && v > 1) { this.ctr += v * dt; if (this.ctr > 64 && tn !== 'left') { this.mark('follow', 'Drove more than 200 feet in the center turn lane', { critical: true, cool: 20 }); this.ctr = 0; } } else this.ctr = 0;
    if (!busy && p.p && off > e.hr - p.p + .5 && v > 2 && d > 30) { this.pk += dt; if (this.pk > 3) { this.mark('follow', 'Drove in the parking lane', { cool: 12 }); this.pk = 0; } } else this.pk = 0;
  }
  laneChange(e, dir, to, K, d) {
    const s = this.s, c = s.car, t = s.t, side = to < 0 ? 'left' : 'right', h = this.hist; this.lcT = t; s.stats.lc++;
    const on = this.sigOn[to]; if (on == null && !(this.offT && t - this.offT < 1.5)) this.mark('lane', `No signal before moving ${side}`, { cool: 3 }); else if (on != null && t - on < 1) this.mark('lane', 'Signaled too late before the lane change', { cool: 3 });
    if (t - (to < 0 ? h.ls : h.rs) > 9) this.mark('lane', `Moved ${side} without a blind-spot check`, { critical: true, cool: 3 });
    const fx = Math.cos(c.h), fz = Math.sin(c.h); for (const o of s.cars) { const dx = o.x - c.x, dz = o.z - c.z, f = dx * fx + dz * fz, r = -dx * fz + dz * fx; if (Math.abs(r) < 1.8 && Math.cos(angd(o.h, c.h)) > .5 && f < -4.6 && f > -8.5 && o.v > Math.abs(c.v) + 1) this.mark('lane', 'Cut off a vehicle while changing lanes', { critical: true, cool: 8 }); }
    const m = s.cmd; if (m && !m.done && m.dir === side) { m.done = true; m.state = 'done'; if (c.sig) m.cancelBy = t + 6; }
  }
  // ---------- instructions
  firstInstr() { const m = this.s.plan.mans[0], r = this.s.plan.mans[1]; this.say(`When you're ready, drive to the exit and turn ${m.type} onto ${nameOf(m.street)}.`, 2); this.s.said.add(m); this.s.cur = m; }
  manText(m, then) {
    const st = nameOf(m.street), ctl = m.node && this.s.map.control(m.node, this.s.plan.legs[m.legIn].e); let t;
    if (m.type === 'merge') t = `Merge onto ${m.street}.`; else if (m.type === 'exit') t = `Keep right and take the ${m.street}.`;
    else if (m.street.includes('ramp')) t = `Turn ${m.type} onto the freeway on-ramp.`; else if (m.street === 'CA-90 East') t = `Turn ${m.type} onto the CA-90 East ramp.`;
    else if (m.street === 'DMV lot') t = `Turn ${m.type} into the DMV lot.`; else t = (ctl === 'signal' ? 'At the light, turn ' : ctl === 'stop' || ctl === 'all' ? 'At the stop sign, turn ' : 'Turn ') + `${m.type} onto ${st}.`;
    if (then) t += ` Then ${then.street === 'DMV lot' ? `turn ${then.type} into the DMV lot` : `an immediate ${then.type} onto ${nameOf(then.street)}`}.`; return t;
  }
  instruct() {
    const s = this.s, P = s.plan, v = Math.abs(s.car.v), t = s.t, m = s.nextMan(); s.cur = m;
    if (s.curb.busy) return;
    const dist = m.s - s.S, i = P.mans.indexOf(m), nm = P.mans[i + 1], fw = s.loc.e && s.loc.e.one;
    if (!s.said.has(m) && !s.loc.node) {
      if (m.type === 'finish') { if (dist < 45) { s.said.add(m); this.say('Pull forward and stop. That completes the drive.', 2); } }
      else if (dist < Math.max(95, v * 8.5) * (fw ? 1.6 : 1) && !(s.cmd && !s.cmd.done && dist > 60)) { s.said.add(m); let th = null; if (nm && nm.type !== 'finish' && nm.type !== 'merge' && nm.s - m.s < 75) { th = nm; s.said.add(nm); } this.say(this.manText(m, th), 2); }
    }
    for (const c of P.cmds) if (!c.state && s.S >= c.s0 && s.S < c.s + c.sec * 0 + 250) { c.state = 'on'; c.end = Math.min(m.s - 25, c.s + 260); s.cmd = c; this.lcCmdT = t; this.say(`When it's safe, change one lane to the ${c.dir}.`, 2); }
    const c = s.cmd; if (c && !c.done && s.S > c.end) { c.done = true; c.state = 'missed'; this.mark('lane', `Did not complete the lane change to the ${c.dir}`); }
  }
  curbTask(dt, e, dir, d, v) {
    const s = this.s, K = s.curb, c = s.car, t = s.t, U = e.use;
    if (K.st === 'wait') { if (e.key !== s.route.curb || s.plan.legs[s.leg].e !== e) return; const gone = U - d; if (gone > Math.min(30, U * .16) && d > 78) { const pr = e.at(s.loc.s); Object.assign(K, { st: 'pull', busy: true, e, dir, s0: s.S, t0: t, h: Math.atan2(pr.dz * dir, pr.dx * dir) }); s.said.add(K); this.say('Pull over to the right and stop next to the curb.', 2); } else if (d <= 78 && gone > 30) K.st = 'done'; return; }
    if (K.st === 'pull') { if (c.sig === 1) K.sig = 1; if (this.hist.rs > K.t0 || this.hist.r > K.t0) K.look = 1; const g = this.curbGap(); if (v < .08 && g < 2.2 && t - K.t0 > 2) { if (!K.sig) this.mark('back', 'No signal before pulling over'); if (!K.look) this.mark('back', 'No traffic check before pulling over'); if (g > 3 * FT) this.mark('back', `Stopped ${(g / FT).toFixed(1)} feet from the curb (limit 3)`); K.st = 'pulled'; K.t1 = t; K.x = c.x; K.z = c.z; K.rev = 0; K.look = 0; this.say('Now back up in a straight line for three car lengths, staying within three feet of the curb. I’ll tell you when to stop.', 2); } else if (s.S - K.s0 > 130 || d < 14) { this.mark('back', 'Did not pull over when asked'); K.st = 'done'; K.busy = false; } return; }
    if (K.st === 'pulled' || K.st === 'back') { if (c.v < -.05) { if (K.st === 'pulled') { K.st = 'back'; K.t2 = t; if (!(t - this.hist.m < 3)) K.late = t; } const g = this.curbGap(); if (g > 3 * FT + .12) this.mark('back', 'Drifted more than 3 feet from the curb while backing', { cool: 60 }); if (v > 2.6) this.mark('back', 'Backed up too fast', { cool: 20 }); K.bt = (K.bt || 0) + dt; if (c.back) K.lk = (K.lk || 0) + dt; } K.rev = (c.x - K.x) * -Math.cos(K.h) + (c.z - K.z) * -Math.sin(K.h); if (K.rev > 12.9 && K.st === 'back') { if ((K.lk || 0) < K.bt * .55) this.mark('back', 'Did not look through the rear window while backing', { critical: (K.lk || 0) < .3 }); K.st = 'backed'; this.say('Stop there.', 2); } return; }
    if (K.st === 'backed') { if (v < .05) { K.st = 'resume'; K.t3 = t; this.hist.ls = this.hist.l = -99; K.off0 = s.loc.lat * dir; this.say('Good. When it’s safe, pull back into traffic and continue.', 2); } return; }
    if (K.st === 'resume') { if (c.sig === -1) K.sg = 1; if (s.loc.lat * dir < K.off0 - 1.1) { if (!K.sg) this.mark('back', 'No signal when pulling away from the curb'); if (this.hist.ls < K.t3) this.mark('back', 'Pulled away from the curb without a blind-spot check', { critical: true }); K.st = 'done'; K.busy = false; s.lane = null; this.enterT = t; } }
  }
}
