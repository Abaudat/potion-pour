// Board space: 360 x 420. The flask swings along y≈24; drops are collected at y = 420.
// Gate: { x, y, w, el: 'fire'|'frost'|'storm', m, move?: { dx, dy, period, phase }, lock?: { sx, sy, hits } }
// walls / pads: [x1, y1, x2, y2]; pegs: [x, y, r]; spinners: { x, y, len, speed };
// conveyors: { x1, x2, y, speed }; dig: { x, y, w, h, hp };
// waves: [time, type, count, gap]

export const ELEMENTS = ["fire", "frost", "storm"];
export const BEATS = { fire: "frost", frost: "storm", storm: "fire" };

export const ENEMIES = {
  imp:      { el: "fire",  hp: 8,    speed: 24, scale: 0.78, img: "enemy_imp" },
  golem:    { el: "frost", hp: 36,   speed: 10, scale: 1.0,  img: "enemy_golem" },
  wisp:     { el: "storm", hp: 4,    speed: 40, scale: 0.7,  img: "enemy_wisp", fly: true },
  brute:    { el: "fire",  hp: 30,   speed: 15, scale: 0.98, img: "enemy_brute" },
  wraith:   { el: "frost", hp: 16,   speed: 17, scale: 0.85, img: "enemy_wraith", fly: true, shield: 16 },
  knight:   { el: "prism", hp: 40,   speed: 14, scale: 0.95, img: "enemy_knight", cycle: 4 },
  bigGolem: { el: "frost", hp: 320,  speed: 6,  scale: 1.7,  img: "enemy_golem", boss: true },
  bigBrute: { el: "fire",  hp: 600,  speed: 6,  scale: 1.7,  img: "enemy_brute", boss: true },
  ogre:     { el: "storm", hp: 2600, speed: 4.5, scale: 1.9, img: "enemy_ogre", boss: true },
};

const g = (x, y, el, m, extra = {}) => ({ x, y, w: 70, el, m, ...extra });
const mv = (dx, period, phase = 0, dy = 0) => ({ move: { dx, dy, period, phase } });

// Common side funnels near the bottom so drops land in the cauldron mouth
const FUNNEL = [[0, 380, 40, 410], [360, 380, 320, 410]];

