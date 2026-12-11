import { ENEMIES, BEATS, ELEMENTS } from "./levels.js";
import { sfx } from "./audio.js";
import { t } from "./i18n.js";

export const W = 360, H = 640;
export const LANE_H = 220;           // battle lane height (top)
export const BOARD_Y = LANE_H;       // board origin in screen space
export const BOARD_H = H - LANE_H;   // 420
const GROUND_Y = 196;
const CAULDRON_X = 52;
const REACH_X = 98;
const SPAWN_X = 392;

const GRAV = 620, R = 4.6, MAX_V = 760, CAP = 650;
const CELL = 12;

export const COLORS = {
  fire:  { main: "#FF6A2B", core: "#FFE0A0", dark: "#C8321E" },
  frost: { main: "#3FD3F5", core: "#E8FDFF", dark: "#2380C8" },
  storm: { main: "#A86BFF", core: "#F6E6FF", dark: "#5B2FB0" },
  none:  { main: "#FFD35C", core: "#FFFBE0", dark: "#C89020" },
  prism: { main: "#FFFFFF", core: "#FFFFFF", dark: "#888888" },
};

export function damageMult(el, target) {
  if (!el || target === "prism") return 1;
  if (BEATS[el] === target) return 2;
  if (BEATS[target] === el) return 0.5;
  return 1;
}

// ---------- glow sprite cache ----------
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

function segClosest(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const l2 = dx * dx + dy * dy || 1;
  let u = ((px - x1) * dx + (py - y1) * dy) / l2;
  u = u < 0 ? 0 : u > 1 ? 1 : u;
  return [x1 + u * dx, y1 + u * dy];
}

