import { ENEMIES, BEATS, ELEMENTS } from "./levels.js";
import { sfx } from "./audio.js";
import { t } from "./i18n.js";

export const W = 360, H = 640;
export const LANE_H = 220;           // battle lane height (top)
export const BOARD_Y = LANE_H;       // board origin in screen space
export const BOARD_H = H - LANE_H;   // 420
const GROUND_Y = 196;
const CAULDRON_X = 50;
const REACH_X = 92;

const GRAV = 640, R = 4.4, MAX_V = 760, CAP = 600;
const CELL = 12;
const GATE_H = 22;
const HASH = 10;

export const COLORS = {
  fire:  { main: "#FF6A2B", core: "#FFE0A0", dark: "#C8321E", deep: "#7A1A10" },
  frost: { main: "#3FD3F5", core: "#E8FDFF", dark: "#2380C8", deep: "#123E7A" },
  storm: { main: "#A86BFF", core: "#F6E6FF", dark: "#5B2FB0", deep: "#2E1470" },
  none:  { main: "#FFD35C", core: "#FFFBE0", dark: "#C89020", deep: "#6A4A10" },
  prism: { main: "#FFFFFF", core: "#FFFFFF", dark: "#888888", deep: "#444444" },
};

export function damageMult(el, target) {
  if (!el || target === "prism") return 1;
  if (BEATS[el] === target) return 2;
  if (BEATS[target] === el) return 0.5;
  return 1;
}

// ---------- caches ----------
const glowCache = {};
function glow(el, size = 24) {
  const key = el + size;
  if (glowCache[key]) return glowCache[key];
  const c = document.createElement("canvas");
  c.width = c.height = size * 2;
  const x = c.getContext("2d");
  const col = COLORS[el || "none"];
  const gr = x.createRadialGradient(size, size, 0, size, size, size);
  gr.addColorStop(0, col.core);
  gr.addColorStop(0.22, col.core);
  gr.addColorStop(0.38, col.main);
  gr.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = gr;
  x.fillRect(0, 0, size * 2, size * 2);
  glowCache[key] = c;
  return c;
}

// solid glossy ball sprite (drops look like liquid beads, ads-style)
const ballCache = {};
function ball(el) {
  const key = el || "none";
  if (ballCache[key]) return ballCache[key];
  const s = 32, c = document.createElement("canvas");
  c.width = c.height = s;
  const x = c.getContext("2d");
  const col = COLORS[key];
  const g = x.createRadialGradient(s * 0.38, s * 0.34, 1, s / 2, s / 2, s / 2);
  g.addColorStop(0, "#FFFFFF");
  g.addColorStop(0.25, col.core);
  g.addColorStop(0.7, col.main);
  g.addColorStop(1, col.dark);
  x.fillStyle = g;
  x.beginPath(); x.arc(s / 2, s / 2, s / 2 - 1, 0, 7); x.fill();
  ballCache[key] = c;
  return c;
}

function segClosest(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const l2 = dx * dx + dy * dy || 1;
  let u = ((px - x1) * dx + (py - y1) * dy) / l2;
  u = u < 0 ? 0 : u > 1 ? 1 : u;
  return [x1 + u * dx, y1 + u * dy];
}

