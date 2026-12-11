// Seed search: node tools/search.mjs <level> [maxSeed]
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.document = { documentElement: {}, querySelectorAll: () => [] };
const { Game } = await import("../js/game.js");
const { SPEC_LIST, buildLevel } = await import("../js/levels.js");
const li = +process.argv[2] - 1, maxSeed = +(process.argv[3] || 30);
const spec = SPEC_LIST[li];
const CH = { fire: "F", frost: "I", storm: "S", none: "." };

export function evalSeed(seed) {
  const L = buildLevel({ ...spec, seed, enemies: [] });
  const share = { fire: 0, frost: 0, storm: 0, none: 0 };
  let line = "", stuck = 0, total = 0, mult = 0, n = 0;
  for (let x = 40; x <= 320; x += 18) {
    const g = new Game(L, li, {}, () => {});
    g.update(1 / 60);
    g.drops.push(g.newDrop(x, 46, 0, 80, null, 1, 0));
    for (let k = 0; k < 60 * 7 && g.drops.length; k++) g.update(1 / 60);
    const q = g.queue, sum = q.fire + q.frost + q.storm + q.none;
    stuck += g.drops.reduce((a, d) => a + d.w, 0); total += sum + g.drops.length;
    let best = "none", bv = -1;
    for (const k in q) if (q[k] > bv) { bv = q[k]; best = k; }
    if (sum) { share[best]++; line += CH[best]; } else line += "x";
    mult += sum; n++;
  }
  const minShare = Math.min(...spec.palette.map((e) => share[e] / n));
  const lost = line.split("x").length - 1;
  const score = minShare - (stuck / Math.max(1, total)) * 2 - lost * 0.03 - share.none / n;
  return { seed, score, line, minShare, stuck, lost, avg: mult / n };
}

const res = [];
for (let s = 1; s <= maxSeed; s++) res.push(evalSeed(s));
res.sort((a, b) => b.score - a.score);
for (const r of res.slice(0, 4)) console.log(`L${li + 1} seed=${r.seed} score=${r.score.toFixed(2)} ${r.line} min=${(r.minShare * 100).toFixed(0)}% stuck=${r.stuck.toFixed(0)} lost=${r.lost} avg=${r.avg.toFixed(1)}`);