function rr(ctx, x, y, w, h, r) {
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
    this.fx = [];          // particles
    this.texts = [];       // floating numbers
    this.enemies = [];
    this.shake = 0;
    this.combo = 0; this.comboT = 0; this.comboShow = 0;
    this.pourCd = 0;
    this.over = false;
    this.endTimer = -1;
    this.mouthEl = null; this.mouthPulse = 0;
    this.hint = index === 0 ? 1 : 0;

    this.gates = (level.gates || []).map((gd, i) => ({
      ...gd, id: i, bit: 1 << i, h: 18, bx: gd.x, by: gd.y, flash: 0,
      locked: !!gd.lock, hits: 0,
    }));
    this.walls = (level.walls || []).map((w) => ({ s: w, pad: false }))
      .concat((level.pads || []).map((w) => ({ s: w, pad: true })));
    this.pegs = (level.pegs || []).map(([x, y, r]) => ({ x, y, r, flash: 0 }));
    this.spinners = (level.spinners || []).map((s) => ({ ...s, a: 0 }));
    this.conveyors = (level.conveyors || []).map((c) => ({ ...c, off: 0 }));

    // dig grid
    this.cols = Math.ceil(W / CELL); this.rows = Math.ceil(BOARD_H / CELL);
    this.cells = new Int8Array(this.cols * this.rows);
    this.cellMax = 1;
    for (const d of level.dig || []) {
      for (let cy = Math.floor(d.y / CELL); cy < Math.ceil((d.y + d.h) / CELL); cy++)
        for (let cx = Math.floor(d.x / CELL); cx < Math.ceil((d.x + d.w) / CELL); cx++)
          this.cells[cy * this.cols + cx] = d.hp;
      this.cellMax = Math.max(this.cellMax, d.hp);
    }
    this.hasDig = (level.dig || []).length > 0;
    this.digDirty = true;
    this.digCanvas = null;

    // waves
    this.spawns = [];
    for (const [t0, type, n, gap] of level.waves) for (let i = 0; i < n; i++) this.spawns.push({ t: t0 + i * gap, type });
    this.spawns.sort((a, b) => a.t - b.t);
    this.isBoss = !!level.boss;

    this.flaskX = W / 2; this.flaskVX = 0; this.flaskTilt = 0;
    this.zoom = 1;
  }

  setZoom(z) { this.zoom = z; }
  get laneRight() { return W / this.zoom; }

  // ---------- input ----------
  pour() {
    if (this.over || this.dropsLeft <= 0 || this.pourCd > 0) return;
    this.pourCd = 0.16;
    this.dropsLeft--;
    this.hint = 0;
    const sx = this.flaskX + Math.sin(this.flaskTilt) * 20;
    this.drops.push({ x: sx, y: 44, vx: this.flaskVX * 0.25, vy: 60, el: null, w: 1, passed: 0, life: 0, still: 0, hitCd: 0 });
    this.flaskPour = 0.25;
    sfx.pour();
  }

  // ---------- update ----------
  update(dt) {
    if (dt > 0.05) dt = 0.05;
    this.time += dt;
    this.pourCd -= dt;
    if (this.flaskPour > 0) this.flaskPour -= dt;

    // flask swing
    const period = 2.6;
    const nx = W / 2 + 132 * Math.sin((this.time * Math.PI * 2) / period);
    this.flaskVX = (nx - this.flaskX) / Math.max(dt, 1e-4);
    this.flaskX = nx;
    this.flaskTilt = Math.cos((this.time * Math.PI * 2) / period) * 0.35;

    // moving gates
    for (const gt of this.gates) {
      if (gt.move) {
        const ph = ((this.time / gt.move.period) + gt.move.phase) * Math.PI * 2;
        gt.x = gt.bx + Math.sin(ph) * gt.move.dx;
        gt.y = gt.by + Math.sin(ph) * (gt.move.dy || 0);
      }
      gt.flash = Math.max(0, gt.flash - dt * 3);
    }
    for (const p of this.pegs) p.flash = Math.max(0, p.flash - dt * 4);
    for (const s of this.spinners) s.a += s.speed * dt;
    for (const c of this.conveyors) c.off = (c.off + c.speed * dt) % 20;

    // physics substeps
    const steps = 3, h = dt / steps;
    for (let s = 0; s < steps; s++) this.physics(h);

    // still / lifetime cleanup
    for (const d of this.drops) {
      d.life += dt;
      const sp = Math.abs(d.vx) + Math.abs(d.vy);
      d.still = sp < 25 ? d.still + dt : 0;
      if (d.still > 1.5 || d.life > 20) { d.dead = true; this.puff(d.x, d.y + BOARD_Y, d.el, 4); }
    }
    this.drops = this.drops.filter((d) => !d.dead);

    this.fireBolts(dt);
    this.updateBolts(dt);
    this.updateEnemies(dt);
    this.updateFx(dt);

    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    this.comboShow = Math.max(0, this.comboShow - dt);
    this.shake = Math.max(0, this.shake - dt * 30);
    this.mouthPulse = Math.max(0, this.mouthPulse - dt * 3);

    this.checkEnd(dt);
  }

  physics(h) {
    const gates = this.gates, n0 = this.drops.length;
    for (let i = 0; i < this.drops.length; i++) {
      const d = this.drops[i];
      if (d.dead) continue;
      d.vy += GRAV * h;
      const sp = Math.hypot(d.vx, d.vy);
      if (sp > MAX_V) { d.vx *= MAX_V / sp; d.vy *= MAX_V / sp; }
      d.x += d.vx * h; d.y += d.vy * h;
      d.hitCd -= h;

      // side walls
      if (d.x < R) { d.x = R; d.vx = Math.abs(d.vx) * 0.5; }
      if (d.x > W - R) { d.x = W - R; d.vx = -Math.abs(d.vx) * 0.5; }

      // gates
      for (const gt of gates) {
        const hw = gt.w / 2, hh = gt.h / 2;
        if (Math.abs(d.x - gt.x) < hw + R && Math.abs(d.y - gt.y) < hh + R) {
          if (gt.locked) { this.collideBox(d, gt.x - hw, gt.y - hh, gt.w, gt.h, 0.35); continue; }
          if (d.passed & gt.bit) continue;
          if (Math.abs(d.x - gt.x) > hw) continue; // must be inside horizontally
          d.passed |= gt.bit;
          d.el = gt.el;
          gt.flash = 1;
          const extra = gt.m - 1;
          if (this.drops.length + extra > CAP) { d.w *= gt.m; }
          else {
            for (let k = 0; k < extra; k++) {
              const a = (k + 1) / (extra + 1) - 0.5;
              this.drops.push({ x: d.x + a * 10, y: d.y, vx: d.vx * 0.6 + a * 150 + (Math.random() - 0.5) * 40, vy: d.vy * 0.8 + Math.random() * 30,
                el: d.el, w: d.w, passed: d.passed, life: 0, still: 0, hitCd: 0 });
            }
          }
          sfx.gate(gt.m);
        }
        if (gt.lock && gt.locked) {
          const dx = d.x - gt.lock.sx, dy = d.y - gt.lock.sy, rr2 = 11 + R;
          if (dx * dx + dy * dy < rr2 * rr2) {
            const dist = Math.hypot(dx, dy) || 1, nx = dx / dist, ny = dy / dist;
            d.x = gt.lock.sx + nx * rr2; d.y = gt.lock.sy + ny * rr2;
            const vn = d.vx * nx + d.vy * ny;
            if (vn < 0) { d.vx -= 1.6 * vn * nx; d.vy -= 1.6 * vn * ny; }
            if (d.hitCd <= 0) {
              d.hitCd = 0.15; gt.hits++; gt.flash = 0.6; sfx.dig();
              if (gt.hits >= gt.lock.hits) { gt.locked = false; sfx.unlock(); this.burst(gt.x, gt.y + BOARD_Y, gt.el, 24, false); this.shake = 4; }
            }
          }
        }
      }

      // walls / pads
      for (const w of this.walls) {
        const [x1, y1, x2, y2] = w.s;
        const [cx, cy] = segClosest(d.x, d.y, x1, y1, x2, y2);
        const dx = d.x - cx, dy = d.y - cy, r = w.pad ? R + 3 : R + 3;
        const d2 = dx * dx + dy * dy;
        if (d2 < r * r) {
          const dist = Math.sqrt(d2) || 1, nx = dx / dist, ny = dy / dist;
          d.x = cx + nx * r; d.y = cy + ny * r;
          const vn = d.vx * nx + d.vy * ny;
          if (vn < 0) {
            if (w.pad) {
              d.vx -= 2.1 * vn * nx; d.vy -= 2.1 * vn * ny;
              const sp2 = Math.hypot(d.vx, d.vy);
              if (sp2 < 420) { d.vx += nx * 200; d.vy += ny * 200; }
              w.flash = 1;
            } else {
              d.vx -= 1.4 * vn * nx; d.vy -= 1.4 * vn * ny;
              d.vx *= 0.995; d.vy *= 0.995;
            }
          }
        }
      }

      // pegs
      for (const p of this.pegs) {
        const dx = d.x - p.x, dy = d.y - p.y, r = p.r + R;
        if (dx * dx + dy * dy < r * r) {
          const dist = Math.hypot(dx, dy) || 1, nx = dx / dist, ny = dy / dist;
          d.x = p.x + nx * r; d.y = p.y + ny * r;
          const vn = d.vx * nx + d.vy * ny;
          if (vn < 0) { d.vx -= 1.6 * vn * nx; d.vy -= 1.6 * vn * ny; d.vx += (Math.random() - 0.5) * 30; }
          p.flash = 1;
        }
      }

      // spinners
      for (const s of this.spinners) {
        const ca = Math.cos(s.a) * s.len, sa = Math.sin(s.a) * s.len;
        const [cx, cy] = segClosest(d.x, d.y, s.x - ca, s.y - sa, s.x + ca, s.y + sa);
        const dx = d.x - cx, dy = d.y - cy, r = R + 4;
        if (dx * dx + dy * dy < r * r) {
          const dist = Math.hypot(dx, dy) || 1, nx = dx / dist, ny = dy / dist;
          d.x = cx + nx * r; d.y = cy + ny * r;
          const svx = -s.speed * (cy - s.y), svy = s.speed * (cx - s.x);
          const rvx = d.vx - svx, rvy = d.vy - svy;
          const vn = rvx * nx + rvy * ny;
          if (vn < 0) { d.vx -= 1.5 * vn * nx; d.vy -= 1.5 * vn * ny; }
          d.vx += svx * 0.15; d.vy += svy * 0.15;
        }
      }

      // conveyors
      for (const c of this.conveyors) {
        if (d.x > c.x1 - R && d.x < c.x2 + R && Math.abs(d.y - c.y) < 6 + R) {
          if (d.y < c.y) { d.y = c.y - 6 - R; if (d.vy > 0) d.vy *= -0.15; d.vx += (c.speed - d.vx) * 0.25; d.still = 0; }
          else { d.y = c.y + 6 + R; if (d.vy < 0) d.vy *= -0.3; }
        }
      }

      // dig cells
      if (this.hasDig) this.collideDig(d);

      // collect
      if (d.y > BOARD_H - R) {
        d.dead = true;
        this.queue[d.el || "none"] += d.w;
        this.mouthEl = d.el; this.mouthPulse = 1;
        sfx.collect();
      }
    }
    if (this.drops.length !== n0 || Math.random() < 0.2) sfx.plink(this.drops.length);
    this.drops = this.drops.filter((d) => !d.dead);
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
      // centre inside: push out along the smallest axis
      const l = d.x - x, r = x + w - d.x, t = d.y - y, b = y + h - d.y;
      const m = Math.min(l, r, t, b);
      if (m === t) { d.y = y - R; d.vy = -Math.abs(d.vy) * rest; }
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
          d.hitCd = 0.1; d.still = 0;
          this.cells[i]--;
          this.digDirty = true;
          sfx.dig();
          if (this.cells[i] <= 0) this.debris(cx * CELL + CELL / 2, cy * CELL + CELL / 2 + BOARD_Y);
        }
      }
    }
  }

  // ---------- battle ----------
  closestEnemy() {
    let best = null;
    for (const e of this.enemies) if (!e.dead && e.x < this.laneRight + 6 && (!best || e.x < best.x)) best = e;
    return best;
  }

  fireBolts(dt) {
    this.fireAcc = (this.fireAcc || 0) + dt;
    if (this.fireAcc < 0.045) return;
    this.fireAcc = 0;
    for (const el of ["none", ...ELEMENTS]) {
      const amount = this.queue[el];
      if (amount <= 0) continue;
      const target = this.closestEnemy();
      if (!target) continue; // keep potion in the cauldron until a target appears
      const w = Math.max(1, Math.ceil(amount / 6));
      const take = Math.min(amount, w);
      this.queue[el] -= take;
      const sx = CAULDRON_X + (Math.random() - 0.5) * 16, sy = GROUND_Y - 44;
      this.bolts.push({ el: el === "none" ? null : el, w: take, x: sx, y: sy, sx, sy, t: 0, dur: 0.32 + Math.random() * 0.1, target, arc: 40 + Math.random() * 50, trail: [] });
    }
  }

  updateBolts(dt) {
    for (const b of this.bolts) {
      b.t += dt / b.dur;
      if (b.target.dead) { const nt = this.closestEnemy(); if (nt) b.target = nt; }
      const tx = b.target.x, ty = b.target.y - b.target.h * 0.45;
      const u = Math.min(1, b.t);
      b.trail.push([b.x, b.y]); if (b.trail.length > 6) b.trail.shift();
      b.x = b.sx + (tx - b.sx) * u;
      b.y = b.sy + (ty - b.sy) * u - Math.sin(u * Math.PI) * b.arc;
      if (b.t >= 1) {
        b.done = true;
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
      if (e.shield <= 0) this.burst(e.x, e.y - e.h * 0.5, "frost", 18);
    }
    e.hp -= dmg;
    e.flash = 1;
    e.knock = Math.min(10, 2 + b.w * 0.3);
    this.combo += b.w; this.comboT = 1.2; if (this.combo >= 20) this.comboShow = 1;
    this.burst(b.x, b.y, b.el, mult > 1 ? 8 : 4);
    this.addText(e.x + (Math.random() - 0.5) * 20, e.y - e.h - 6, fmt(b.w * mult), b.el, mult);
    sfx.hit(b.el, mult > 1);
    if (mult > 1) this.shake = Math.min(8, this.shake + 1.2 + Math.log2(1 + b.w) * 0.6);
    if (e.hp <= 0) {
      e.dead = true;
      this.burst(e.x, e.y - e.h * 0.4, el, 30);
      this.shake = Math.min(10, this.shake + (e.def.boss ? 10 : 3));
      sfx.death();
    }
  }

  updateEnemies(dt) {
    while (this.spawns.length && this.spawns[0].t <= this.time) {
      const s = this.spawns.shift();
      const def = ENEMIES[s.type];
      const hp = def.hp * (def.boss ? 1 : this.L.hpMul) * (this.L.hpScale || 1);
      const img = this.img[def.img];
      const hpx = 76 * def.scale;
      const wpx = img ? (img.width / img.height) * hpx : hpx;
      const lane = Math.random();
      this.enemies.push({
        type: s.type, def, hp, maxHp: hp, x: this.laneRight + 32 + Math.random() * 10, depth: lane,
        y: GROUND_Y + lane * 10 - (def.fly ? 34 : 0), baseY: 0, h: hpx, w: wpx,
        el: def.el === "prism" ? ELEMENTS[(Math.random() * 3) | 0] : def.el,
        cyc: Math.random() * (def.cycle || 1), shield: def.shield ? def.shield * this.L.hpMul * (this.L.hpScale || 1) : 0, maxShield: def.shield ? def.shield * this.L.hpMul * (this.L.hpScale || 1) : 0,
        walk: Math.random() * 10, flash: 0, knock: 0, dead: false, fade: 1,
      });
      if (def.boss) { this.bossBanner = 2.2; }
    }
    for (const e of this.enemies) {
      if (e.dead) { e.fade -= dt * 3; continue; }
      e.x -= e.def.speed * dt;
      if (e.knock > 0) { e.x += e.knock * dt * 20; e.knock = Math.max(0, e.knock - dt * 40); }
      e.walk += dt * (4 + e.def.speed * 0.15);
      e.flash = Math.max(0, e.flash - dt * 6);
      if (e.def.cycle) {
        e.cyc += dt;
        if (e.cyc >= e.def.cycle) { e.cyc = 0; e.el = ELEMENTS[(ELEMENTS.indexOf(e.el) + 1) % 3]; this.burst(e.x, e.y - e.h * 0.5, e.el, 10); }
      }
      if (e.x <= REACH_X && !this.over) { this.finish(false, "reach"); sfx.hurt(); this.shake = 14; }
    }
    this.enemies = this.enemies.filter((e) => !e.dead || e.fade > 0);
    if (this.bossBanner > 0) this.bossBanner -= dt;
  }

  checkEnd(dt) {
    if (this.over) {
      this.endTimer -= dt;
      if (this.endTimer <= 0 && !this.ended) { this.ended = true; this.onEnd(this.result); }
      return;
    }
    const alive = this.enemies.some((e) => !e.dead);
    if (!alive && this.spawns.length === 0) { this.finish(true); return; }
    const queued = Object.values(this.queue).some((v) => v > 0);
    if (this.dropsLeft <= 0 && this.drops.length === 0 && this.bolts.length === 0 && !queued && (alive || this.spawns.length)) this.finish(false, "empty");
  }

  finish(win, reason) {
    this.over = true;
    const ratio = this.dropsLeft / this.dropsTotal;
    const stars = win ? (ratio >= 0.5 ? 3 : ratio >= 0.25 ? 2 : 1) : 0;
    this.result = { win, reason, stars, dropsLeft: this.dropsLeft };
    this.endTimer = win ? 1.0 : 1.2;
    if (win) sfx.win(); else sfx.lose();
  }

  // ---------- fx ----------
  burst(x, y, el, n, lane = true) {
    const col = COLORS[el || "none"];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 40 + Math.random() * 140;
      this.fx.push({ lane, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: 0.5 + Math.random() * 0.3, t: 0, el, size: 2 + Math.random() * 3, color: Math.random() < 0.4 ? col.core : col.main });
    }
  }
  puff(x, y, el, n) { this.burst(x, y, el, n, false); }
  debris(x, y) {
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2, s = 30 + Math.random() * 90;
      this.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: 0.6, t: 0, size: 2 + Math.random() * 3, color: Math.random() < 0.5 ? "#8E7BC8" : "#5A4A8A", grav: true });
    }
  }
  addText(x, y, s, el, mult) {
    this.texts.push({ x, y, s, el, mult, t: 0, life: mult > 1 ? 0.9 : 0.7, vx: (Math.random() - 0.5) * 30 });
    if (this.texts.length > 40) this.texts.shift();
  }
  updateFx(dt) {
    for (const p of this.fx) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.grav ? 500 : 120) * dt; p.vx *= 0.98; }
    this.fx = this.fx.filter((p) => p.t < p.life);
    if (this.fx.length > 500) this.fx.splice(0, this.fx.length - 500);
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
    // cauldron
    const ci = this.img.cauldron;
    if (ci) {
      const ch = 82, cw = (ci.width / ci.height) * ch;
      const bob = Math.sin(this.time * 3) * 1;
      // potion glow
      const qTotal = Object.values(this.queue).reduce((a, b) => a + b, 0);
      const glowEl = this.mouthEl || "none";
      ctx.globalCompositeOperation = "lighter";
      const gs = 40 + Math.min(40, Math.log2(1 + qTotal) * 6) + this.mouthPulse * 10;
      ctx.drawImage(glow(glowEl, 48), CAULDRON_X - gs, GROUND_Y - 52 - gs, gs * 2, gs * 2);
      ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(ci, CAULDRON_X - cw / 2, GROUND_Y - ch + 6 + bob * 0.3, cw, ch);
    }
    // enemies (sorted by depth)
    const list = this.enemies.slice().sort((a, b) => a.depth - b.depth);
    for (const e of list) this.drawEnemy(ctx, e);
    // bolts
    ctx.globalCompositeOperation = "lighter";
    for (const b of this.bolts) {
      const s = 10 + Math.min(16, Math.log2(1 + b.w) * 3);
      for (let i = 0; i < b.trail.length; i++) {
        const [x, y] = b.trail[i], k = (i + 1) / b.trail.length;
        ctx.globalAlpha = k * 0.5;
        ctx.drawImage(glow(b.el, 24), x - s * k, y - s * k, s * 2 * k, s * 2 * k);
      }
      ctx.globalAlpha = 1;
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
    const bob = e.def.fly ? Math.sin(e.walk * 0.8) * 4 : -Math.abs(Math.sin(e.walk)) * 3;
    const squash = e.def.fly ? 1 : 1 + Math.sin(e.walk * 2) * 0.03;
    const x = e.x, y = e.y + bob;
    // shadow
    ctx.fillStyle = "rgba(20,10,40,.35)";
    ctx.beginPath(); ctx.ellipse(e.x, GROUND_Y + e.depth * 10 + 2, e.w * 0.32, 4, 0, 0, Math.PI * 2); ctx.fill();
    const w = e.w / squash, h = e.h * squash;
    if (e.def.el === "prism") {
      // tint knight with its current element
      ctx.drawImage(tinted(im, COLORS[e.el].main), x - w / 2, y - h, w, h);
    } else {
      ctx.drawImage(im, x - w / 2, y - h, w, h);
    }
    if (e.flash > 0) {
      ctx.globalAlpha = e.flash * 0.8 * e.fade;
      ctx.drawImage(tinted(im, "#FFFFFF"), x - w / 2, y - h, w, h);
      ctx.globalAlpha = e.fade;
    }
    if (!e.dead) {
      // HP bar + element badge
      const bw = Math.max(30, Math.min(80, e.w * 0.8)), by = y - h - 8, bx = x - bw / 2;
      ctx.fillStyle = "#1B1440"; rr(ctx, bx - 2, by - 2, bw + 4, 8, 4); ctx.fill();
      ctx.fillStyle = "#3A2E5A"; rr(ctx, bx, by, bw, 4, 2); ctx.fill();
      const col = COLORS[e.el];
      ctx.fillStyle = col.main; rr(ctx, bx, by, Math.max(0, bw * e.hp / e.maxHp), 4, 2); ctx.fill();
      if (e.shield > 0) { ctx.fillStyle = "#E8FDFF"; rr(ctx, bx, by - 5, bw * e.shield / e.maxShield, 3, 1.5); ctx.fill(); }
      drawRune(ctx, bx - 9, by + 2, 6.5, e.el);
    }
    ctx.restore();
  }

  renderBoard(ctx) {
    // dig layer
    if (this.hasDig) {
      if (this.digDirty) this.redrawDig();
      ctx.drawImage(this.digCanvas, 0, 0);
    }
    // walls
    for (const w of this.walls) {
      const [x1, y1, x2, y2] = w.s;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#1B1440"; ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      if (w.pad) {
        ctx.strokeStyle = w.flash ? "#FFE0FF" : "#FF5FD0"; ctx.lineWidth = 7; ctx.stroke();
        w.flash = Math.max(0, (w.flash || 0) - 0.1);
      } else {
        ctx.strokeStyle = "#7C86A6"; ctx.lineWidth = 7; ctx.stroke();
        ctx.strokeStyle = "#B8C2E6"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x1, y1 - 2); ctx.lineTo(x2, y2 - 2); ctx.stroke();
      }
    }
    // conveyors
    for (const c of this.conveyors) {
      ctx.fillStyle = "#1B1440"; rr(ctx, c.x1 - 3, c.y - 8, c.x2 - c.x1 + 6, 16, 8); ctx.fill();
      ctx.fillStyle = "#4A3E78"; rr(ctx, c.x1, c.y - 5, c.x2 - c.x1, 10, 5); ctx.fill();
      ctx.save(); ctx.beginPath(); rr(ctx, c.x1, c.y - 5, c.x2 - c.x1, 10, 5); ctx.clip();
      ctx.strokeStyle = "#FFC93C"; ctx.lineWidth = 2.5;
      const dir = Math.sign(c.speed);
      for (let x = c.x1 - 20 + ((c.off % 20) + 20) % 20; x < c.x2 + 20; x += 20) {
        ctx.beginPath(); ctx.moveTo(x - 3 * dir, c.y - 3); ctx.lineTo(x + 3 * dir, c.y); ctx.lineTo(x - 3 * dir, c.y + 3); ctx.stroke();
      }
      ctx.restore();
    }
    // pegs
    for (const p of this.pegs) {
      ctx.fillStyle = "#1B1440"; ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 2, 0, 7); ctx.fill();
      ctx.fillStyle = p.flash > 0 ? "#FFF6C8" : "#FFC93C"; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.beginPath(); ctx.arc(p.x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.35, 0, 7); ctx.fill();
    }
    // spinners
    for (const s of this.spinners) {
      const ca = Math.cos(s.a) * s.len, sa = Math.sin(s.a) * s.len;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#1B1440"; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(s.x - ca, s.y - sa); ctx.lineTo(s.x + ca, s.y + sa); ctx.stroke();
      ctx.strokeStyle = "#E0884A"; ctx.lineWidth = 8; ctx.stroke();
      ctx.strokeStyle = "#FFC090"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#1B1440"; ctx.beginPath(); ctx.arc(s.x, s.y, 7, 0, 7); ctx.fill();
      ctx.fillStyle = "#FFC93C"; ctx.beginPath(); ctx.arc(s.x, s.y, 4.5, 0, 7); ctx.fill();
    }
    // gates
    for (const gt of this.gates) this.drawGate(ctx, gt);
    // cauldron mouth
    const mc = COLORS[this.mouthEl || "none"];
    const grd = ctx.createLinearGradient(0, BOARD_H - 18, 0, BOARD_H);
    grd.addColorStop(0, "rgba(0,0,0,0)"); grd.addColorStop(1, mc.main);
    ctx.globalAlpha = 0.35 + this.mouthPulse * 0.5;
    ctx.fillStyle = grd; ctx.fillRect(0, BOARD_H - 18, W, 18);
    ctx.globalAlpha = 1;
    // drops
    ctx.globalCompositeOperation = "lighter";
    for (const d of this.drops) {
      const s = d.w > 1 ? 9 + Math.min(8, Math.log2(d.w) * 1.5) : 9;
      ctx.drawImage(glow(d.el, 24), d.x - s, d.y - s, s * 2, s * 2);
    }
    ctx.globalCompositeOperation = "source-over";
    // flask
    this.drawFlask(ctx);
  }

  redrawDig() {
    if (!this.digCanvas) { this.digCanvas = document.createElement("canvas"); this.digCanvas.width = W; this.digCanvas.height = BOARD_H; }
    const c = this.digCanvas.getContext("2d");
    c.clearRect(0, 0, W, BOARD_H);
    for (let cy = 0; cy < this.rows; cy++) for (let cx = 0; cx < this.cols; cx++) {
      const hp = this.cells[cy * this.cols + cx];
      if (hp <= 0) continue;
      const x = cx * CELL, y = cy * CELL;
      const seed = ((cx * 73856093) ^ (cy * 19349663)) & 255;
      const k = hp / this.cellMax;
      c.fillStyle = k >= 1 ? (seed & 1 ? "#8E7BC8" : "#8473BC") : "#6A5AA0";
      c.fillRect(x, y, CELL, CELL);
      c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(x, y, CELL, 2);
      c.fillStyle = "rgba(20,10,40,.35)"; c.fillRect(x, y + CELL - 2, CELL, 2); c.fillRect(x + CELL - 1, y, 1, CELL);
      if (k < 1) { c.strokeStyle = "#2A1E50"; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 2, y + 3); c.lineTo(x + 6, y + 7); c.lineTo(x + 10, y + 5); c.stroke(); }
    }
    this.digDirty = false;
  }

  drawGate(ctx, gt) {
    const x = gt.x - gt.w / 2, y = gt.y - gt.h / 2;
    const col = COLORS[gt.el];
    if (gt.lock && gt.locked) {
      // crystal switch
      const s = gt.lock;
      const pulse = 1 + Math.sin(this.time * 5) * 0.08 + gt.flash * 0.3;
      ctx.save(); ctx.translate(s.sx, s.sy); ctx.scale(pulse, pulse);
      ctx.fillStyle = "#1B1440"; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(10, 0); ctx.lineTo(0, 14); ctx.lineTo(-10, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = col.main; ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(7, 0); ctx.lineTo(0, 11); ctx.lineTo(-7, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = col.core; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(3, -1); ctx.lineTo(-2, 1); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#FFF8EE"; ctx.font = "12px 'Lilita One', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 3; ctx.strokeStyle = "#1B1440";
      const txt = `${gt.lock.hits - gt.hits}`;
      ctx.strokeText(txt, s.sx + 16, s.sy - 10); ctx.fillText(txt, s.sx + 16, s.sy - 10);
      // locked bar
      ctx.fillStyle = "#1B1440"; rr(ctx, x - 3, y - 3, gt.w + 6, gt.h + 6, 9); ctx.fill();
      ctx.fillStyle = "#5A5280"; rr(ctx, x, y, gt.w, gt.h, 7); ctx.fill();
      ctx.strokeStyle = "#3A3260"; ctx.lineWidth = 2;
      for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x + (gt.w * i) / 5, y + 2); ctx.lineTo(x + (gt.w * i) / 5, y + gt.h - 2); ctx.stroke(); }
      ctx.globalAlpha = 0.85;
      this.gateLabel(ctx, gt, "#C8C0E8");
      ctx.globalAlpha = 1;
      return;
    }
    // glow
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.35 + gt.flash * 0.6;
    ctx.drawImage(glow(gt.el, 24), gt.x - gt.w * 0.8, gt.y - 30, gt.w * 1.6, 60);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#1B1440"; rr(ctx, x - 3, y - 3, gt.w + 6, gt.h + 6, 10); ctx.fill();
    const grd = ctx.createLinearGradient(0, y, 0, y + gt.h);
    grd.addColorStop(0, gt.flash > 0.5 ? col.core : col.main); grd.addColorStop(1, col.dark);
    ctx.fillStyle = grd; rr(ctx, x, y, gt.w, gt.h, 8); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.35)"; rr(ctx, x + 4, y + 2, gt.w - 8, 4, 2); ctx.fill();
    drawRune(ctx, x + 11, gt.y, 6, gt.el, true);
    this.gateLabel(ctx, gt, "#FFFFFF");
  }

  gateLabel(ctx, gt, fill) {
    ctx.font = "17px 'Lilita One', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = 4; ctx.strokeStyle = "#1B1440"; ctx.lineJoin = "round";
    const s = "×" + gt.m;
    ctx.strokeText(s, gt.x + 6, gt.y + 1);
    ctx.fillStyle = fill; ctx.fillText(s, gt.x + 6, gt.y + 1);
  }

  drawFlask(ctx) {
    const im = this.img.flask;
    if (!im) return;
    const h = 54, w = (im.width / im.height) * h;
    const tilt = this.flaskTilt + (this.flaskPour > 0 ? 0.0 : 0);
    ctx.save();
    ctx.translate(this.flaskX, 30);
    ctx.rotate(Math.PI + tilt * 0.6); // upside down: neck pointing down
    // liquid glow inside
    const fill = this.dropsLeft / this.dropsTotal;
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.25 + 0.6 * fill;
    ctx.drawImage(glow(null, 24), -w * 0.55, -h * 0.75, w * 1.1, h * 1.0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(im, -w / 2, -h / 2, w, h);
    ctx.restore();
    // drop counter badge
    ctx.font = "15px 'Lilita One', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = 4; ctx.strokeStyle = "#1B1440";
    const s = String(this.dropsLeft);
    ctx.strokeText(s, this.flaskX, 18); ctx.fillStyle = this.dropsLeft > 0 ? "#FFE45C" : "#FF7A7A"; ctx.fillText(s, this.flaskX, 18);
  }

  renderFx(ctx, lane) {
    ctx.globalCompositeOperation = "lighter";
    for (const p of this.fx) {
      if (!!p.lane !== lane) continue;
      const k = 1 - p.t / p.life;
      ctx.globalAlpha = k;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.5 + k * 0.5), 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    if (!lane) return;
    // floating numbers
    for (const tx of this.texts) {
      const k = tx.t / tx.life;
      const big = tx.mult > 1, small = tx.mult < 1;
      const size = big ? 19 : small ? 11 : 14;
      const pop = k < 0.15 ? 0.6 + k / 0.15 * 0.6 : 1.2 - Math.min(0.2, k);
      ctx.save();
      ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      ctx.translate(tx.x, tx.y); ctx.scale(pop, pop);
      ctx.font = `${size}px 'Lilita One', sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 4; ctx.strokeStyle = "#1B1440"; ctx.lineJoin = "round";
      ctx.strokeText(tx.s, 0, 0);
      ctx.fillStyle = small ? "#B8B0D8" : big ? COLORS[tx.el || "none"].core : "#FFFFFF";
      ctx.fillText(tx.s, 0, 0);
      if (big) {
        ctx.font = "10px 'Lilita One', sans-serif";
        ctx.strokeText(t("weak"), 0, -14); ctx.fillStyle = "#FFE45C"; ctx.fillText(t("weak"), 0, -14);
      }
      ctx.restore();
    }
  }

  renderOverlay(ctx) {
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    if (this.comboShow > 0 && this.combo >= 20) {
      const s = 1 + Math.min(0.6, Math.log10(this.combo) * 0.15);
      ctx.save(); ctx.translate(W - 70, 70); ctx.rotate(-0.12); ctx.scale(s, s);
      ctx.globalAlpha = Math.min(1, this.comboShow * 2);
      ctx.font = "22px 'Lilita One', sans-serif"; ctx.lineWidth = 6; ctx.strokeStyle = "#1B1440";
      const txt = "×" + fmt(this.combo);
      ctx.strokeText(txt, 0, 0); ctx.fillStyle = "#FFE45C"; ctx.fillText(txt, 0, 0);
      ctx.font = "11px 'Lilita One', sans-serif"; ctx.lineWidth = 4;
      ctx.strokeText("COMBO", 0, -17); ctx.fillStyle = "#FF8AD0"; ctx.fillText("COMBO", 0, -17);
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
    if (this.hint > 0 && !this.over) {
      const a = 0.6 + Math.sin(this.time * 5) * 0.4;
      ctx.save(); ctx.globalAlpha = a;
      ctx.font = "20px 'Lilita One', sans-serif"; ctx.lineWidth = 6; ctx.strokeStyle = "#1B1440";
      ctx.strokeText(t("tapToPour"), W / 2, BOARD_Y + 120); ctx.fillStyle = "#FFFFFF"; ctx.fillText(t("tapToPour"), W / 2, BOARD_Y + 120);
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

// tinted silhouette cache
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

// element runes: fire = flame, frost = snowflake, storm = bolt
export function drawRune(ctx, x, y, r, el, onGate = false) {
  const col = COLORS[el] || COLORS.none;
  ctx.save();
  ctx.translate(x, y);
  if (!onGate) {
    ctx.fillStyle = "#1B1440"; ctx.beginPath(); ctx.arc(0, 0, r + 2, 0, 7); ctx.fill();
    ctx.fillStyle = col.main; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = onGate ? "#FFFFFF" : "#1B1440";
  ctx.fillStyle = onGate ? "#FFFFFF" : "#1B1440";
  ctx.lineWidth = Math.max(1.2, r * 0.25); ctx.lineCap = "round"; ctx.lineJoin = "round";
  const k = r * 0.7;
  if (el === "fire") {
    ctx.beginPath(); ctx.moveTo(0, -k); ctx.quadraticCurveTo(k * 0.9, 0, 0, k); ctx.quadraticCurveTo(-k * 0.9, 0, 0, -k); ctx.fill();
  } else if (el === "frost") {
    for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; ctx.beginPath(); ctx.moveTo(Math.cos(a) * k, Math.sin(a) * k); ctx.lineTo(-Math.cos(a) * k, -Math.sin(a) * k); ctx.stroke(); }
  } else if (el === "storm") {
    ctx.beginPath(); ctx.moveTo(k * 0.3, -k); ctx.lineTo(-k * 0.4, k * 0.1); ctx.lineTo(k * 0.2, k * 0.1); ctx.lineTo(-k * 0.3, k); ctx.stroke();
  }
  ctx.restore();
}