function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Game {
  constructor(level, index, images, onEnd) {
    this.L = level;
    this.index = index;
    this.img = images;
    this.onEnd = onEnd;
    this.time = 0;
    this.dropsTotal = level.drops;
    this.dropsLeft = level.drops;
    this.drops = [];
    this.bolts = [];
    this.queue = { none: 0, fire: 0, frost: 0, storm: 0 };
    this.fx = [];
    this.texts = [];
    this.enemies = [];
    this.shake = 0;
    this.combo = 0; this.comboT = 0; this.comboShow = 0; this.kills = 0; this.killT = 0;
    this.pourCd = 0;
    this.over = false;
    this.mouthEl = null; this.mouthPulse = 0;
    this.hint = index === 0 ? 1 : 0;
    this.zoom = 1;

    // gates: [x, y, w, el, m, { lock, move: [x0, x1, period, phase], posts }]
    this.gates = [];
    this.posts = [];
    for (const [x, y, w, el, m, opt = {}] of level.gates || []) {
      if (opt.move) {
        const [x0, x1, period, phase = 0] = opt.move;
        this.addGate({ x, y, w, el, m, x0, x1, period, phase });
      } else {
        this.addGate({ x, y, w, el, m, lock: opt.lock });
        if (opt.posts !== false) { this.posts.push({ x: x - w / 2 - 4, y }); this.posts.push({ x: x + w / 2 + 4, y }); }
      }
    }
    this.rocks = level.rocks || [];
    this.rockBoxes = this.rocks.map((poly) => {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [x, y] of poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      return { poly, x0, y0, x1, y1 };
    });
    const rockEdges = [];
    for (const poly of this.rocks) for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      rockEdges.push({ s: [a[0], a[1], b[0], b[1]], kind: "rock" });
    }
    this.walls = (level.walls || []).map((w) => ({ s: w, kind: "wall" }))
      .concat((level.pads || []).map((w) => ({ s: w, kind: "pad", flash: 0 })))
      .concat(this.posts.map((p) => ({ s: [p.x, p.y - 13, p.x, p.y + 13], kind: "post" })))
      .concat(rockEdges);
    this.pegs = (level.pegs || []).map(([x, y, r = 5]) => ({ x, y, r, flash: 0 }));
    this.spinners = (level.spinners || []).map((s) => ({ ...s, a: s.a || 0 }));

    // dig grid
    this.cols = Math.ceil(W / CELL); this.rows = Math.ceil(BOARD_H / CELL);
    this.cells = new Int8Array(this.cols * this.rows);
    this.cellMax = 1;
    for (const d of level.dig || []) {
      for (let cy = Math.floor(d.y / CELL); cy < Math.ceil((d.y + d.h) / CELL); cy++)
        for (let cx = Math.floor(d.x / CELL); cx < Math.ceil((d.x + d.w) / CELL); cx++)
          if (cx >= 0 && cx < this.cols && cy >= 0 && cy < this.rows) this.cells[cy * this.cols + cx] = d.hp;
      this.cellMax = Math.max(this.cellMax, d.hp);
    }
    this.hasDig = (level.dig || []).length > 0;
    this.digDirty = true;
    this.digCanvas = null;

    this.isBoss = !!level.boss;
    this.spawned = false;
    this.flaskX = W / 2; this.flaskVX = 0; this.flaskTilt = 0;
  }

  addGate(g) {
    const id = this.gates.length;
    this.gates.push({ ...g, id, bit: 2 ** id, h: GATE_H, bx: g.x, flash: 0, locked: !!g.lock, hits: 0, shimmer: Math.random() * 10 });
  }

  setZoom(z) { this.zoom = z; }
  get laneRight() { return W / this.zoom; }

  // ---------- input ----------
  pour() {
    if (this.over || this.dropsLeft <= 0 || this.pourCd > 0) return;
    this.pourCd = 0.16;
    this.dropsLeft--;
    this.hint = 0;
    const sx = this.flaskX + Math.sin(this.flaskTilt) * 10;
    this.drops.push(this.newDrop(sx, 46, this.flaskVX * 0.2, 80, null, 1, 0));
    this.flaskPour = 0.25;
    sfx.pour();
  }

  newDrop(x, y, vx, vy, el, w, passed) {
    return { x, y, vx, vy, el, w, passed, life: 0, still: 0, hitCd: 0, cx: x, cy: y, ct: 0 };
  }

  // ---------- spawning ----------
  spawnAll() {
    this.spawned = true;
    const list = [];
    for (const [type, n] of this.L.enemies) for (let i = 0; i < n; i++) list.push(type);
    // packed formation: front starts mid-lane, ranks of 3 deep
    let x = REACH_X + (this.laneRight - REACH_X) * 0.55;
    list.forEach((type, i) => {
      const def = ENEMIES[type];
      const sc = this.L.hpScale || 1;
      const hp = def.hp * sc;
      const img = this.img[def.img];
      const hpx = 64 * def.scale;
      const wpx = img ? (img.width / img.height) * hpx : hpx;
      const depth = (i % 3) / 2 + (Math.random() - 0.5) * 0.2;
      this.enemies.push({
        type, def, hp, maxHp: hp, pending: 0, x: x + Math.random() * 6, depth,
        y: GROUND_Y - 4 + depth * 16 - (def.fly ? 36 + Math.random() * 14 : 0), h: hpx, w: wpx,
        el: def.el === "prism" ? ELEMENTS[i % 3] : def.el,
        cyc: Math.random() * (def.cycle || 1), shield: def.shield ? def.shield * sc : 0, maxShield: def.shield ? def.shield * sc : 0,
        walk: Math.random() * 10, flash: 0, knock: 0, dead: false, fade: 1,
      });
      x += def.boss ? 60 : (i % 3 === 2 ? 11 + Math.random() * 6 : 2 + Math.random() * 3);
      if (def.boss) this.bossBanner = 2.2;
    });
  }

  // ---------- update ----------
  update(dt) {
    if (dt > 0.05) dt = 0.05;
    if (!this.spawned) this.spawnAll();
    this.time += dt;
    this.pourCd -= dt;
    if (this.flaskPour > 0) this.flaskPour -= dt;

    const period = 2.6;
    const nx = W / 2 + 140 * Math.sin((this.time * Math.PI * 2) / period);
    this.flaskVX = (nx - this.flaskX) / Math.max(dt, 1e-4);
    this.flaskX = nx;
    this.flaskTilt = Math.cos((this.time * Math.PI * 2) / period) * 0.35;

    for (const gt of this.gates) {
      if (gt.period) {
        const ph = (this.time / gt.period + (gt.phase || 0)) * Math.PI * 2;
        gt.x = (gt.x0 + gt.x1) / 2 + Math.sin(ph) * (gt.x1 - gt.x0) / 2;
      }
      gt.flash = Math.max(0, gt.flash - dt * 3);
    }
    for (const p of this.pegs) p.flash = Math.max(0, p.flash - dt * 4);
    for (const w of this.walls) if (w.flash) w.flash = Math.max(0, w.flash - dt * 4);
    for (const s of this.spinners) s.a += s.speed * dt;

    const steps = 3, h = dt / steps;
    for (let s = 0; s < steps; s++) this.physics(h);

    for (const d of this.drops) {
      d.life += dt;
      const sp = Math.abs(d.vx) + Math.abs(d.vy);
      d.still = sp < 22 ? d.still + dt : 0;
      if (d.still > 0.35) { d.vx += (Math.random() < 0.5 ? -1 : 1) * (60 + d.still * 80); d.vy -= 30; }
      // trapped in a crevice narrower than a drop: no net progress for 0.8 s -> drop it into free space below
      d.ct += dt;
      if (d.ct > 0.8) {
        if (Math.hypot(d.x - d.cx, d.y - d.cy) < 8) this.unstick(d);
        d.ct = 0; d.cx = d.x; d.cy = d.y;
      }
      if (d.still > 3 || d.life > 25) { d.dead = true; this.burst(d.x, d.y + BOARD_Y, d.el, 3, false); }
    }
    this.drops = this.drops.filter((d) => !d.dead);
    if (this.drops.length) sfx.plink(this.drops.length);

    this.fireBolts(dt);
    this.updateBolts(dt);
    this.updateEnemies(dt);
    this.updateFx(dt);

    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) { this.combo = 0; } }
    this.comboShow = Math.max(0, this.comboShow - dt);
    if (this.killT > 0) { this.killT -= dt; if (this.killT <= 0) this.kills = 0; }
    this.shake = Math.max(0, this.shake - dt * 30);
    this.mouthPulse = Math.max(0, this.mouthPulse - dt * 3);
    this.checkEnd(dt);
  }

  physics(h) {
    const drops = this.drops;
    // spatial hash for drop-drop collisions
    const grid = new Map();
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      const key = ((d.x / HASH) | 0) + ((d.y / HASH) | 0) * 64;
      let b = grid.get(key); if (!b) grid.set(key, (b = [])); b.push(i);
    }
    const RR = R * 2;
    for (let i = 0; i < drops.length; i++) {
      const a = drops[i];
      const gx = (a.x / HASH) | 0, gy = (a.y / HASH) | 0;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const b = grid.get(gx + ox + (gy + oy) * 64);
        if (!b) continue;
        for (const j of b) {
          if (j <= i) continue;
          const c = drops[j];
          const dx = c.x - a.x, dy = c.y - a.y, d2 = dx * dx + dy * dy;
          if (d2 >= RR * RR || d2 < 1e-6) continue;
          const dist = Math.sqrt(d2), nx = dx / dist, ny = dy / dist, push = (RR - dist) / 2;
          a.x -= nx * push; a.y -= ny * push; c.x += nx * push; c.y += ny * push;
          const vn = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
          if (vn < 0) { const imp = -vn * 0.6; a.vx -= imp * nx; a.vy -= imp * ny; c.vx += imp * nx; c.vy += imp * ny; }
        }
      }
    }

    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      if (d.dead) continue;
      d.vy += GRAV * h;
      const sp = Math.hypot(d.vx, d.vy);
      if (sp > MAX_V) { d.vx *= MAX_V / sp; d.vy *= MAX_V / sp; }
      d.x += d.vx * h; d.y += d.vy * h;
      d.hitCd -= h;
      if (d.x < R) { d.x = R; d.vx = Math.abs(d.vx) * 0.4; }
      if (d.x > W - R) { d.x = W - R; d.vx = -Math.abs(d.vx) * 0.4; }
      if (d.y < R) { d.y = R; d.vy = Math.abs(d.vy) * 0.3; }

      // gates
      for (const gt of this.gates) {
        const hw = gt.w / 2, hh = gt.h / 2;
        if (Math.abs(d.x - gt.x) < hw + R && Math.abs(d.y - gt.y) < hh + R) {
          if (gt.locked) {
            if (this.collideBox(d, gt.x - hw, gt.y - hh, gt.w, gt.h, 0.3) && d.hitCd <= 0) {
              d.hitCd = 0.12; gt.hits++; gt.flash = 0.5; sfx.dig();
              this.burst(d.x, d.y + BOARD_Y - 4, null, 1, false);
              if (gt.hits >= gt.lock) {
                gt.locked = false; sfx.unlock();
                this.burst(gt.x, gt.y + BOARD_Y, gt.el, 40, false);
                this.burst(gt.x, gt.y + BOARD_Y, null, 20, false);
                this.shake = 7; this.unlockFlash = 1;
              }
            }
            continue;
          }
          if (d.passed & gt.bit) continue;
          if (Math.abs(d.x - gt.x) > hw) continue;
          d.passed |= gt.bit;
          d.el = gt.el;
          gt.flash = 1;
          const extra = gt.m - 1;
          if (drops.length + extra > CAP) d.w *= gt.m;
          else {
            for (let k = 0; k < extra; k++) {
              const a = (k + 1) / (extra + 1) - 0.5;
              drops.push(this.newDrop(d.x + a * 6, d.y + (Math.random() - 0.5) * 4, d.vx * 0.5 + a * 120 + (Math.random() - 0.5) * 50, d.vy * 0.7 + Math.random() * 40, d.el, d.w, d.passed));
            }
          }
          sfx.gate(gt.m);
        }
      }

      // earth is solid: a drop that ended up inside a rock is pushed back out through the nearest edge
      this.ejectFromRock(d);

      // walls, posts, pads
      for (const w of this.walls) {
        const [x1, y1, x2, y2] = w.s;
        const [cx, cy] = segClosest(d.x, d.y, x1, y1, x2, y2);
        const dx = d.x - cx, dy = d.y - cy, r = R + (w.kind === "post" ? 4 : w.kind === "rock" ? 1 : 3);
        const d2 = dx * dx + dy * dy;
        if (d2 < r * r) {
          const dist = Math.sqrt(d2) || 1, nx = dx / dist, ny = dy / dist;
          d.x = cx + nx * r; d.y = cy + ny * r;
          const vn = d.vx * nx + d.vy * ny;
          if (vn < 0) {
            if (w.kind === "pad") {
              d.vx -= 2 * vn * nx; d.vy -= 2 * vn * ny;
              if (d.vx * nx + d.vy * ny < 380) { d.vx += nx * 260; d.vy += ny * 260; }
              w.flash = 1;
            } else {
              d.vx -= 1.35 * vn * nx; d.vy -= 1.35 * vn * ny;
            }
          }
        }
      }

      for (const p of this.pegs) {
        const dx = d.x - p.x, dy = d.y - p.y, r = p.r + R;
        if (dx * dx + dy * dy < r * r) {
          const dist = Math.hypot(dx, dy) || 1, nx = dx / dist, ny = dy / dist;
          d.x = p.x + nx * r; d.y = p.y + ny * r;
          const vn = d.vx * nx + d.vy * ny;
          if (vn < 0) { d.vx -= 1.55 * vn * nx; d.vy -= 1.55 * vn * ny; d.vx += (Math.random() - 0.5) * 30; }
          p.flash = 1;
        }
      }

      for (const s of this.spinners) {
        const ca = Math.cos(s.a) * s.len, sa = Math.sin(s.a) * s.len;
        const [cx, cy] = segClosest(d.x, d.y, s.x - ca, s.y - sa, s.x + ca, s.y + sa);
        const dx = d.x - cx, dy = d.y - cy, r = R + 4;
        if (dx * dx + dy * dy < r * r) {
          const dist = Math.hypot(dx, dy) || 1, nx = dx / dist, ny = dy / dist;
          d.x = cx + nx * r; d.y = cy + ny * r;
          const svx = -s.speed * (cy - s.y), svy = s.speed * (cx - s.x);
          const vn = (d.vx - svx) * nx + (d.vy - svy) * ny;
          if (vn < 0) { d.vx -= 1.5 * vn * nx; d.vy -= 1.5 * vn * ny; }
          d.vx += svx * 0.15; d.vy += svy * 0.15;
        }
      }

      if (this.hasDig) this.collideDig(d);

      if (d.y > BOARD_H - R) {
        d.dead = true;
        this.queue[d.el || "none"] += d.w;
        this.mouthEl = d.el; this.mouthPulse = 1;
        sfx.collect();
      }
    }
    this.drops = drops.filter((d) => !d.dead);
  }

  collideBox(d, x, y, w, h, rest) {
    const cx = Math.max(x, Math.min(d.x, x + w)), cy = Math.max(y, Math.min(d.y, y + h));
    const dx = d.x - cx, dy = d.y - cy;
    const d2 = dx * dx + dy * dy;
    if (d2 >= R * R) return false;
    if (d2 > 1e-6) {
      const dist = Math.sqrt(d2), nx = dx / dist, ny = dy / dist;
      d.x = cx + nx * R; d.y = cy + ny * R;
      const vn = d.vx * nx + d.vy * ny;
      if (vn < 0) { d.vx -= (1 + rest) * vn * nx; d.vy -= (1 + rest) * vn * ny; }
    } else {
      const l = d.x - x, r = x + w - d.x, t2 = d.y - y, b = y + h - d.y;
      const m = Math.min(l, r, t2, b);
      if (m === t2) { d.y = y - R; d.vy = -Math.abs(d.vy) * rest; }
      else if (m === b) { d.y = y + h + R; d.vy = Math.abs(d.vy) * rest; }
      else if (m === l) { d.x = x - R; d.vx = -Math.abs(d.vx) * rest; }
      else { d.x = x + w + R; d.vx = Math.abs(d.vx) * rest; }
    }
    return true;
  }

  collideDig(d) {
    const x0 = Math.floor((d.x - R) / CELL), x1 = Math.floor((d.x + R) / CELL);
    const y0 = Math.floor((d.y - R) / CELL), y1 = Math.floor((d.y + R) / CELL);
    for (let cy = y0; cy <= y1; cy++) {
      if (cy < 0 || cy >= this.rows) continue;
      for (let cx = x0; cx <= x1; cx++) {
        if (cx < 0 || cx >= this.cols) continue;
        const i = cy * this.cols + cx;
        if (this.cells[i] <= 0) continue;
        if (this.collideBox(d, cx * CELL, cy * CELL, CELL, CELL, 0.25) && d.hitCd <= 0) {
          d.hitCd = 0.1; d.still = 0; d.ct = 0; d.cx = d.x; d.cy = d.y;
          this.cells[i]--;
          this.digDirty = true;
          sfx.dig();
          if (this.cells[i] <= 0) this.debris(cx * CELL + CELL / 2, cy * CELL + CELL / 2 + BOARD_Y);
        }
      }
    }
  }

  freeAt(x, y) {
    if (x < R || x > W - R || y > BOARD_H) return false;
    for (const b of this.rockBoxes) {
      if (x < b.x0 - R - 2 || x > b.x1 + R + 2 || y < b.y0 - R - 2 || y > b.y1 + R + 2) continue;
      const poly = b.poly;
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
        const c = segClosest(x, y, xj, yj, xi, yi);
        if ((c[0] - x) ** 2 + (c[1] - y) ** 2 < (R + 2) ** 2) return false;
      }
      if (inside) return false;
    }
    return true;
  }
  unstick(d) {
    let best = null;
    // lowest free spot nearby, closest sideways first (dead-end pockets need a hop over the rim)
    for (let dy = 32; dy >= -8 && !best; dy -= 4)
      for (let k = 0; k <= 20 && !best; k++) {
        const dx = (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 4;
        if (this.freeAt(d.x + dx, d.y + dy)) best = [d.x + dx, d.y + dy];
      }
    if (!best) return;
    d.x = best[0]; d.y = best[1]; d.vx *= 0.3; d.vy = 60;
  }

  ejectFromRock(d) {
    for (const b of this.rockBoxes) {
      if (d.x < b.x0 || d.x > b.x1 || d.y < b.y0 || d.y > b.y1) continue;
      const poly = b.poly;
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j];
        if ((yi > d.y) !== (yj > d.y) && d.x < ((xj - xi) * (d.y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (!inside) continue;
      let best = null, bd = Infinity;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const c = segClosest(d.x, d.y, poly[j][0], poly[j][1], poly[i][0], poly[i][1]);
        const dd = (c[0] - d.x) ** 2 + (c[1] - d.y) ** 2;
        if (dd < bd) { bd = dd; best = c; }
      }
      const dist = Math.sqrt(bd) || 1, nx = (best[0] - d.x) / dist, ny = (best[1] - d.y) / dist;
      d.x = best[0] + nx * (R + 1); d.y = best[1] + ny * (R + 1);
      const vn = d.vx * nx + d.vy * ny;
      if (vn < 0) { d.vx -= 1.35 * vn * nx; d.vy -= 1.35 * vn * ny; }
      return;
    }
  }

  // ---------- battle ----------
  pickTarget() {
    // closest enemy not already doomed by bolts in flight; enemies still beyond the screen edge are only
    // targeted when nothing visible is left, so a big jackpot never stalls
    let best = null, fallback = null;
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (!fallback || e.x < fallback.x) fallback = e;
      if (e.hp + e.shield - e.pending > 0 && (!best || e.x < best.x)) best = e;
    }
    return best || fallback;
  }
  closestEnemy() {
    let best = null;
    for (const e of this.enemies) if (!e.dead && (!best || e.x < best.x)) best = e;
    return best;
  }

  fireBolts(dt) {
    this.fireAcc = (this.fireAcc || 0) + dt;
    if (this.fireAcc < 0.03) return;
    this.fireAcc = 0;
    for (const el of ["none", ...ELEMENTS]) {
      for (let k = 0; k < 3; k++) {
        const amount = this.queue[el];
        if (amount <= 0) break;
        const target = this.pickTarget();
        if (!target) break;
        const eEl = target.def.el === "prism" ? target.el : target.def.el;
        const mult = damageMult(el === "none" ? null : el, eEl);
        // send just enough to finish the target, capped to a chunk of the queue
        const need = Math.max(1, Math.ceil((target.hp + target.shield - target.pending) / mult));
        const chunk = Math.max(1, Math.ceil(amount / 5));
        const take = Math.min(amount, need, chunk);
        this.queue[el] -= take;
        target.pending += take * mult;
        const sx = CAULDRON_X + (Math.random() - 0.5) * 18, sy = GROUND_Y - 58;
        this.bolts.push({ el: el === "none" ? null : el, w: take, mult, x: sx, y: sy, sx, sy, t: 0, dur: 0.3 + Math.random() * 0.12, target, arc: 30 + Math.random() * 60, trail: [] });
      }
    }
  }

  updateBolts(dt) {
    for (const b of this.bolts) {
      b.t += dt / b.dur;
      if (b.target.dead) {
        b.target.pending -= b.w * b.mult;
        const nt = this.pickTarget();
        if (nt) { b.target = nt; const eEl = nt.def.el === "prism" ? nt.el : nt.def.el; b.mult = damageMult(b.el, eEl); nt.pending += b.w * b.mult; }
      }
      const tx = b.target.x, ty = b.target.y - b.target.h * 0.45;
      const u = Math.min(1, b.t);
      b.trail.push([b.x, b.y]); if (b.trail.length > 6) b.trail.shift();
      b.x = b.sx + (tx - b.sx) * u;
      b.y = b.sy + (ty - b.sy) * u - Math.sin(u * Math.PI) * b.arc;
      if (b.t >= 1) {
        b.done = true;
        b.target.pending -= b.w * b.mult;
        if (!b.target.dead) this.hit(b.target, b);
      }
    }
    this.bolts = this.bolts.filter((b) => !b.done);
  }

  hit(e, b) {
    const el = e.def.el === "prism" ? e.el : e.def.el;
    const mult = damageMult(b.el, el);
    let dmg = b.w * mult;
    if (e.shield > 0) {
      const ab = Math.min(e.shield, dmg);
      e.shield -= ab; dmg -= ab;
      if (e.shield <= 0) this.burst(e.x, e.y - e.h * 0.5, "frost", 14);
    }
    e.hp -= dmg;
    e.flash = 1;
    e.knock = Math.min(8, 1 + b.w * 0.2);
    this.combo += b.w * mult; this.comboT = 1.2; if (this.combo >= 20) this.comboShow = 1;
    if (Math.random() < 0.5) this.burst(b.x, b.y, b.el, mult > 1 ? 3 : 2);
    if (Math.random() < 0.6 || b.w > 2) this.addText(e.x + (Math.random() - 0.5) * 16, e.y - e.h - 4, fmt(b.w * mult), b.el, mult);
    sfx.hit(b.el, mult > 1);
    if (mult > 1) this.shake = Math.min(7, this.shake + 0.6 + Math.log2(1 + b.w) * 0.4);
    if (e.hp <= 0.001) {
      e.dead = true;
      this.kills++; this.killT = 1.5;
      this.burst(e.x, e.y - e.h * 0.4, el, e.def.boss ? 50 : 9);
      this.shake = Math.min(12, this.shake + (e.def.boss ? 12 : 1.5));
      sfx.death();
    }
  }

  updateEnemies(dt) {
    let front = Infinity;
    for (const e of this.enemies) if (!e.dead) front = Math.min(front, e.x);
    for (const e of this.enemies) {
      if (e.dead) { e.fade -= dt * 3; continue; }
      e.x -= e.def.speed * dt;
      if (e.knock > 0) {
        const cap = Math.max(e.x, this.laneRight - e.w * 0.45);
        e.x = Math.min(cap, e.x + e.knock * dt * 14); e.knock = Math.max(0, e.knock - dt * 40);
      }
      e.walk += dt * (4 + e.def.speed * 0.3);
      e.flash = Math.max(0, e.flash - dt * 6);
      if (e.def.cycle) {
        e.cyc += dt;
        if (e.cyc >= e.def.cycle) { e.cyc = 0; e.el = ELEMENTS[(ELEMENTS.indexOf(e.el) + 1) % 3]; this.burst(e.x, e.y - e.h * 0.5, e.el, 8); }
      }
      if (e.x <= REACH_X && !this.over) { this.finish(false, "reach"); sfx.hurt(); this.shake = 14; }
    }
    this.enemies = this.enemies.filter((e) => !e.dead || e.fade > 0);
    if (this.bossBanner > 0) this.bossBanner -= dt;
    if (this.unlockFlash > 0) this.unlockFlash -= dt * 1.5;
  }

  checkEnd(dt) {
    if (this.over) {
      this.endTimer -= dt;
      if (this.endTimer <= 0 && !this.ended) { this.ended = true; this.onEnd(this.result); }
      return;
    }
    const alive = this.enemies.some((e) => !e.dead);
    if (!alive && this.spawned) { this.finish(true); return; }
    const queued = Object.values(this.queue).some((v) => v > 0);
    if (this.dropsLeft <= 0 && this.drops.length === 0 && this.bolts.length === 0 && !queued && alive) this.finish(false, "empty");
  }

  finish(win, reason) {
    this.over = true;
    const ratio = this.dropsLeft / this.dropsTotal;
    const stars = win ? (ratio >= 0.5 ? 3 : ratio >= 0.25 ? 2 : 1) : 0;
    this.result = { win, reason, stars, dropsLeft: this.dropsLeft };
    this.endTimer = win ? 1.2 : 1.2;
    if (win) sfx.win(); else sfx.lose();
  }

  // ---------- fx ----------
  burst(x, y, el, n, lane = true) {
    const col = COLORS[el || "none"];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 40 + Math.random() * 140;
      this.fx.push({ lane, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: 0.45 + Math.random() * 0.3, t: 0, size: 2 + Math.random() * 3, color: Math.random() < 0.2 ? col.core : col.main });
    }
  }
  debris(x, y) {
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * Math.PI * 2, s = 30 + Math.random() * 90;
      this.fx.push({ lane: false, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: 0.6, t: 0, size: 2 + Math.random() * 3, color: Math.random() < 0.5 ? "#E0A870" : "#8A5A3A", grav: true, solid: true });
    }
  }
  addText(x, y, s, el, mult) {
    this.texts.push({ x, y, s, el, mult, t: 0, life: mult > 1 ? 0.85 : 0.65, vx: (Math.random() - 0.5) * 30 });
    if (this.texts.length > 50) this.texts.shift();
  }
  updateFx(dt) {
    for (const p of this.fx) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.grav ? 500 : 120) * dt; p.vx *= 0.98; }
    this.fx = this.fx.filter((p) => p.t < p.life);
    if (this.fx.length > 450) this.fx.splice(0, this.fx.length - 450);
    for (const tx of this.texts) { tx.t += dt; tx.y -= 40 * dt; tx.x += tx.vx * dt; }
    this.texts = this.texts.filter((tx) => tx.t < tx.life);
  }

  // ---------- render ----------
  render(ctx) {
    ctx.save();
    if (this.shake > 0) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    ctx.save();
    ctx.translate(0, GROUND_Y + 14); ctx.scale(this.zoom, this.zoom); ctx.translate(0, -GROUND_Y - 14);
    this.renderLane(ctx);
    this.renderFx(ctx, true);
    ctx.restore();
    ctx.save();
    ctx.translate(0, BOARD_Y);
    ctx.beginPath(); ctx.rect(0, 0, W, BOARD_H); ctx.clip();
    this.renderBoard(ctx);
    ctx.restore();
    this.renderFx(ctx, false);
    ctx.restore();
    this.renderOverlay(ctx);
  }

  renderLane(ctx) {
    const ci = this.img.cauldron;
    if (ci) {
      const ch = 78, cw = (ci.width / ci.height) * ch;
      const qTotal = Object.values(this.queue).reduce((a, b) => a + b, 0);
      ctx.globalCompositeOperation = "lighter";
      const gs = 36 + Math.min(40, Math.log2(1 + qTotal) * 6) + this.mouthPulse * 10;
      ctx.drawImage(glow(this.mouthEl || "none", 48), CAULDRON_X - gs, GROUND_Y - 56 - gs, gs * 2, gs * 2);
      ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(ci, CAULDRON_X - cw / 2, GROUND_Y - ch + 8, cw, ch);
    }
    const list = this.enemies.slice().sort((a, b) => a.depth - b.depth || b.x - a.x);
    for (const e of list) if (e.x < this.laneRight + 60) this.drawEnemy(ctx, e);
    ctx.globalCompositeOperation = "lighter";
    for (const b of this.bolts) {
      const s = 6 + Math.min(10, Math.log2(1 + b.w) * 2);
      for (let i = 0; i < b.trail.length; i++) {
        const [x, y] = b.trail[i], k = (i + 1) / b.trail.length;
        ctx.globalAlpha = k * 0.35;
        ctx.drawImage(glow(b.el, 24), x - s * k, y - s * k, s * 2 * k, s * 2 * k);
      }
      ctx.globalAlpha = 0.6;
      ctx.drawImage(glow(b.el, 24), b.x - s, b.y - s, s * 2, s * 2);
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }

  drawEnemy(ctx, e) {
    const im = this.img[e.def.img];
    if (!im) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0, e.fade);
    const bob = e.def.fly ? Math.sin(e.walk * 0.8) * 4 : -Math.abs(Math.sin(e.walk)) * 2.5;
    const squash = e.def.fly ? 1 : 1 + Math.sin(e.walk * 2) * 0.03;
    const x = e.x, y = e.y + bob;
    if (!e.def.fly) {
      ctx.fillStyle = "rgba(20,10,40,.3)";
      ctx.beginPath(); ctx.ellipse(e.x, e.y + 2, e.w * 0.3, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    }
    const w = e.w / squash, h = e.h * squash;
    const src = e.def.el === "prism" ? tinted(im, COLORS[e.el].main) : im;
    ctx.drawImage(src, x - w / 2, y - h, w, h);
    if (e.flash > 0) {
      ctx.globalAlpha = e.flash * 0.8 * e.fade;
      ctx.drawImage(tinted(im, "#FFFFFF"), x - w / 2, y - h, w, h);
      ctx.globalAlpha = e.fade;
    }
    if (!e.dead && (e.hp < e.maxHp || e.def.boss || (e.shield > 0 && e.shield < e.maxShield))) {
      const bw = Math.max(22, Math.min(90, e.w * 0.7)), by = y - h - 5, bx = x - bw / 2;
      ctx.fillStyle = "#1B1440"; rr(ctx, bx - 1.5, by - 1.5, bw + 3, 6, 3); ctx.fill();
      ctx.fillStyle = COLORS[e.el].main; rr(ctx, bx, by, Math.max(0, bw * e.hp / e.maxHp), 3, 1.5); ctx.fill();
      if (e.shield > 0) { ctx.fillStyle = "#E8FDFF"; rr(ctx, bx, by - 4, bw * e.shield / e.maxShield, 2.5, 1.2); ctx.fill(); }
    }
    if (!e.dead && (e.def.boss || e.def.el === "prism")) drawRune(ctx, x - Math.min(45, e.w * 0.35) - 8, y - h - 3, 6, e.el);
    ctx.restore();
  }

  renderBoard(ctx) {
    if (!this.staticLayer) this.staticLayer = makeStaticLayer(this.rocks);
    ctx.drawImage(this.staticLayer, 0, 0, W, BOARD_H);
    if (this.hasDig) {
      if (this.digDirty) this.redrawDig();
      ctx.drawImage(this.digCanvas, 0, 0, W, BOARD_H);
    }
    // moving gate rails
    for (const gt of this.gates) if (gt.period) {
      ctx.strokeStyle = "#0E0A24"; ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(gt.x0 - gt.w / 2 + 6, gt.y); ctx.lineTo(gt.x1 + gt.w / 2 - 6, gt.y); ctx.stroke();
      ctx.strokeStyle = "#4A3E88"; ctx.lineWidth = 2; ctx.stroke();
    }
    for (const w of this.walls) {
      const [x1, y1, x2, y2] = w.s;
      if (w.kind === "post" || w.kind === "rock") continue;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#0E0A24"; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      if (w.kind === "pad") {
        ctx.strokeStyle = w.flash > 0 ? "#E8FDFF" : "#2FA8FF"; ctx.lineWidth = 8; ctx.stroke();
        // chevrons pointing along normal
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, len = Math.hypot(x2 - x1, y2 - y1);
        let nx = -(y2 - y1) / len, ny = (x2 - x1) / len; if (ny > 0) { nx = -nx; ny = -ny; }
        ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 2;
        for (const o of [-0.25, 0, 0.25]) {
          const cx = mx + (x2 - x1) * o, cy = my + (y2 - y1) * o;
          ctx.beginPath(); ctx.moveTo(cx - ny * 3 - nx * 1, cy + nx * 3 - ny * 1); ctx.lineTo(cx + nx * 2, cy + ny * 2); ctx.lineTo(cx + ny * 3 - nx * 1, cy - nx * 3 - ny * 1); ctx.stroke();
        }
      } else {
        ctx.strokeStyle = "#8A78C8"; ctx.lineWidth = 8; ctx.stroke();
        ctx.strokeStyle = "#C8B8FF"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(x1, y1 - 2); ctx.lineTo(x2, y2 - 2); ctx.stroke();
      }
    }
    for (const p of this.pegs) {
      ctx.fillStyle = "#0E0A24"; ctx.beginPath(); ctx.arc(p.x, p.y + 1, p.r + 2.5, 0, 7); ctx.fill();
      ctx.fillStyle = p.flash > 0 ? "#FFF6C8" : "#FFC93C"; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.beginPath(); ctx.arc(p.x - p.r * 0.3, p.y - p.r * 0.35, p.r * 0.35, 0, 7); ctx.fill();
    }
    for (const s of this.spinners) {
      const ca = Math.cos(s.a) * s.len, sa = Math.sin(s.a) * s.len;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#0E0A24"; ctx.lineWidth = 13;
      ctx.beginPath(); ctx.moveTo(s.x - ca, s.y - sa); ctx.lineTo(s.x + ca, s.y + sa); ctx.stroke();
      ctx.strokeStyle = "#FF8A3C"; ctx.lineWidth = 8.5; ctx.stroke();
      ctx.strokeStyle = "#FFD0A0"; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = "#0E0A24"; ctx.beginPath(); ctx.arc(s.x, s.y, 8, 0, 7); ctx.fill();
      ctx.fillStyle = "#FFC93C"; ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, 7); ctx.fill();
    }
    for (const gt of this.gates) this.drawGate(ctx, gt);
    for (const p of this.posts) this.drawPost(ctx, p.x, p.y);
    // cauldron mouth
    const mc = COLORS[this.mouthEl || "none"];
    const grd = ctx.createLinearGradient(0, BOARD_H - 18, 0, BOARD_H);
    grd.addColorStop(0, "rgba(0,0,0,0)"); grd.addColorStop(1, mc.main);
    ctx.globalAlpha = 0.35 + this.mouthPulse * 0.5;
    ctx.fillStyle = grd; ctx.fillRect(0, BOARD_H - 18, W, 18);
    ctx.globalAlpha = 1;
    // drops: soft glow + glossy bead
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.5;
    for (const d of this.drops) {
      const s = 10 + (d.w > 1 ? Math.min(8, Math.log2(d.w) * 1.5) : 0);
      ctx.drawImage(glow(d.el, 24), d.x - s, d.y - s, s * 2, s * 2);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    for (const d of this.drops) {
      const s = R + 0.6 + (d.w > 1 ? Math.min(3, Math.log2(d.w) * 0.5) : 0);
      ctx.drawImage(ball(d.el), d.x - s, d.y - s, s * 2, s * 2);
    }
    this.drawFlask(ctx);
  }

  drawPost(ctx, x, y) {
    ctx.fillStyle = "#0E0A24"; rr(ctx, x - 5.5, y - 17, 11, 34, 5); ctx.fill();
    const g = ctx.createLinearGradient(x - 4, 0, x + 4, 0);
    g.addColorStop(0, "#C8B8FF"); g.addColorStop(0.5, "#9A88D8"); g.addColorStop(1, "#6A58A8");
    ctx.fillStyle = g; rr(ctx, x - 3.5, y - 15, 7, 30, 3.5); ctx.fill();
    ctx.fillStyle = "#FFC93C"; ctx.beginPath(); ctx.arc(x, y - 16, 4, 0, 7); ctx.fill();
    ctx.fillStyle = "#0E0A24"; ctx.lineWidth = 1.5; ctx.strokeStyle = "#0E0A24"; ctx.stroke();
    ctx.fillStyle = "#FFF1B0"; ctx.beginPath(); ctx.arc(x - 1.2, y - 17.2, 1.3, 0, 7); ctx.fill();
  }

  redrawDig() {
    if (!this.digCanvas) { this.digCanvas = document.createElement("canvas"); this.digCanvas.width = W * 2; this.digCanvas.height = BOARD_H * 2; }
    const c = this.digCanvas.getContext("2d");
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.clearRect(0, 0, W, BOARD_H);
    const at = (cx, cy) => cx >= 0 && cy >= 0 && cx < this.cols && cy < this.rows && this.cells[cy * this.cols + cx] > 0;
    for (let cy = 0; cy < this.rows; cy++) for (let cx = 0; cx < this.cols; cx++) {
      const hp = this.cells[cy * this.cols + cx];
      if (hp <= 0) continue;
      const x = cx * CELL, y = cy * CELL;
      const seed = ((cx * 73856093) ^ (cy * 19349663)) & 255;
      const k = hp / this.cellMax;
      c.fillStyle = k >= 1 ? (seed & 1 ? "#C08A5C" : "#B8825A") : "#9A6A48";
      c.fillRect(x, y, CELL, CELL);
      if (!at(cx, cy - 1)) { c.fillStyle = "#E8B880"; c.fillRect(x, y, CELL, 3); }
      if (!at(cx, cy + 1)) { c.fillStyle = "#6A4430"; c.fillRect(x, y + CELL - 3, CELL, 3); }
      if (!at(cx - 1, cy)) { c.fillStyle = "rgba(255,255,255,.25)"; c.fillRect(x, y, 2, CELL); }
      if (!at(cx + 1, cy)) { c.fillStyle = "rgba(30,20,60,.4)"; c.fillRect(x + CELL - 2, y, 2, CELL); }
      if (seed % 5 === 0) { c.fillStyle = "#7A4E36"; c.fillRect(x + 3, y + 4, 3, 2); }
      if (seed % 7 === 1) { c.fillStyle = "#E8C090"; c.fillRect(x + 7, y + 7, 2, 2); }
      if (k < 1) { c.strokeStyle = "#2A1E50"; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 2, y + 3); c.lineTo(x + 6, y + 7); c.lineTo(x + 10, y + 5); c.stroke(); }
    }
    this.digDirty = false;
  }

  drawGate(ctx, gt) {
    const x = gt.x - gt.w / 2, y = gt.y - gt.h / 2, w = gt.w, h = gt.h;
    const col = COLORS[gt.el];
    if (gt.locked) {
      // the gate itself is the lock: iron shutter showing the payoff and remaining hits
      ctx.fillStyle = "#0E0A24"; rr(ctx, x - 3, y - 4, w + 6, h + 8, 8); ctx.fill();
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, "#8A84B0"); g.addColorStop(0.5, "#5A5488"); g.addColorStop(1, "#3A3468");
      ctx.fillStyle = g; rr(ctx, x, y - 1, w, h + 2, 6); ctx.fill();
      ctx.save(); rr(ctx, x, y - 1, w, h + 2, 6); ctx.clip();
      ctx.strokeStyle = "rgba(20,14,50,.55)"; ctx.lineWidth = 3;
      for (let i = -h; i < w + h; i += 12) { ctx.beginPath(); ctx.moveTo(x + i, y - 2); ctx.lineTo(x + i + h + 4, y + h + 2); ctx.stroke(); }
      ctx.restore();
      ctx.fillStyle = col.main; ctx.globalAlpha = 0.85; rr(ctx, x, y + h - 2, w * (gt.hits / gt.lock), 3, 1.5); ctx.fill(); ctx.globalAlpha = 1;
      // rivets
      ctx.fillStyle = "#C8C0E8";
      for (const rx of [x + 5, x + w - 5]) for (const ry of [y + 3, y + h - 3]) { ctx.beginPath(); ctx.arc(rx, ry, 1.6, 0, 7); ctx.fill(); }
      // padlock + payoff
      const pulse = 1 + gt.flash * 0.15;
      ctx.save(); ctx.translate(x + 15, gt.y); ctx.scale(pulse, pulse);
      ctx.strokeStyle = "#0E0A24"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, -4, 5, Math.PI, 0); ctx.stroke();
      ctx.strokeStyle = "#FFC93C"; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = "#0E0A24"; rr(ctx, -8, -5, 16, 13, 3); ctx.fill();
      ctx.fillStyle = "#FFC93C"; rr(ctx, -6.5, -3.5, 13, 10, 2); ctx.fill();
      const left = String(gt.lock - gt.hits);
      ctx.fillStyle = "#0E0A24"; ctx.font = `${left.length > 2 ? 6.5 : 9}px 'Lilita One', sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(left, 0, 1.6);
      ctx.restore();
      this.gateLabel(ctx, gt.x + 8, gt.y, "×" + gt.m, col.core, 19, gt.el, gt.w - 40);
      return;
    }
    // glow
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.25 + gt.flash * 0.6 + (gt.lock ? 0.3 : 0);
    ctx.drawImage(glow(gt.el, 24), gt.x - w * 0.7, gt.y - 26, w * 1.4, 52);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    // frame
    ctx.fillStyle = gt.lock ? "#FFC93C" : "#0E0A24"; rr(ctx, x - 3, y - 3, w + 6, h + 6, 8); ctx.fill();
    if (gt.lock) { ctx.fillStyle = "#0E0A24"; rr(ctx, x - 1.5, y - 1.5, w + 3, h + 3, 7); ctx.fill(); }
    // body: translucent energy band
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, gt.flash > 0.4 ? col.core : col.main);
    g.addColorStop(0.55, col.dark);
    g.addColorStop(1, col.deep);
    ctx.fillStyle = g; rr(ctx, x, y, w, h, 6); ctx.fill();
    ctx.save(); rr(ctx, x, y, w, h, 6); ctx.clip();
    // runic shimmer stripes
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = "#FFFFFF";
    const off = ((this.time * 28 + gt.shimmer * 10) % 18);
    for (let i = -h - 18 + off; i < w + h; i += 18) { ctx.beginPath(); ctx.moveTo(x + i, y + h); ctx.lineTo(x + i + 7, y + h); ctx.lineTo(x + i + 7 + h, y); ctx.lineTo(x + i + h, y); ctx.closePath(); ctx.fill(); }
    ctx.globalAlpha = 1;
    // top gloss
    ctx.fillStyle = "rgba(255,255,255,.4)"; rr(ctx, x + 3, y + 2, w - 6, 4, 2); ctx.fill();
    // rune dots along the band
    ctx.fillStyle = col.core; ctx.globalAlpha = 0.6;
    for (let i = x + 8; i < x + w - 6; i += 14) { ctx.beginPath(); ctx.arc(i, y + h - 4, 1.2, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    ctx.restore();
    this.gateLabel(ctx, gt.x, gt.y, "×" + gt.m, "#FFFFFF", gt.m >= 10 ? 20 : 18, gt.el, gt.w - 6);
  }

  gateLabel(ctx, cx, cy, s, fill, size, el, avail = 999) {
    ctx.font = `${size}px 'Lilita One', sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    let tw = ctx.measureText(s).width;
    if (tw + 20 > avail) {
      size = Math.max(13, size - 3); ctx.font = `${size}px 'Lilita One', sans-serif`; tw = ctx.measureText(s).width;
    }
    const rr2 = tw + 20 <= avail ? 5.5 : 4.6;
    drawRune(ctx, cx - tw / 2 - rr2 - 1.5, cy + 0.5, rr2, el);
    if (rr2 < 5) cx += 3;
    ctx.lineWidth = 4.5; ctx.strokeStyle = "#0E0A24";
    ctx.strokeText(s, cx + 4, cy + 1.5);
    ctx.fillStyle = fill; ctx.fillText(s, cx + 4, cy + 1.5);
  }

  drawFlask(ctx) {
    const im = this.img.flask;
    if (!im) return;
    const h = 54, w = (im.width / im.height) * h;
    ctx.save();
    ctx.translate(this.flaskX, 26);
    ctx.rotate(Math.PI + this.flaskTilt * 0.6);
    const fill = this.dropsLeft / this.dropsTotal;
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.25 + 0.6 * fill;
    ctx.drawImage(glow(null, 24), -w * 0.55, -h * 0.75, w * 1.1, h * 1.0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(im, -w / 2, -h / 2, w, h);
    ctx.restore();
    ctx.font = "15px 'Lilita One', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = 4; ctx.strokeStyle = "#1B1440";
    const s = String(this.dropsLeft);
    ctx.strokeText(s, this.flaskX, 14); ctx.fillStyle = this.dropsLeft > 0 ? "#FFE45C" : "#FF7A7A"; ctx.fillText(s, this.flaskX, 14);
  }

  renderFx(ctx, lane) {
    ctx.globalCompositeOperation = "lighter";
    for (const p of this.fx) {
      if (!!p.lane !== lane || p.solid) continue;
      const k = 1 - p.t / p.life;
      ctx.globalAlpha = k; ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.5 + k * 0.5), 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    for (const p of this.fx) {
      if (!!p.lane !== lane || !p.solid) continue;
      const k = 1 - p.t / p.life;
      ctx.globalAlpha = Math.min(1, k * 2); ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    if (!lane) return;
    for (const tx of this.texts) {
      const k = tx.t / tx.life;
      const big = tx.mult > 1, small = tx.mult < 1;
      const size = big ? 17 : small ? 10 : 13;
      const pop = k < 0.15 ? 0.6 + k / 0.15 * 0.6 : 1.2 - Math.min(0.2, k);
      ctx.save();
      ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      ctx.translate(tx.x, tx.y); ctx.scale(pop, pop);
      ctx.font = `${size}px 'Lilita One', sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 4; ctx.strokeStyle = "#1B1440"; ctx.lineJoin = "round";
      ctx.strokeText(tx.s, 0, 0);
      ctx.fillStyle = small ? "#B8B0D8" : big ? COLORS[tx.el || "none"].core : "#FFFFFF";
      ctx.fillText(tx.s, 0, 0);
      ctx.restore();
    }
  }

  renderOverlay(ctx) {
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    if (this.comboShow > 0 && this.combo >= 20) {
      const s = 1 + Math.min(0.8, Math.log10(this.combo) * 0.2);
      ctx.save(); ctx.translate(W - 74, 64); ctx.rotate(-0.12); ctx.scale(s, s);
      ctx.globalAlpha = Math.min(1, this.comboShow * 2);
      ctx.font = "22px 'Lilita One', sans-serif"; ctx.lineWidth = 6; ctx.strokeStyle = "#1B1440";
      const txt = fmt(this.combo);
      ctx.strokeText(txt, 0, 0); ctx.fillStyle = "#FFE45C"; ctx.fillText(txt, 0, 0);
      ctx.font = "11px 'Lilita One', sans-serif"; ctx.lineWidth = 4;
      ctx.strokeText("DAMAGE", 0, -17); ctx.fillStyle = "#FF8AD0"; ctx.fillText("DAMAGE", 0, -17);
      ctx.restore();
    }
    if (this.kills >= 3) {
      const s = 1 + Math.min(0.7, this.kills * 0.03);
      ctx.save(); ctx.translate(78, 64); ctx.rotate(0.1); ctx.scale(s, s);
      ctx.globalAlpha = Math.min(1, this.killT * 2);
      ctx.font = "22px 'Lilita One', sans-serif"; ctx.lineWidth = 6; ctx.strokeStyle = "#1B1440";
      ctx.strokeText(`${this.kills}`, 0, 0); ctx.fillStyle = "#FF6A6A"; ctx.fillText(`${this.kills}`, 0, 0);
      ctx.font = "11px 'Lilita One', sans-serif"; ctx.lineWidth = 4;
      ctx.strokeText("KO!", 0, -17); ctx.fillStyle = "#FFFFFF"; ctx.fillText("KO!", 0, -17);
      ctx.restore();
    }
    if (this.bossBanner > 0) {
      const k = this.bossBanner;
      ctx.save(); ctx.globalAlpha = Math.min(1, k); ctx.translate(W / 2, 110);
      const sc = 1 + Math.max(0, k - 1.8) * 2; ctx.scale(sc, sc);
      ctx.font = "40px 'Lilita One', sans-serif"; ctx.lineWidth = 9; ctx.strokeStyle = "#1B1440";
      ctx.strokeText(t("boss"), 0, 0); ctx.fillStyle = "#FF4A6A"; ctx.fillText(t("boss"), 0, 0);
      ctx.restore();
    }
    if (this.unlockFlash > 0) {
      ctx.save(); ctx.globalAlpha = Math.min(1, this.unlockFlash); ctx.translate(W / 2, BOARD_Y + 40);
      ctx.font = "26px 'Lilita One', sans-serif"; ctx.lineWidth = 7; ctx.strokeStyle = "#1B1440";
      ctx.strokeText(t("unlocked"), 0, 0); ctx.fillStyle = "#FFC93C"; ctx.fillText(t("unlocked"), 0, 0);
      ctx.restore();
    }
    if (this.hint > 0 && !this.over) {
      const a = 0.6 + Math.sin(this.time * 5) * 0.4;
      ctx.save(); ctx.globalAlpha = a;
      ctx.font = "20px 'Lilita One', sans-serif"; ctx.lineWidth = 6; ctx.strokeStyle = "#1B1440";
      ctx.strokeText(t("tapToPour"), W / 2, BOARD_Y + 76); ctx.fillStyle = "#FFFFFF"; ctx.fillText(t("tapToPour"), W / 2, BOARD_Y + 76);
      ctx.restore();
    }
  }
}

export function fmt(n) {
  n = Math.round(n * 10) / 10;
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e4) return Math.round(n / 1e3) + "k";
  if (n >= 1e3) return (n / 1e3).toFixed(1) + "k";
  return n % 1 ? n.toFixed(1) : String(n);
}

const tintCache = new Map();
function tinted(img, color) {
  const key = img.src + color;
  if (tintCache.has(key)) return tintCache.get(key);
  const c = document.createElement("canvas");
  c.width = img.width; c.height = img.height;
  const x = c.getContext("2d");
  x.drawImage(img, 0, 0);
  x.globalCompositeOperation = color === "#FFFFFF" ? "source-atop" : "multiply";
  x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  if (color !== "#FFFFFF") { x.globalCompositeOperation = "destination-in"; x.drawImage(img, 0, 0); }
  tintCache.set(key, c);
  return c;
}

export function drawRune(ctx, x, y, r, el) {
  const col = COLORS[el] || COLORS.none;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#0E0A24"; ctx.beginPath(); ctx.arc(0, 0, r + 1.8, 0, 7); ctx.fill();
  ctx.fillStyle = col.core; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.strokeStyle = col.dark; ctx.fillStyle = col.dark;
  ctx.lineWidth = Math.max(1.2, r * 0.28); ctx.lineCap = "round"; ctx.lineJoin = "round";
  const k = r * 0.68;
  if (el === "fire") {
    ctx.beginPath(); ctx.moveTo(0, -k); ctx.quadraticCurveTo(k * 0.95, 0.1 * k, 0, k); ctx.quadraticCurveTo(-k * 0.95, 0.1 * k, 0, -k); ctx.fill();
  } else if (el === "frost") {
    for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3 + Math.PI / 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * k, Math.sin(a) * k); ctx.lineTo(-Math.cos(a) * k, -Math.sin(a) * k); ctx.stroke(); }
  } else if (el === "storm") {
    ctx.beginPath(); ctx.moveTo(k * 0.35, -k); ctx.lineTo(-k * 0.4, k * 0.1); ctx.lineTo(k * 0.25, k * 0.1); ctx.lineTo(-k * 0.3, k); ctx.stroke();
  }
  ctx.restore();
}


// ---------- earth & cave rendering ----------
function earthPattern(c) {
  const p = document.createElement("canvas");
  p.width = p.height = 96;
  const x = p.getContext("2d");
  x.fillStyle = "#7A4A36"; x.fillRect(0, 0, 96, 96);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // strata blotches
  for (let i = 0; i < 40; i++) {
    x.fillStyle = rnd() < 0.5 ? "rgba(140,88,60,.55)" : "rgba(96,56,40,.5)";
    x.beginPath(); x.ellipse(rnd() * 96, rnd() * 96, 6 + rnd() * 14, 3 + rnd() * 5, 0, 0, 7); x.fill();
  }
  // pebbles
  for (let i = 0; i < 18; i++) {
    const px = rnd() * 96, py = rnd() * 96, r = 1.5 + rnd() * 3.5;
    x.fillStyle = "#4E2E24"; x.beginPath(); x.ellipse(px, py + 0.8, r + 0.8, r * 0.8 + 0.8, 0, 0, 7); x.fill();
    x.fillStyle = rnd() < 0.5 ? "#A8785A" : "#93644A"; x.beginPath(); x.ellipse(px, py, r, r * 0.8, 0, 0, 7); x.fill();
    x.fillStyle = "rgba(255,230,200,.35)"; x.beginPath(); x.arc(px - r * 0.3, py - r * 0.3, r * 0.35, 0, 7); x.fill();
  }
  return c.createPattern(p, "repeat");
}

function caveBack(c) {
  const g = c.createLinearGradient(0, 0, 0, BOARD_H);
  g.addColorStop(0, "#3A2230"); g.addColorStop(1, "#24141E");
  c.fillStyle = g; c.fillRect(0, 0, W, BOARD_H);
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 70; i++) {
    c.fillStyle = `rgba(${rnd() < 0.5 ? "90,50,70" : "20,10,16"},${0.25 + rnd() * 0.25})`;
    c.beginPath(); c.ellipse(rnd() * W, rnd() * BOARD_H, 8 + rnd() * 26, 4 + rnd() * 10, rnd() * 3, 0, 7); c.fill();
  }
  const v = c.createRadialGradient(W / 2, BOARD_H / 2, 60, W / 2, BOARD_H / 2, 320);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(10,4,10,.55)");
  c.fillStyle = v; c.fillRect(0, 0, W, BOARD_H);
}

function polyPath(c, poly) {
  c.beginPath();
  poly.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}

function makeStaticLayer(rocks) {
  const cv = document.createElement("canvas");
  cv.width = W * 2; cv.height = BOARD_H * 2;
  const c = cv.getContext("2d");
  c.scale(2, 2);
  caveBack(c);
  const pat = earthPattern(c);
  // shadow cast into the cave
  for (const poly of rocks) {
    c.save(); c.translate(0, 5); polyPath(c, poly); c.fillStyle = "rgba(10,4,10,.45)"; c.fill(); c.restore();
  }
  c.lineJoin = "round";
  for (const poly of rocks) { polyPath(c, poly); c.lineWidth = 7; c.strokeStyle = "#24141C"; c.stroke(); }
  for (const poly of rocks) { polyPath(c, poly); c.fillStyle = pat; c.fill(); }
  // lit rims on upward-facing edges, darker lips underneath
  for (const poly of rocks) {
    let area = 0;
    for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; area += a[0] * b[1] - b[0] * a[1]; }
    const sgn = area > 0 ? 1 : -1;
    c.save(); polyPath(c, poly); c.clip();
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (sgn * (b[1] - a[1])) / len, ny = (-sgn * (b[0] - a[0])) / len; // outward normal
      const ox = -nx * 3, oy = -ny * 3;
      if (ny < -0.35) {
        c.strokeStyle = "#C8925E"; c.lineWidth = 6;
        c.beginPath(); c.moveTo(a[0] + ox * 0.6, a[1] + oy * 0.6); c.lineTo(b[0] + ox * 0.6, b[1] + oy * 0.6); c.stroke();
        c.strokeStyle = "#F0C890"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(a[0] + ox * 0.3, a[1] + oy * 0.3); c.lineTo(b[0] + ox * 0.3, b[1] + oy * 0.3); c.stroke();
      } else if (ny > 0.35) {
        c.strokeStyle = "#4A2A20"; c.lineWidth = 7;
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
      }
    }
    // embedded glowing crystals
    let seed = Math.round(Math.abs(area)) % 1000 + 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
    const bx = Math.min(...xs), by = Math.min(...ys), bw = Math.max(...xs) - bx, bh = Math.max(...ys) - by;
    const n = Math.min(4, Math.floor((bw * bh) / 3000));
    for (let k = 0; k < n; k++) {
      const px = bx + rnd() * bw, py = by + rnd() * bh;
      if (!c.isPointInPath(px, py)) continue;
      const cols = [["#9CF6FF", "#3FB8F5"], ["#E0B0FF", "#A86BFF"], ["#FFD08A", "#FF8A3C"]][k % 3];
      c.save(); c.translate(px, py); c.rotate(rnd() - 0.5);
      c.fillStyle = "#24141C"; c.beginPath(); c.moveTo(0, -8); c.lineTo(4.5, 0); c.lineTo(0, 6); c.lineTo(-4.5, 0); c.closePath(); c.fill();
      c.fillStyle = cols[1]; c.beginPath(); c.moveTo(0, -6.5); c.lineTo(3, 0); c.lineTo(0, 4.5); c.lineTo(-3, 0); c.closePath(); c.fill();
      c.fillStyle = cols[0]; c.beginPath(); c.moveTo(0, -6); c.lineTo(1.5, -1); c.lineTo(-1.5, 0); c.closePath(); c.fill();
      c.restore();
    }
    c.restore();
  }
  return cv;
}