export const LEVELS = [
  // ---------- ACT I ----------
  { // 1 classic intro
    drops: 14, hpMul: 1, hpScale: 0.849,
    gates: [g(100, 150, "storm", 2), g(260, 150, "frost", 2), g(180, 290, "storm", 3)],
    walls: [[20, 210, 120, 240], [340, 210, 240, 240], ...FUNNEL],
    waves: [[1, "imp", 3, 2.5], [10, "imp", 3, 2]],
  },
  { // 2 fire vs frost
    drops: 18, hpMul: 1, hpScale: 0.377,
    gates: [g(80, 130, "fire", 2), g(280, 130, "storm", 2), g(180, 220, "frost", 2), g(110, 320, "fire", 3), g(260, 320, "storm", 3)],
    walls: [[150, 270, 210, 270], ...FUNNEL],
    pegs: [[180, 175, 7]],
    waves: [[1, "golem", 1, 0], [6, "imp", 3, 1.5], [14, "golem", 2, 5]],
  },
  { // 3 moving gates
    drops: 20, hpMul: 1, hpScale: 0.425,
    gates: [g(180, 120, "frost", 2, mv(110, 3.2)), g(100, 250, "frost", 3), g(260, 250, "fire", 3), g(180, 340, "frost", 2, mv(90, 2.4, 0.5))],
    walls: [[0, 180, 70, 200], [360, 180, 290, 200], ...FUNNEL],
    waves: [[1, "wisp", 3, 1.4], [9, "imp", 3, 1.5], [17, "wisp", 4, 1]],
  },
  { // 4 fast wisps, mixed
    drops: 22, hpMul: 1, hpScale: 0.425,
    gates: [g(70, 120, "fire", 2), g(290, 120, "frost", 2), g(180, 200, "frost", 3, mv(100, 2.8)), g(90, 310, "fire", 3), g(270, 310, "frost", 3)],
    walls: [[170, 255, 190, 255], [0, 250, 40, 260], [360, 250, 320, 260], ...FUNNEL],
    pegs: [[180, 260, 8]],
    waves: [[1, "wisp", 4, 1], [7, "golem", 2, 4], [14, "wisp", 5, 0.8], [20, "imp", 4, 1]],
  },
  { // 5 BOSS giant frost golem
    drops: 26, hpMul: 1, hpScale: 0.128, boss: true,
    gates: [g(180, 110, "fire", 2, mv(120, 3.6)), g(90, 210, "fire", 3), g(270, 210, "storm", 3), g(180, 300, "fire", 3, mv(100, 2.6, 0.25))],
    walls: [[150, 250, 210, 250], ...FUNNEL],
    waves: [[1, "bigGolem", 1, 0], [6, "imp", 3, 1.2], [16, "wisp", 3, 1]],
  },
  // ---------- ACT II ----------
  { // 6 dig
    drops: 22, hpMul: 2.2, hpScale: 0.272,
    gates: [g(90, 90, "storm", 3), g(270, 90, "fire", 3), g(180, 330, "storm", 5)],
    dig: [{ x: 20, y: 150, w: 320, h: 110, hp: 2 }],
    walls: [[0, 300, 120, 330], [360, 300, 240, 330], ...FUNNEL],
    waves: [[2, "brute", 2, 5], [8, "golem", 1, 0], [14, "brute", 2, 4], [22, "imp", 4, 1]],
  },
  { // 7 spinners
    drops: 24, hpMul: 2.2, hpScale: 0.224,
    gates: [g(80, 110, "frost", 3), g(280, 110, "storm", 3), g(180, 250, "storm", 4), g(80, 340, "frost", 3), g(280, 340, "storm", 5)],
    spinners: [{ x: 180, y: 160, len: 46, speed: 2.2 }, { x: 90, y: 270, len: 34, speed: -2.6 }, { x: 270, y: 270, len: 34, speed: 2.6 }],
    walls: FUNNEL,
    waves: [[1, "wisp", 4, 1], [6, "brute", 2, 4], [14, "wisp", 6, 0.7], [20, "brute", 2, 3]],
  },
  { // 8 locked gates
    drops: 24, hpMul: 2.2, hpScale: 0.199,
    gates: [g(90, 120, "fire", 3), g(270, 120, "storm", 3), g(180, 220, "fire", 5, { lock: { sx: 180, sy: 150, hits: 8 } }), g(90, 330, "fire", 3), g(270, 330, "storm", 4)],
    walls: [[110, 180, 140, 210], [250, 180, 220, 210], ...FUNNEL],
    waves: [[1, "golem", 2, 5], [8, "imp", 4, 1], [15, "golem", 2, 4], [22, "brute", 1, 0]],
  },
  { // 9 wraiths
    drops: 26, hpMul: 2.2, hpScale: 0.151,
    gates: [g(180, 110, "fire", 3, mv(110, 3)), g(80, 210, "storm", 3), g(280, 210, "fire", 4), g(180, 320, "fire", 4, mv(90, 2.2, 0.3))],
    dig: [{ x: 120, y: 245, w: 120, h: 36, hp: 2 }],
    walls: [[0, 270, 60, 290], [360, 270, 300, 290], ...FUNNEL],
    waves: [[1, "wraith", 3, 2.5], [10, "imp", 4, 1], [16, "wraith", 4, 2]],
  },
  { // 10 BOSS giant magma brute
    drops: 30, hpMul: 2.2, hpScale: 0.094, boss: true,
    gates: [g(90, 100, "storm", 3), g(270, 100, "frost", 3), g(180, 190, "storm", 5, { lock: { sx: 180, sy: 140, hits: 6 } }), g(180, 320, "storm", 4, mv(110, 2.8))],
    spinners: [{ x: 80, y: 250, len: 34, speed: 2.4 }, { x: 280, y: 250, len: 34, speed: -2.4 }],
    walls: FUNNEL,
    waves: [[1, "bigBrute", 1, 0], [8, "wisp", 4, 0.8], [20, "golem", 2, 4]],
  },
  // ---------- ACT III ----------
  { // 11 conveyors
    drops: 24, hpMul: 6, hpScale: 1.575,
    gates: [g(70, 100, "frost", 5), g(290, 100, "fire", 5), g(250, 250, "frost", 6), g(110, 350, "fire", 8)],
    conveyors: [{ x1: 20, x2: 220, y: 180, speed: 90 }, { x1: 150, x2: 340, y: 290, speed: -90 }],
    walls: FUNNEL,
    waves: [[1, "wisp", 5, 0.8], [7, "golem", 2, 3], [14, "wisp", 6, 0.6], [22, "golem", 2, 3]],
  },
  { // 12 pegs & bounce pads
    drops: 26, hpMul: 6, hpScale: 0.377,
    gates: [g(180, 110, "storm", 5), g(80, 280, "storm", 6), g(280, 280, "frost", 6), g(180, 360, "storm", 8, mv(90, 2.4))],
    pegs: [[90, 170, 6], [150, 170, 6], [210, 170, 6], [270, 170, 6], [120, 215, 6], [180, 215, 6], [240, 215, 6]],
    pads: [[0, 240, 30, 260], [360, 240, 330, 260]],
    walls: FUNNEL,
    waves: [[1, "brute", 3, 3], [8, "imp", 6, 0.7], [16, "brute", 3, 2.5], [24, "imp", 6, 0.6]],
  },
  { // 13 prism knights
    drops: 26, hpMul: 6, hpScale: 0.532,
    gates: [g(70, 120, "fire", 5), g(180, 120, "frost", 5), g(290, 120, "storm", 5), g(180, 260, "fire", 6, mv(120, 3)), g(100, 350, "frost", 6), g(260, 350, "storm", 6)],
    walls: [[0, 200, 50, 215], [360, 200, 310, 215], ...FUNNEL],
    waves: [[1, "knight", 2, 5], [10, "wisp", 4, 0.8], [16, "knight", 3, 4]],
  },
  { // 14 everything
    drops: 30, hpMul: 6, hpScale: 0.062,
    gates: [g(180, 90, "fire", 5, mv(120, 3.4)), g(80, 270, "frost", 6), g(280, 270, "storm", 6), g(180, 360, "fire", 10, { lock: { sx: 180, sy: 300, hits: 10 } })],
    dig: [{ x: 40, y: 140, w: 280, h: 48, hp: 2 }],
    spinners: [{ x: 180, y: 230, len: 40, speed: 2.4 }],
    conveyors: [{ x1: 230, x2: 350, y: 320, speed: -80 }, { x1: 10, x2: 130, y: 320, speed: 80 }],
    walls: FUNNEL,
    waves: [[1, "knight", 2, 4], [6, "wraith", 3, 2], [14, "brute", 2, 3], [20, "wisp", 6, 0.6], [26, "knight", 2, 3]],
  },
  { // 15 FINAL BOSS thunder ogre
    drops: 34, hpMul: 1, hpScale: 0.53, boss: true,
    gates: [g(90, 100, "frost", 5), g(270, 100, "fire", 5), g(180, 200, "frost", 6, mv(120, 3)), g(90, 330, "frost", 8), g(270, 330, "storm", 8), g(180, 270, "frost", 10, { lock: { sx: 180, sy: 240, hits: 12 } })],
    pegs: [[60, 260, 6], [300, 260, 6]],
    spinners: [{ x: 180, y: 150, len: 36, speed: -2 }],
    walls: FUNNEL,
    waves: [[1, "ogre", 1, 0], [6, "imp", 6, 0.7], [16, "wraith", 3, 2], [26, "knight", 2, 3]],
  },
];

export const ACTS = [[0, 5], [5, 10], [10, 15]];
