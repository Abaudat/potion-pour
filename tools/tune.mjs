// Auto-tune per-level hpScale so the aiming bot wins with ~40% drops left. node tools/tune.mjs
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.document = { documentElement: {}, querySelectorAll: () => [] };
const { Game } = await import("../js/game.js");
const { LEVELS } = await import("../js/levels.js");

function run(L, i, seed, strat = "aim") {
  let r = seed; Math.random = () => { r = (r * 16807) % 2147483647; return (r - 1) / 2147483646; };
  let res = null;
  const g = new Game(L, i, {}, (x) => (res = x));
  let t = 0, nextTap = 0.5;
  while (!res && t < 300) {
    g.update(1 / 60); t += 1 / 60;
    if (t < nextTap) continue;
    if (strat === "steady") { g.pour(); nextTap = t + 1.0; continue; }
    const e = g.closestEnemy();
    const target = e ? (e.def.el === "prism" ? e.el : e.def.el) : null;
    const want = { frost: "fire", storm: "frost", fire: "storm" }[target];
    const open = g.gates.filter((x) => !x.locked).sort((a, b) => a.y - b.y);
    const best = open.find((x) => x.el === want && x.y < 130) || open.find((x) => x.el === want) || open[0];
    if (e && best && Math.abs(g.flaskX - best.x) < 14) { g.pour(); nextTap = t + 0.45; } else nextTap = t + 1 / 60;
  }
  return res || { win: false, dropsLeft: 0, reason: "timeout" };
}

function score(L, i) {
  let left = 0, wins = 0;
  for (const sd of [11, 222, 3333, 44444]) { const r = run(L, i, sd); if (r.win) { wins++; left += r.dropsLeft / L.drops; } }
  return { wins, left: left / 4 };
}

const out = [];
const only = process.argv[2] ? [+process.argv[2] - 1] : LEVELS.map((_, i) => i);
for (const i of only) {
  let lo = 0.02, hi = 40;
  for (let k = 0; k < 10; k++) {
    const mid = Math.sqrt(lo * hi);
    const s = score({ ...LEVELS[i], hpScale: mid }, i);
    if (s.wins >= 3 && s.left >= 0.45) lo = mid; else hi = mid;
  }
  const L = { ...LEVELS[i], hpScale: +lo.toFixed(3) };
  const s = score(L, i);
  const st = run(L, i, 5, "steady");
  out.push(lo.toFixed(3));
  console.log(`L${i + 1} hpScale=${lo.toFixed(3)} aimWins=${s.wins}/4 left=${(s.left * 100).toFixed(0)}%  steady=${st.win ? "W" + st.stars : "L-" + st.reason}`);
}
console.log(JSON.stringify(out));
