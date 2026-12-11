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

const row = (y, ...segs) => ({ y, segs });
const FUNNEL = [[0, 384, 34, 408], [360, 384, 326, 408]];
const pegLine = (y, x0, x1, step, r = 5) => { const p = []; for (let x = x0; x <= x1; x += step) p.push([x, y, r]); return p; };

export const LEVELS = [
  // ---------- 1: rows & ramps ----------
  {
    drops: 12, hpScale: 0.338,
    rows: [
      row(108, [120, "storm", 2], [120, "fire", 2], [120, "storm", 2]),
      row(236, [90, "frost", 2], [180, "storm", 3], [90, "frost", 2]),
      row(340, [180, "storm", 2], [180, "fire", 2]),
    ],
    walls: [[24, 150, 140, 186], [336, 150, 220, 186], [0, 280, 60, 300], [360, 280, 300, 300], ...FUNNEL],
    pegs: [[180, 160], [60, 200], [300, 200], ...pegLine(290, 120, 240, 60)],
    enemies: [["imp", 18]],
  },
  // ---------- 2: moving gates ----------
  {
    drops: 14, hpScale: 0.205,
    rows: [
      row(96, [90, "fire", 2], [90, "storm", 2], [90, "storm", 2], [90, "fire", 2]),
      row(300, [120, "fire", 3], [120, "frost", 2], [120, "fire", 3]),
    ],
    movers: [{ x0: 70, x1: 290, y: 172, w: 84, el: "fire", m: 3, period: 3 }],
    walls: [[0, 130, 40, 150], [360, 130, 320, 150], [0, 340, 50, 360], [360, 340, 310, 360], ...FUNNEL],
    pegs: [...pegLine(222, 30, 330, 50), ...pegLine(252, 55, 305, 50)],
    enemies: [["imp", 8], ["golem", 6], ["imp", 8]],
  },
  // ---------- 3: dig ----------
  {
    drops: 14, hpScale: 0.45,
    rows: [
      row(90, [120, "storm", 3], [120, "frost", 3], [120, "storm", 3]),
      row(318, [120, "frost", 2], [120, "storm", 4], [120, "frost", 2]),
    ],
    dig: [{ x: 0, y: 124, w: 360, h: 108, hp: 2 }],
    walls: [[120, 244, 120, 292], [240, 244, 240, 292], ...FUNNEL],
    pegs: [[60, 268], [180, 268], [300, 268], [60, 360], [300, 360]],
    enemies: [["wisp", 10], ["imp", 12]],
  },
  // ---------- 4: spinners ----------
  {
    drops: 16, hpScale: 0.778,
    rows: [
      row(88, [72, "frost", 2], [72, "storm", 2], [72, "frost", 3], [72, "storm", 2], [72, "frost", 2]),
      row(226, [120, "frost", 3], [120, "fire", 3], [120, "frost", 3]),
      row(336, [130, "frost", 2], [100, "frost", 5], [130, "fire", 2]),
    ],
    spinners: [{ x: 70, y: 156, len: 30, speed: 2.6 }, { x: 180, y: 156, len: 30, speed: -2.6 }, { x: 290, y: 156, len: 30, speed: 2.6 }],
    walls: [[8, 266, 128, 300], [352, 266, 232, 300], ...FUNNEL],
    pegs: [[125, 190], [235, 190], [30, 310], [330, 310]],
    enemies: [["wisp", 12], ["golem", 4], ["imp", 8]],
  },
  // ---------- 5: BOSS + locked gate ----------
  {
    drops: 18, hpScale: 0.963, boss: true,
    rows: [
      row(86, [120, "fire", 2], [120, "fire", 3], [120, "storm", 2]),
      row(200, [130, "fire", 2], [100, "fire", 10, { lock: 30 }], [130, "storm", 2]),
      row(332, [120, "fire", 3], [120, "storm", 3], [120, "fire", 3]),
    ],
    walls: [[0, 120, 128, 166], [360, 120, 232, 166], ...FUNNEL],
    spinners: [{ x: 70, y: 264, len: 28, speed: 2.6 }, { x: 290, y: 264, len: 28, speed: -2.6 }],
    pegs: [[180, 250], [150, 282], [210, 282], [30, 300], [330, 300]],
    enemies: [["imp", 10], ["bigGolem", 1], ["imp", 8]],
  },
  // ---------- 6 ----------
  {
    drops: 16, hpScale: 0.56,
    rows: [
      row(84, [90, "storm", 3], [90, "fire", 2], [90, "fire", 2], [90, "storm", 3]),
      row(300, [110, "storm", 3], [140, "storm", 8, { lock: 40 }], [110, "fire", 3]),
    ],
    dig: [{ x: 0, y: 112, w: 360, h: 48, hp: 2 }],
    movers: [{ x0: 70, x1: 290, y: 196, w: 76, el: "storm", m: 4, period: 2.8 }],
    walls: [[10, 236, 112, 270], [350, 236, 248, 270], ...FUNNEL],
    pads: [[0, 340, 26, 372], [360, 340, 334, 372]],
    pegs: [...pegLine(232, 150, 210, 30), [180, 352]],
    enemies: [["brute", 8], ["golem", 6], ["imp", 10]],
  },
  // ---------- 7 ----------
  {
    drops: 18, hpScale: 1.309,
    rows: [
      row(84, [72, "fire", 2], [72, "storm", 3], [72, "fire", 3], [72, "storm", 3], [72, "fire", 2]),
      row(210, [180, "fire", 3], [180, "fire", 3]),
      row(330, [90, "storm", 2], [180, "fire", 6, { lock: 36 }], [90, "storm", 2]),
    ],
    spinners: [{ x: 90, y: 148, len: 34, speed: 2.2 }, { x: 270, y: 148, len: 34, speed: -2.2 }],
    walls: [[180, 112, 180, 150], [6, 250, 96, 290], [354, 250, 264, 290], ...FUNNEL],
    pegs: [...pegLine(262, 140, 220, 40), [180, 178]],
    enemies: [["wraith", 10], ["imp", 10], ["wraith", 6]],
  },
  // ---------- 8 ----------
  {
    drops: 18, hpScale: 0.321,
    rows: [
      row(82, [120, "fire", 3], [120, "frost", 3], [120, "storm", 3]),
      row(196, [90, "storm", 2], [90, "fire", 4], [90, "frost", 4], [90, "storm", 2]),
      row(320, [120, "frost", 3], [120, "fire", 3], [120, "storm", 3]),
    ],
    movers: [{ x0: 60, x1: 300, y: 140, w: 70, el: "frost", m: 3, period: 2.4 }],
    spinners: [{ x: 180, y: 262, len: 40, speed: 2 }],
    walls: [[0, 236, 70, 262], [360, 236, 290, 262], [120, 290, 120, 306], [240, 290, 240, 306], ...FUNNEL],
    pegs: [[60, 290], [300, 290], [180, 360]],
    enemies: [["knight", 6], ["golem", 6], ["knight", 6]],
  },
  // ---------- 9 ----------
  {
    drops: 18, hpScale: 0.507,
    rows: [
      row(80, [90, "frost", 3], [90, "storm", 3], [90, "storm", 3], [90, "frost", 3]),
      row(330, [100, "frost", 4], [160, "frost", 10, { lock: 50 }], [100, "storm", 4]),
    ],
    pegs: [...pegLine(130, 30, 330, 40, 5), ...pegLine(160, 50, 310, 40, 5), ...pegLine(190, 30, 330, 40, 5), ...pegLine(220, 50, 310, 40, 5), ...pegLine(250, 30, 330, 40, 5)],
    pads: [[0, 280, 30, 310], [360, 280, 330, 310]],
    walls: [[60, 290, 100, 312], [300, 290, 260, 312], ...FUNNEL],
    enemies: [["wisp", 16], ["brute", 6], ["wisp", 12]],
  },
  // ---------- 10: BOSS ----------
  {
    drops: 22, hpScale: 0.264, boss: true,
    rows: [
      row(80, [90, "storm", 3], [90, "frost", 3], [90, "frost", 3], [90, "storm", 3]),
      row(214, [120, "storm", 3], [120, "storm", 15, { lock: 60 }], [120, "fire", 3]),
      row(340, [72, "storm", 2], [72, "frost", 4], [72, "storm", 5], [72, "frost", 4], [72, "storm", 2]),
    ],
    dig: [{ x: 0, y: 108, w: 120, h: 50, hp: 2 }, { x: 240, y: 108, w: 120, h: 50, hp: 2 }],
    walls: [[120, 160, 120, 186], [240, 160, 240, 186], [0, 172, 60, 192], [360, 172, 300, 192], ...FUNNEL],
    spinners: [{ x: 70, y: 278, len: 30, speed: 2.4 }, { x: 290, y: 278, len: 30, speed: -2.4 }],
    pegs: [[180, 262], [150, 296], [210, 296]],
    enemies: [["imp", 12], ["bigBrute", 1], ["brute", 8]],
  },
  // ---------- 11 ----------
  {
    drops: 18, hpScale: 2.918,
    rows: [
      row(78, [120, "fire", 5], [120, "frost", 5], [120, "storm", 5]),
      row(186, [90, "frost", 3], [90, "storm", 6], [90, "fire", 6], [90, "frost", 3]),
      row(322, [180, "storm", 5], [180, "frost", 5]),
    ],
    movers: [{ x0: 50, x1: 310, y: 252, w: 70, el: "frost", m: 8, period: 2.6 }],
    spinners: [{ x: 90, y: 130, len: 26, speed: 2.8 }, { x: 270, y: 130, len: 26, speed: -2.8 }],
    walls: [[180, 104, 180, 150], [0, 214, 40, 230], [360, 214, 320, 230], ...FUNNEL],
    pegs: [[180, 286], [60, 290], [300, 290]],
    enemies: [["wisp", 16], ["golem", 10], ["wisp", 12]],
  },
  // ---------- 12 ----------
  {
    drops: 18, hpScale: 0.374,
    rows: [
      row(78, [72, "storm", 3], [72, "fire", 5], [72, "storm", 5], [72, "fire", 5], [72, "storm", 3]),
      row(330, [90, "storm", 5], [180, "storm", 10, { lock: 70 }], [90, "fire", 5]),
    ],
    dig: [{ x: 0, y: 108, w: 360, h: 132, hp: 2 }],
    walls: [[90, 250, 90, 300], [270, 250, 270, 300], ...FUNNEL],
    pegs: [[45, 274], [180, 270], [315, 274]],
    enemies: [["brute", 10], ["imp", 16], ["brute", 8]],
  },
  // ---------- 13 ----------
  {
    drops: 20, hpScale: 2.943,
    rows: [
      row(78, [90, "fire", 5], [90, "frost", 5], [90, "storm", 5], [90, "fire", 5]),
      row(204, [120, "frost", 6], [120, "fire", 8], [120, "storm", 6]),
      row(334, [72, "fire", 3], [72, "storm", 6], [72, "frost", 8], [72, "fire", 6], [72, "storm", 3]),
    ],
    spinners: [{ x: 60, y: 140, len: 26, speed: 3 }, { x: 180, y: 140, len: 26, speed: -3 }, { x: 300, y: 140, len: 26, speed: 3 },
      { x: 120, y: 270, len: 26, speed: -3 }, { x: 240, y: 270, len: 26, speed: 3 }],
    pads: [[0, 240, 24, 268], [360, 240, 336, 268]],
    walls: FUNNEL,
    pegs: [[180, 270], [30, 300], [330, 300]],
    enemies: [["knight", 10], ["wraith", 8], ["knight", 8]],
  },
  // ---------- 14 ----------
  {
    drops: 20, hpScale: 2.118,
    rows: [
      row(76, [120, "fire", 5], [120, "storm", 6], [120, "frost", 5]),
      row(232, [100, "frost", 6], [160, "fire", 12, { lock: 80 }], [100, "storm", 6]),
      row(344, [120, "storm", 5], [120, "frost", 8], [120, "fire", 5]),
    ],
    movers: [{ x0: 60, x1: 300, y: 150, w: 70, el: "fire", m: 6, period: 2.2 }],
    dig: [{ x: 0, y: 166, w: 100, h: 36, hp: 3 }, { x: 260, y: 166, w: 100, h: 36, hp: 3 }],
    walls: [[100, 190, 150, 214], [260, 190, 210, 214], ...FUNNEL],
    spinners: [{ x: 180, y: 290, len: 36, speed: 2.4 }],
    pegs: [[40, 290], [320, 290], [100, 110], [260, 110]],
    enemies: [["wraith", 10], ["golem", 10], ["brute", 10], ["wisp", 10]],
  },
  // ---------- 15: FINAL BOSS ----------
  {
    drops: 24, hpScale: 15.08, boss: true,
    rows: [
      row(76, [90, "frost", 5], [90, "fire", 5], [90, "fire", 5], [90, "frost", 5]),
      row(196, [120, "frost", 6], [120, "frost", 20, { lock: 100 }], [120, "storm", 6]),
      row(338, [72, "frost", 5], [72, "storm", 8], [72, "frost", 10], [72, "storm", 8], [72, "frost", 5]),
    ],
    movers: [{ x0: 60, x1: 300, y: 136, w: 70, el: "frost", m: 6, period: 2.6 }],
    walls: [[0, 104, 110, 172], [360, 104, 250, 172], ...FUNNEL],
    spinners: [{ x: 80, y: 262, len: 30, speed: 2.6 }, { x: 280, y: 262, len: 30, speed: -2.6 }],
    pads: [[0, 300, 22, 326], [360, 300, 338, 326]],
    pegs: [[180, 262], [150, 294], [210, 294]],
    enemies: [["imp", 14], ["knight", 6], ["ogre", 1], ["wraith", 10]],
  },
];

export const ACTS = [[0, 5], [5, 10], [10, 15]];
