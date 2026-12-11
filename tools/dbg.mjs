globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.document = { documentElement: {}, querySelectorAll: () => [] };
const { Game } = await import("../js/game.js");
const { LEVELS } = await import("../js/levels.js");
const i = +process.argv[2] || 0, sc = +process.argv[3] || 0.05;
let res = null;
const g = new Game({ ...LEVELS[i], hpScale: sc }, i, {}, (x) => (res = x));
let t = 0, next = 0.5, poured = 0;
while (!res && t < 120) {
  g.update(1 / 60); t += 1 / 60;
  if (t > next && g.dropsLeft > 0) { g.pour(); poured++; next = t + 1.5; }
  if (Math.abs(t % 3) < 1 / 60) console.log(t.toFixed(0), "left", g.dropsLeft, "drops", g.drops.length, "q", JSON.stringify(g.queue), "bolts", g.bolts.length, "alive", g.enemies.filter(e => !e.dead).length, "front", Math.min(...g.enemies.filter(e=>!e.dead).map(e => e.x)).toFixed(0), "pend", g.enemies.filter(e=>!e.dead).slice(0,3).map(e=>e.pending.toFixed(1)+"/"+e.hp.toFixed(1)).join(","));
}
console.log(res);
