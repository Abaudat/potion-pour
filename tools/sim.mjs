// Headless balance sim: node tools/sim.mjs
globalThis.localStorage = { getItem: () => null, setItem() {} };

globalThis.document = { documentElement: {}, querySelectorAll: () => [] };
const { Game } = await import("../js/game.js");
const { LEVELS } = await import("../js/levels.js");

function run(i, strat, seed) {
  let r = seed; Math.random = () => { r = (r * 16807) % 2147483647; return (r - 1) / 2147483646; };
  let res = null;
  const g = new Game(LEVELS[i], i, {}, (x) => (res = x));
  let t = 0, nextTap = 0.5;
  const gates = LEVELS[i].gates;
  while (!res && t < 240) {
    g.update(1 / 60); t += 1 / 60;
    if (t >= nextTap) {
      if (strat === "spam") { g.pour(); nextTap = t + 0.25; }
      else if (strat === "steady") { g.pour(); nextTap = t + 1.2; }
      else if (strat === "aim") {
        // pour when the flask is above the gate whose element hurts the closest enemy most
        const e = g.closestEnemy();
        const target = e ? (e.def.el === "prism" ? e.el : e.def.el) : null;
        const want = { frost: "fire", storm: "frost", fire: "storm" }[target];
        const top = g.gates.filter((x) => !x.locked).sort((a, b) => a.y - b.y);
        const best = top.find((x) => x.el === want) || top[0];
        if (e && best && Math.abs(g.flaskX - best.x) < 14) { g.pour(); nextTap = t + 0.5; }
        else nextTap = t + 1 / 60;
      }
    }
  }
  return res ? `${res.win ? "W" : "L"}${res.stars}${res.win ? "" : res.reason[0]} left=${res.dropsLeft} t=${t.toFixed(0)}` : "timeout";
}

for (let i = 0; i < LEVELS.length; i++) {
  const out = [];
  for (const s of ["spam", "steady", "aim"]) out.push(s + ":" + [1, 2].map((sd) => run(i, s, sd * 7919)).join(" | "));
  console.log(`L${i + 1}  ` + out.join("   "));
}
