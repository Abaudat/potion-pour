// Board space: 360 x 420. The flask swings along y≈26; drops are collected at y = 420.
// rows: full-width gate rows split into segments by posts: { y, segs: [[width, el|null, mult, { lock: hits }?], ...] } (widths sum to 360)
// movers: sliding gates on a rail: { x0, x1, y, w, el, m, period, phase? }
// walls / pads: [x1, y1, x2, y2]; pegs: [x, y, r?]; spinners: { x, y, len, speed }; dig: { x, y, w, h, hp }
// enemies: [type, count] in marching order (front first). Everyone spawns at the start.

export const ELEMENTS = ["fire", "frost", "storm"];
export const BEATS = { fire: "frost", frost: "storm", storm: "fire" };

export const ENEMIES = {
  imp:      { el: "fire",  hp: 8,    speed: 7,   scale: 0.62, img: "enemy_imp" },
  golem:    { el: "frost", hp: 30,   speed: 3.6, scale: 0.86, img: "enemy_golem" },
  wisp:     { el: "storm", hp: 4,    speed: 11,  scale: 0.56, img: "enemy_wisp", fly: true },
  brute:    { el: "fire",  hp: 24,   speed: 5,   scale: 0.8,  img: "enemy_brute" },
  wraith:   { el: "frost", hp: 12,   speed: 6,   scale: 0.7,  img: "enemy_wraith", fly: true, shield: 10 },
  knight:   { el: "prism", hp: 30,   speed: 5,   scale: 0.8,  img: "enemy_knight", cycle: 4 },
  bigGolem: { el: "frost", hp: 400,  speed: 2.4, scale: 1.6,  img: "enemy_golem", boss: true },
  bigBrute: { el: "fire",  hp: 700,  speed: 2.4, scale: 1.6,  img: "enemy_brute", boss: true },
  ogre:     { el: "storm", hp: 1400, speed: 2.2, scale: 1.8,  img: "enemy_ogre", boss: true },
};


import { generate } from "./gen.js";

// Level specs: boards are generated deterministically from a seed (chosen with tools/search.mjs so routes offer real colour choices).
// palette: elements available on gates (final shelf exits use distinct ones); mults: [first shelf, last shelf]
const SPECS = [
  { drops: 12, hpScale: 2.455, seed: 23, shelves: 4, palette: ["storm", "frost", "fire"], mults: [2, 3], mech: {}, enemies: [["imp", 18]] },
  { drops: 14, hpScale: 2.977, seed: 24, shelves: 4, palette: ["fire", "storm"], mults: [2, 3], mech: { mover: 2 }, enemies: [["imp", 8], ["golem", 6], ["imp", 8]] },
  { drops: 14, hpScale: 3.479, seed: 9, shelves: 4, palette: ["frost", "storm"], mults: [2, 4], mech: { dig: 1 }, enemies: [["wisp", 10], ["imp", 12]] },
  { drops: 16, hpScale: 5.721, seed: 23, shelves: 4, palette: ["frost", "fire", "storm"], mults: [2, 4], mech: { spinner: 2 }, enemies: [["wisp", 12], ["golem", 4], ["imp", 8]] },
  { drops: 18, hpScale: 2.455, seed: 24, boss: true, shelves: 4, palette: ["fire", "storm"], mults: [2, 3], lock: { m: 10, hits: 30, el: "fire", shelf: 2 }, mech: { spinner: 1 }, enemies: [["imp", 10], ["bigGolem", 1], ["imp", 8]] },
  { drops: 16, hpScale: 4.717, seed: 9, shelves: 4, palette: ["storm", "fire"], mults: [2, 4], lock: { m: 8, hits: 40, el: "storm" }, mech: { dig: 1, mover: 1 }, pads: 0.4, enemies: [["brute", 8], ["golem", 6], ["imp", 10]] },
  { drops: 18, hpScale: 1.851, seed: 24, shelves: 4, palette: ["fire", "storm", "frost"], mults: [2, 4], lock: { m: 6, hits: 36, el: "fire" }, mech: { spinner: 2 }, enemies: [["wraith", 10], ["imp", 10], ["wraith", 6]] },
  { drops: 18, hpScale: 4.682, seed: 8, shelves: 4, palette: ["fire", "frost", "storm"], mults: [3, 4], mech: { mover: 1, spinner: 1 }, enemies: [["knight", 6], ["golem", 6], ["knight", 6]] },
  { drops: 18, hpScale: 7.529, seed: 17, shelves: 4, palette: ["frost", "storm"], mults: [3, 4], lock: { m: 10, hits: 50, el: "frost" }, mech: {}, pads: 0.8, enemies: [["wisp", 16], ["brute", 6], ["wisp", 12]] },
  { drops: 22, hpScale: 11.158, seed: 11, boss: true, shelves: 4, palette: ["storm", "frost"], mults: [3, 4], lock: { m: 15, hits: 60, el: "storm", shelf: 1 }, mech: { dig: 1, spinner: 1 }, enemies: [["imp", 12], ["bigBrute", 1], ["brute", 8]] },
  { drops: 18, hpScale: 35.258, seed: 8, shelves: 4, palette: ["frost", "fire", "storm"], mults: [4, 6], mech: { mover: 1, spinner: 1 }, enemies: [["wisp", 16], ["golem", 10], ["wisp", 12]] },
  { drops: 18, hpScale: 6.300, seed: 8, shelves: 4, palette: ["storm", "fire"], mults: [3, 5], lock: { m: 10, hits: 70, el: "storm" }, mech: { dig: 2 }, enemies: [["brute", 10], ["imp", 16], ["brute", 8]] },
  { drops: 20, hpScale: 31.078, seed: 10, shelves: 5, palette: ["fire", "frost", "storm"], mults: [3, 6], mech: { spinner: 3 }, pads: 0.5, enemies: [["knight", 10], ["wraith", 8], ["knight", 8]] },
  { drops: 20, hpScale: 3.638, seed: 23, shelves: 4, palette: ["fire", "storm", "frost"], mults: [2, 4], lock: { m: 12, hits: 80, el: "fire" }, mech: { mover: 1, dig: 1, spinner: 1 }, enemies: [["wraith", 10], ["golem", 10], ["brute", 10], ["wisp", 10]] },
  { drops: 24, hpScale: 2.933, seed: 22, boss: true, shelves: 4, palette: ["frost", "fire", "storm"], mults: [2, 4], lock: { m: 20, hits: 100, el: "frost" }, mech: { mover: 1, spinner: 1 }, pads: 0.5, enemies: [["imp", 14], ["knight", 6], ["ogre", 1], ["wraith", 10]] },
];

export const SPEC_LIST = SPECS;
export function buildLevel(spec) { return { ...spec, ...generate(spec) }; }
export const LEVELS = SPECS.map(buildLevel);

export const ACTS = [[0, 5], [5, 10], [10, 15]];
