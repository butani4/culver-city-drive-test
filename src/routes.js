import { MI, MPH } from './map.js';
export const ROUTES = [
  { id: 'A', title: 'Centinela – Marcasel loop', via: 'dCor dPur lcPur lcBer wBer wCen pCen pMar kMar kEas pEas pGlo wGlo wCor dCor dPur', curb: 'kMar-kEas',
    note: 'Two sources list this route turn for turn. Long run on Washington for lane changes, then a 25 mph stretch on Washington Pl.',
    src: [['dpzhai.com, route 1', 'https://dpzhai.com/culver-city-dmv/'], ['driving-test-centre.com, route 1', 'https://www.driving-test-centre.com/dmv-ca-culver-city-driving-test-routes.php']] },
  { id: 'B', title: 'Elenda – Sepulveda loop', via: 'dCor dPur wPur wEle bcEle bcLin lcLin lcSep wSep wMcL hMcL hAlb wAlb wPur dPur dCor', curb: 'hMcL-hAlb',
    note: 'No right on red at Elenda on weekday mornings and afternoons. Includes the jog from Big Culver to Little Culver.',
    src: [['dpzhai.com, route 2', 'https://dpzhai.com/culver-city-dmv/']] },
  { id: 'C', title: 'Venice – Coolidge loop', via: 'dCor dPur lcPur lcBer bcBer bcIng wIng wCen vCen vCoo mCoo mAlb pAlb pGlo wGlo wCor dCor dPur', curb: 'mCoo-mMcL',
    note: 'The busiest one: three lanes and a bike lane on Venice, then narrow residential streets.',
    src: [['driving-test-centre.com, route 2', 'https://www.driving-test-centre.com/dmv-ca-culver-city-driving-test-routes.php']] },
  { id: 'D', title: 'Marshall – Braddock loop', via: 'dCor dPur wPur wMcL pMcL pCen cMar mdMs mdCdr iCdr iBra sBra bcSla bcBer lcBer lcPur dPur dCor', curb: 'mdMs-mdCdr',
    note: 'Lots of turns south of Culver Blvd. Published as a mock route with distances for every step.',
    src: [['dmvdrivingtestroutes.com, map 01', 'https://www.dmvdrivingtestroutes.com/california/culver-city-dmv']] },
  { id: 'E', title: '405 / Marina Freeway loop', via: 'dCor dPur wPur wSaw sawR mg ex iW mOff alMin bcAll bcX xE s90E sB sA wSep wPur dPur dCor', curb: null, fwy: 1,
    note: 'Freeway sample from a commercial route seller. The DMV scores freeway driving only on supplemental tests, so treat it as extra practice.',
    src: [['drivetestroutes.com sample', 'https://www.drivetestroutes.com/en-us/products/culver-city-dmv-driving-test-routes']] },
  { id: 'F', title: 'Short Ave – CA-90 loop', via: 'dCor dPur wPur wCen cSho alMin mOn xE s90E sB sA wSep wPur dPur dCor', curb: 'cSho-alMin', fwy: 1,
    note: 'Practice loop with one freeway leg on the 90. Extra practice, like route E.',
    src: [['dmvroutes.com practice loop', 'https://dmvroutes.com/california/culver-city/']] },
];

export function expand(map, via) { // turning nodes -> directed legs
  const ids = via.split(' '), legs = [];
  for (let i = 0; i < ids.length - 1; i++) {
    const A = map.nodes[ids[i]], B = map.nodes[ids[i + 1]];
    let found = null;
    const streets = new Set(A.edges.map(e => e.street));
    for (const st of streets) for (const first of A.edges.filter(e => e.street === st)) {
      let n = A, e = first, run = [];
      while (e) { const dir = e.dirFrom(n); if (e.one && dir < 0) break; run.push({ e, dir }); n = e.other(n); if (n === B) { if (!found || run.length < found.length) found = run; break; } e = n.edges.find(f => f !== e && f.street === st); }
    }
    if (!found) throw new Error('no street joins ' + ids[i] + ' and ' + ids[i + 1]);
    legs.push(...found);
  }
  return legs;
}
const endNode = l => l.dir > 0 ? l.e.b : l.e.a, startNode = l => l.dir > 0 ? l.e.a : l.e.b;
export { endNode, startNode };

// Directed-edge Dijkstra, used when the driver leaves the route
export function reroute(map, from, goals) {
  const key = l => l.e.id * 2 + (l.dir > 0 ? 1 : 0), goal = new Map(goals.map((g, i) => [key(g), i]));
  const dist = new Map([[key(from), 0]]), prev = new Map(), open = [[0, from]], done = new Set();
  while (open.length) {
    open.sort((a, b) => a[0] - b[0]); const [d, l] = open.shift(), k = key(l); if (done.has(k)) continue; done.add(k);
    if (goal.has(k) && k !== key(from)) { const p = [l]; let c = k; while (prev.has(c)) { const q = prev.get(c); p.unshift(q); c = key(q); } return { legs: p, join: goal.get(k) }; }
    const n = endNode(l);
    for (const f of map.exits(n, l.e)) { const m = { e: f, dir: f.dirFrom(n) }, nd = d + f.len; if (f.deco || f.prof.rank === 0 && !goal.has(key(m))) continue; if (nd < (dist.get(key(m)) ?? 1e12)) { dist.set(key(m), nd); prev.set(key(m), l); open.push([nd, m]); } }
  }
  return null;
}

