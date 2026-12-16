// The reference driver takes every route; fails if a drive can't be completed.
import { buildMap, MI } from '../src/map.js'; import { ROUTES } from '../src/routes.js'; import { Sim, Auto } from '../src/sim.js'; import { Exam } from '../src/exam.js';
let bad = 0;
for (const r of ROUTES) {
  const sim = new Sim(buildMap(), r, { seed: 4, t0: 68 }); let res = null; new Exam(sim, { practice: true, on: (t, d) => { if (t === 'done') res = d; } }); const au = new Auto(sim);
  while (!res && sim.t < 3600) sim.step(1 / 30, au.step(1 / 30));
  if (!res) bad++; console.log(r.id, res ? `finished ${(sim.stats.dist / MI).toFixed(2)} mi, ${res.errors} errors, ${res.critical} critical` : 'DID NOT FINISH');
}
process.exit(bad ? 1 : 0);
