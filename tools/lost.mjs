globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.document = { documentElement: {}, querySelectorAll: () => [] };
const { Game } = await import("../js/game.js");
const { SPEC_LIST, buildLevel } = await import("../js/levels.js");
const li = +process.argv[2] - 1, seed = +process.argv[3];
const L = buildLevel({ ...SPEC_LIST[li], seed, enemies: [] });
for (let x = 40; x <= 320; x += 14) {
  const g = new Game(L, li, {}, () => {});
  g.update(1 / 60);
  const d0 = g.newDrop(x, 46, 0, 80, null, 1, 0); g.drops.push(d0);
  let lastPos = null, removedAt = null;
  for (let k = 0; k < 60 * 9 && g.drops.length; k++) { lastPos = g.drops.map(d => [d.x.toFixed(0), d.y.toFixed(0), d.still.toFixed(1)]); g.update(1 / 60); }
  const q = g.queue, sum = q.fire + q.frost + q.storm + q.none;
  if (!sum) console.log("x", x, "last", JSON.stringify(lastPos));
}