const sm = f => { f = Math.max(0, Math.min(1, f)); return f * f * (3 - 2 * f); };
export function bez(p, q, n = 16) { // connector between two poses
  const D = Math.hypot(q.x - p.x, q.z - p.z), dot = p.dx * q.dx + p.dz * q.dz, k = D * (dot > .8 ? .4 : .39 + .16 * Math.max(0, dot));
  const a = { x: p.x + p.dx * k, z: p.z + p.dz * k }, b = { x: q.x - q.dx * k, z: q.z - q.dz * k }, out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push({ x: u * u * u * p.x + 3 * u * u * t * a.x + 3 * u * t * t * b.x + t * t * t * q.x, z: u * u * u * p.z + 3 * u * u * t * a.z + 3 * u * t * t * b.z + t * t * t * q.z, y: p.y + (q.y - p.y) * t }); }
  return out;
}

// Lane-accurate plan: path samples, manoeuvres, lane-change commands
export function buildPlan(map, legs, opt = {}) {
  const startS = opt.startS ?? 0, endS = opt.endS ?? null;
  const secs = []; let cur = { legs: [legs[0]], i0: 0 };
  for (let i = 1; i < legs.length; i++) {
    const n = startNode(legs[i]), t = map.turn(legs[i - 1].e, n, legs[i].e);
    if (t !== 'straight') { cur.end = t; cur.node = n; cur.next = legs[i]; secs.push(cur); cur = { legs: [legs[i]], i0: i, begin: t }; } else cur.legs.push(legs[i]);
  }
  cur.end = 'finish'; secs.push(cur);
  const path = [], mans = [], cmds = []; let S = 0, lastPose = null;
  const push = (p, m) => { const l = path[path.length - 1]; if (l) { const d = Math.hypot(p.x - l.x, p.z - l.z); if (d < .05) return; S += d; } path.push({ x: p.x, z: p.z, y: p.y, s: S, ...m }); };
  secs.forEach((sec, si) => {
    const L0 = sec.legs[0].e, LN = sec.legs[sec.legs.length - 1], nl = LN.e.prof.n, fw = L0.one && L0.pn !== 'ramp';
    let a = si === 0 ? (opt.lane ?? L0.prof.n - 1) : sec.begin === 'left' ? 0 : L0.prof.n - 1;
    const pocket = sec.end === 'left' && LN.e.prof.c > 0, z = sec.end === 'left' ? 0 : nl - 1;
    // usable d-range of each leg along the section
    let D = 0; const rng = sec.legs.map((l, i) => { const g0 = l.dir > 0 ? l.e.trimA : l.e.trimB, g1 = l.dir > 0 ? l.e.trimB : l.e.trimA; let lo = D + g0, hi = D + l.e.len - g1; if (si === 0 && i === 0) lo = D + Math.max(g0, startS); const r = { D, lo, hi, l }; D += l.e.len; return r; });
    const first = rng[0].lo, last = rng[rng.length - 1], stopD = last.hi - ((LN.dir > 0 ? LN.e.stopB : LN.e.stopA) - (LN.dir > 0 ? LN.e.trimB : LN.e.trimA)), span = stopD - first;
    const T = fw ? 130 : 48, ev = [];
    const place = (target, min, max) => { let best = null; for (const r of rng) { const lo = Math.max(r.lo + 10, min), hi = Math.min(r.hi - 10 - T, max - T); if (hi < lo) continue; const d = Math.max(lo, Math.min(hi, target)); if (!best || Math.abs(d - target) < Math.abs(best - target)) best = d; } return best; };
    const uni = sec.legs.every(l => l.e.prof.n === L0.prof.n) ? L0.prof.n : 1;
    let k = a; const lim = stopD - (pocket ? 75 : 45);
    const add = (d, to, say) => { if (d == null) return false; const sh = opt.shift?.[si + ':' + ev.length]; if (sh) { const q = place(d + sh, d, lim); if (q != null) d = q; } ev.push({ d, from: k, to, T, key: si + ':' + ev.length }); if (say) cmds.push({ sec: si, d, dir: to < k ? 'left' : 'right', fw }); k = to; return true; };
    if (uni > 1 && sec.end !== 'finish') {
      const long = span > (fw ? 900 : 480);
      if (a !== z) { // must migrate lanes before the turn
        const st = Math.sign(z - a), cnt = Math.abs(z - a); for (let j = 0; j < cnt; j++) { const t = first + span * (.3 + .3 * j); add(place(t, ev.length ? ev[ev.length - 1].d + T + 25 : first + 25, lim), k + st, true); }
        if (k !== z && span < 480) { ev.length = 0; cmds.splice(0, cmds.length, ...cmds.filter(c => c.sec !== si)); k = a; const T2 = Math.min(40, span * .5); ev.push({ d: Math.min(first + 6, lim), from: a, to: pocket ? -1 : z, T: T2, quick: 1 }); k = pocket ? -1 : z; }
      } else if (long) {
        const st = a === 0 ? 1 : -1, d1 = place(first + span * .28, first + 40, lim), d2 = d1 && place(first + span * .6, d1 + T + (fw ? 250 : 90), lim);
        if (d1 && d2) { add(d1, a + st, true); const q = place(first + span * .6, ev[0].d + T + (fw ? 250 : 90), lim); add(q, a, true); }
      }
    }
    if (pocket && k >= 0) { const r = last, U = stopD - r.lo, t2 = Math.min(30, U * .45), d = Math.max(r.lo + 2, stopD - t2 - Math.min(32, U * .35)); ev.push({ d, from: k, to: -1, T: t2, pocket: 1 }); k = -1; }
    if (sec.end === 'exit' || sec.end === 'merge') k = nl - 1;
    const laneAt = d => { let v = a; for (const q of ev) if (d >= q.d) v = q.from + (q.to - q.from) * sm((d - q.d) / q.T); return v; };
    sec.ev = ev; sec.S0 = S;
    const dToS = [];
    rng.forEach((r, i) => {
      const { e, dir } = r.l, hiD = (sec.end === 'finish' && i === rng.length - 1 && endS != null) ? Math.min(r.hi, r.D + endS) : r.hi;
      const pose = d => { const s = dir > 0 ? d - r.D : e.len - (d - r.D); return e.pos(s, dir, e.offF(laneAt(d))); };
      const leg = sec.i0 + i, p0 = pose(r.lo);
      if (lastPose) { const c = bez(lastPose, p0, lastPose.free ? 14 : 18), nd = startNode(r.l); for (let q = 1; q < c.length; q++) push(c[q], { leg, node: nd.id, sec: si }); }
      for (let d = r.lo; ; d += 2) { const dd = Math.min(d, hiD); push(pose(dd), { leg, sec: si, d: dd }); dToS.push([dd, S]); if (dd >= hiD) break; }
      lastPose = pose(hiD); lastPose.free = endNode(r.l).free;
    });
    const StoD = d => { let i = 0; while (i < dToS.length - 1 && dToS[i + 1][0] < d) i++; const [d0, s0] = dToS[i], q = dToS[Math.min(i + 1, dToS.length - 1)]; return q[0] > d0 ? s0 + (q[1] - s0) * Math.max(0, Math.min(1, (d - d0) / (q[0] - d0))) : s0; };
    sec.toS = StoD;
    ev.forEach(q => { q.s = StoD(q.d); q.s1 = StoD(q.d + q.T); });
    cmds.filter(c => c.sec === si).forEach(c => { c.s = StoD(c.d); c.s0 = StoD(Math.max(first, c.d - (fw ? 190 : 85))); });
    if (sec.end !== 'finish') mans.push({ type: sec.end, node: sec.node, s: StoD(stopD), street: sec.next.e.name, legIn: sec.i0 + sec.legs.length - 1, legOut: sec.i0 + sec.legs.length, sec: si, after: StoD(first) });
    else mans.push({ type: 'finish', s: S, sec: si, street: 'DMV lot', legIn: legs.length - 1 });
  });
  for (const m of mans.concat(legs.map((l, i) => ({ legIn: i })))) { // arrive slowly at stop-controlled limit lines
    const l = legs[m.legIn], n = endNode(l), c = map.control(n, l.e); if (c !== 'stop' && c !== 'all') continue;
    let q = -1; for (let i = path.length - 1; i >= 0; i--) if (path[i].leg === m.legIn && !path[i].node) { q = i; break; } if (q < 0) continue;
    const back = (l.dir > 0 ? l.e.stopB - l.e.trimB : l.e.stopA - l.e.trimA) + 2.35; for (let i = q; i >= 0 && path[q].s - path[i].s <= back + 1; i--) path[i].slow = 2.2;
  }
  // curvature-limited target speed, then backward pass
  for (let i = 0; i < path.length; i++) {
    const p = path[i], a = path[Math.max(0, i - 2)], b = path[Math.min(path.length - 1, i + 2)];
    const h1 = Math.atan2(p.z - a.z, p.x - a.x), h2 = Math.atan2(b.z - p.z, b.x - p.x); let dh = Math.abs(h2 - h1); if (dh > Math.PI) dh = 2 * Math.PI - dh;
    const ds = (Math.hypot(p.x - a.x, p.z - a.z) + Math.hypot(b.x - p.x, b.z - p.z)) / 2, kap = i > 1 && i < path.length - 3 && ds > .1 ? dh / ds : 0; p.kap = kap;
    p.v = Math.min(legs[p.leg].e.mph * MPH * .965, kap > .004 ? Math.sqrt(2.0 / kap) : 99, p.slow || 99);
  }
  path[path.length - 1].v = 0;
  for (let i = path.length - 2; i >= 0; i--) path[i].v = Math.min(path[i].v, Math.sqrt(path[i + 1].v ** 2 + 2 * 1.7 * (path[i + 1].s - path[i].s)));
  return { legs, secs, path, mans, cmds, length: S };
}
export const miles = m => m / MI;
