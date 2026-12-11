// Route checker: which element reaches the cauldron for each flask x. node tools/routes.mjs [level]
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.document = { documentElement: {}, querySelectorAll: () => [] };
const { Game } = await import("../js/game.js");
const { LEVELS } = await import("../js/levels.js");
const only = process.argv[2] ? [+process.argv[2] - 1] : LEVELS.map((_, i) => i);
const CH = { fire: "F", frost: "I", storm: "S", none: "." };
for (const i of only) {
  let line = "", tot = { fire: 0, frost: 0, storm: 0, none: 0 }, lost = 0;
  for (let x = 12; x <= 348; x += 8) {
    const g = new Game({ ...LEVELS[i], enemies: [] }, i, {}, () => {});
    g.update(1 / 60);
    g.drops.push(g.newDrop(x, 46, 0, 80, null, 1, 0));
    for (let k = 0; k < 60 * 14 && g.drops.length; k++) g.update(1 / 60);
    const q = g.queue, sum = q.fire + q.frost + q.storm + q.none;
    let best = "none", bv = -1;
    for (const k in q) if (q[k] > bv) { bv = q[k]; best = k; }
    line += sum ? CH[best] : "x";
    for (const k in q) tot[k] += q[k];
    lost += g.drops.length;
  }
  const all = tot.fire + tot.frost + tot.storm + tot.none;
  const pct = (v) => Math.round((100 * v) / (all || 1));
  console.log(`L${i + 1}`.padEnd(4), line, ` F${pct(tot.fire)} I${pct(tot.frost)} S${pct(tot.storm)} N${pct(tot.none)}  avg x${(all / 43).toFixed(1)}  stuck:${lost}`);
}
