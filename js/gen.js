// Seeded board generator: earth shelves with gated openings, chambers with mechanisms.
// Board space 360 x 420. Output matches the Game level format (rocks, gates, pegs, spinners, pads, dig).

const W = 360, BH = 420;

function rng(seed) {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

export function generate(spec) {
  const r = rng(spec.seed);
  const rand = (a, b) => a + r() * (b - a);
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  const rocks = [], gates = [], pegs = [], spinners = [], pads = [], dig = [];

  // --- side walls (wavy) ---
  const wallProfile = (side) => {
    const pts = [];
    for (let y = 0; y <= BH; y += 30) {
      const t = 18 + Math.abs(Math.sin(y * 0.021 + side * 2 + spec.seed)) * 30 + rand(-4, 4);
      pts.push([side ? W - t : t, y]);
    }
    return pts;
  };
  const lw = wallProfile(0), rw = wallProfile(1);
  const wallX = (prof, y) => { const i = Math.min(prof.length - 2, Math.floor(y / 30)); const k = (y - i * 30) / 30; return prof[i][0] * (1 - k) + prof[i + 1][0] * k; };
  rocks.push([[0, 0], ...lw, [0, BH]]);
  rocks.push([[W, BH], ...rw.slice().reverse(), [W, 0]]);

  // --- shelves ---
  const nS = spec.shelves;
  const top = 104, bottom = 388;
  const shelfY = [];
  for (let i = 0; i < nS; i++) shelfY.push(top + ((bottom - top) * i) / (nS - 1) + (i > 0 && i < nS - 1 ? rand(-14, 14) : 0));
  const palette = spec.palette;
  const multAt = (i) => { const [a, b] = spec.mults; return Math.round(a + ((b - a) * i) / Math.max(1, nS - 1) + rand(-0.6, 0.9)); };
  const lockShelf = spec.lock ? (spec.lock.shelf ?? Math.floor(nS / 2)) : -1;

  shelfY.forEach((ys, si) => {
    const last = si === nS - 1;
    const lx = wallX(lw, ys) - 6, rx = wallX(rw, ys) + 6;
    const span = rx - lx;
    // openings
    let k = last ? Math.min(3, palette.length + (spec.extraExit ? 1 : 0)) : pick(spec.openings || [2, 2, 3, 3]);
    const widths = [];
    for (let j = 0; j < k; j++) widths.push(rand(44, 68));
    const isLock = si === lockShelf;
    let lockIdx = -1;
    if (isLock) { lockIdx = Math.floor(k / 2); widths[lockIdx] = rand(88, 108); }
    const total = widths.reduce((a, b) => a + b, 0);
    const restW = span - total;
    if (restW < (k + 1) * 26) { k = Math.max(2, k - 1); widths.length = k; }
    const rest = span - widths.reduce((a, b) => a + b, 0);
    // random piece widths summing to rest
    const ws = []; let acc = 0;
    for (let j = 0; j <= k; j++) { const v = rand(0.6, 1.6); ws.push(v); acc += v; }
    const pieces = ws.map((v) => (v / acc) * rest);
    let x = lx;
    const th = rand(34, 52);
    // elements for this shelf's openings
    const els = [];
    if (last) { const p = palette.slice(); for (let j = 0; j < k; j++) els.push(p.length ? p.splice(Math.floor(r() * p.length), 1)[0] : pick(palette)); }
    else for (let j = 0; j < k; j++) els.push(pick(palette));
    const pieceOff = [];
    const tilt = rand(-0.14, 0.14);
    for (let j = 0; j <= k; j++) pieceOff.push(rand(-16, 16));
    const pcs = [];
    for (let j = 0; j <= k; j++) {
      const pw = pieces[j];
      const x0 = x, x1 = x + pw;
      const yo = ys + pieceOff[j] + tilt * ((x0 + x1) / 2 - W / 2);
      const t = th * rand(0.8, 1.25);
      // tent-shaped top so drops slide into the openings (never rest on a shelf), bumpy bottom
      const peakH = Math.min(pw * 0.42, 34) + rand(0, 6);
      const px = x0 + pw * rand(0.3, 0.7);
      const yTop = yo - t / 2;
      const lTop = yTop + (j > 0 ? 6 : -peakH), rTop = yTop + (j < k ? 6 : -peakH);
      const rBot = yo + t / 2 + rand(-4, 6), lBot = yo + t / 2 + rand(-4, 6);
      const poly = [[x0, lTop], [px, yTop - peakH], [x1, rTop], [x1, last ? BH + 2 : rBot]];
      if (!last && pw > 60) poly.push([x0 + pw * 0.5, yo + t / 2 + rand(2, 12)]);
      poly.push([x0, last ? BH + 2 : lBot]);
      rocks.push(poly);
      pcs.push({ x0, x1, lTop, rTop, lBot: last ? BH : lBot, rBot: last ? BH : rBot });
      x = x1 + (j < k ? widths[j] : 0);
    }
    // gates span each opening and sink into the earth on both sides, at a height where both sides are solid
    const EMBED = 10;
    for (let j = 0; j < k; j++) {
      const a = pcs[j], b = pcs[j + 1];
      const ow = b.x0 - a.x1;
      const top = Math.max(a.rTop, b.lTop) + 8, bot = Math.min(a.rBot, b.lBot) - 8;
      const gy = top <= bot ? top + (bot - top) * rand(0.25, 0.6) : (Math.max(a.rTop, b.lTop) + Math.min(a.rBot, b.lBot)) / 2;
      const cx = (a.x1 + b.x0) / 2, gw = ow + EMBED * 2;
      if (j === lockIdx) gates.push([cx, gy, gw, spec.lock.el || els[j], spec.lock.m, { lock: spec.lock.hits, posts: false }]);
      else if (!(spec.gaps && r() < spec.gaps)) gates.push([cx, gy, gw, els[j], Math.max(2, multAt(si)), { posts: false }]);
    }
  });

  // --- chambers between shelves ---
  const mech = { ...spec.mech };
  for (let ci = 0; ci < nS; ci++) {
    const y0 = ci === 0 ? 58 : shelfY[ci - 1] + 26, y1 = shelfY[ci] - 30;
    if (y1 - y0 < 24) continue;
    const cy = (y0 + y1) / 2;
    const lx = wallX(lw, cy) + 14, rx = wallX(rw, cy) - 14;
    const roll = r();
    if (ci > 0 && mech.mover > 0 && roll < 0.5) {
      mech.mover--;
      const w = rand(56, 76);
      gates.push([(lx + rx) / 2, cy, w, pick(palette), Math.max(2, multAt(ci) + 1), { move: [lx + w / 2 + 4, rx - w / 2 - 4, rand(2.2, 3.4), r()], posts: false }]);
    } else if (ci > 0 && mech.dig > 0 && roll < 0.75) {
      mech.dig--;
      const dx0 = lx - 10 + rand(0, 30), dx1 = rx + 10 - rand(0, 30);
      dig.push({ x: dx0, y: y0 - 8, w: dx1 - dx0, h: y1 - y0 + 14, hp: spec.digHp || 2 });
    } else if (ci > 0 && mech.spinner > 0) {
      mech.spinner--;
      const n = rx - lx > 220 ? 2 : 1;
      for (let j = 0; j < n; j++) spinners.push({ x: lx + ((rx - lx) * (j + 0.5)) / n + rand(-14, 14), y: cy, len: rand(22, 32), speed: (j % 2 ? -1 : 1) * rand(2, 3) });
    } else if (ci > 0) {
      // rock island or peg cluster
      if (r() < 0.5) {
        const ix = rand(lx + 50, rx - 50), rad = Math.min(30, (y1 - y0) / 2 + 4);
        const n = 7, poly = [];
        for (let j = 0; j < n; j++) { const a = (j / n) * Math.PI * 2; poly.push([ix + Math.cos(a) * rad * rand(0.8, 1.3), cy + Math.sin(a) * rad * 0.7 * rand(0.8, 1.2)]); }
        rocks.push(poly);
      } else {
        for (let x = lx + 16; x < rx - 10; x += rand(30, 44)) pegs.push([x, cy + rand(-8, 8), 4.5]);
      }
    }
    if (ci > 0 && y1 - y0 > 40 && r() < 0.75) {
      // extra earth islands hugging the walls so chambers are never empty
      const side = r() < 0.5 ? 0 : 1;
      const wx = side ? wallX(rw, cy) : wallX(lw, cy);
      const bw = rand(26, 48), bh = Math.min(34, (y1 - y0) * 0.6);
      const by = cy + rand(-8, 8);
      rocks.push(side
        ? [[wx + 8, by - bh / 2 - 6], [wx - bw, by - 4], [wx - bw * 0.7, by + bh / 2], [wx + 8, by + bh / 2 + 6]]
        : [[wx - 8, by - bh / 2 - 6], [wx + bw, by - 4], [wx + bw * 0.7, by + bh / 2], [wx - 8, by + bh / 2 + 6]]);
    }
    if (ci > 0 && spec.pads && r() < spec.pads) {
      const side = r() < 0.5 ? 0 : 1;
      const wx = side ? wallX(rw, cy) : wallX(lw, cy);
      pads.push(side ? [wx + 2, cy - 14, wx - 12, cy + 14] : [wx - 2, cy - 14, wx + 12, cy + 14]);
    }
  }
  // pegs must leave a drop-wide gap to the earth and to gates, or they form pockets that trap drops
  const segD = (px, py, ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
  };
  const inPoly = (px, py, poly) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };
  const clear = ([x, y]) => {
    for (const poly of rocks) {
      if (inPoly(x, y, poly)) return false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if (segD(x, y, poly[j][0], poly[j][1], poly[i][0], poly[i][1]) < 20) return false;
    }
    for (const g of gates) if (Math.abs(x - g[0]) < g[2] / 2 + 14 && Math.abs(y - g[1]) < 22) return false;
    return true;
  };
  const freePegs = pegs.filter(clear);
  return { rocks, gates, pegs: freePegs, spinners, pads, dig };
}
