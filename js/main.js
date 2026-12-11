import { Game, W, H, BOARD_Y, BOARD_H, COLORS, drawRune } from "./game.js";
import { LEVELS, ENEMIES, ACTS, BEATS } from "./levels.js";
import { LANGS, detectLang, setLang, getLang, t } from "./i18n.js";
import { initAudio, sfx, startMusic, stopMusic, setMuted, isMuted } from "./audio.js";

const $ = (s) => document.querySelector(s);
const canvas = $("#game");
const ctx = canvas.getContext("2d");
const IMG_NAMES = ["cauldron", "flask", "enemy_imp", "enemy_golem", "enemy_wisp", "enemy_brute", "enemy_wraith", "enemy_ogre", "enemy_knight"];
const images = {};
let bg = null, game = null, current = 0, paused = false, last = 0, scale = 1, extra = 0;
let save = JSON.parse(localStorage.getItem("pp_save") || '{"stars":[]}');

// ---------- boot ----------
async function boot() {
  await Promise.all(IMG_NAMES.map((n) => new Promise((res) => {
    const im = new Image();
    im.onload = () => { images[n] = im; res(); };
    im.onerror = res;
    im.src = `img/${n}.png`;
  })));
  const sel = $("#lang-select");
  for (const [k, v] of Object.entries(LANGS)) { const o = document.createElement("option"); o.value = k; o.textContent = v; sel.appendChild(o); }
  setLang(detectLang());
  sel.value = getLang();
  sel.onchange = () => { setLang(sel.value); sfx.click(); };
  try { await document.fonts.load("20px 'Lilita One'"); } catch (e) { /* offline */ }
  resize();
  window.addEventListener("resize", resize);
  syncMute();
  bindUI();
  const prm = new URLSearchParams(location.search);
  if (prm.has("level")) {
    const n = Math.max(1, Math.min(LEVELS.length, +prm.get("level"))) - 1;
    openIntro(n);
    if (prm.has("preview")) { paused = true; show(null); } else startLevel();
  }
  requestAnimationFrame(loop);
}

function laneZoom() { return Math.min(1.28, 1 + extra / 500); }

function resize() {
  const r = $("#app").getBoundingClientRect();
  const dpr = Math.min(2.5, window.devicePixelRatio || 1);
  canvas.width = Math.round(r.width * dpr);
  canvas.height = Math.round(r.height * dpr);
  scale = canvas.width / W;
  extra = Math.max(0, canvas.height / scale - H);
  bg = makeBackground();
  if (game) game.setZoom(laneZoom());
}

// ---------- background ----------
function makeBackground() {
  const c = document.createElement("canvas");
  c.width = canvas.width; c.height = canvas.height;
  const x = c.getContext("2d");
  x.scale(scale, scale);
  x.translate(0, extra);
  // sky
  const sky = x.createLinearGradient(0, -extra, 0, BOARD_Y);
  sky.addColorStop(0, "#2E2490"); sky.addColorStop(0.55, "#B45CC8"); sky.addColorStop(1, "#FF9E8A");
  x.fillStyle = sky; x.fillRect(0, -extra, W, BOARD_Y + extra);
  // sun
  const sun = x.createRadialGradient(250, 150, 0, 250, 150, 70);
  sun.addColorStop(0, "rgba(255,240,180,.95)"); sun.addColorStop(0.35, "rgba(255,200,120,.6)"); sun.addColorStop(1, "rgba(255,160,120,0)");
  x.fillStyle = sun; x.fillRect(150, 60, 200, 160);
  // stars
  x.fillStyle = "rgba(255,255,255,.7)";
  for (let i = 0; i < 26 + extra / 4; i++) { const sx = (i * 137) % W, sy = ((i * 71) % (90 + extra)) - extra; x.fillRect(sx, sy, 1.5, 1.5); }
  // far mountains
  const hills = (y0, amp, col, seed) => {
    x.fillStyle = col; x.beginPath(); x.moveTo(0, BOARD_Y);
    for (let i = 0; i <= 36; i++) { const px = (i / 36) * W; x.lineTo(px, y0 - Math.abs(Math.sin(i * 0.9 + seed)) * amp - Math.sin(i * 2.3 + seed) * amp * 0.25); }
    x.lineTo(W, BOARD_Y); x.closePath(); x.fill();
  };
  hills(160, 46, "#7A3FA8", 1);
  hills(178, 30, "#5A2E8E", 3);
  // castle silhouette behind cauldron
  x.fillStyle = "#3E2270";
  x.fillRect(4, 104, 30, 90); x.fillRect(0, 96, 10, 14); x.fillRect(14, 96, 8, 14); x.fillRect(26, 96, 10, 14);
  x.beginPath(); x.moveTo(34, 130); x.lineTo(52, 112); x.lineTo(70, 130); x.closePath(); x.fill(); x.fillRect(38, 130, 28, 64);
  x.fillStyle = "#FFC93C"; x.fillRect(16, 130, 5, 8); x.fillRect(48, 145, 6, 9);
  // ground
  const gr = x.createLinearGradient(0, 186, 0, BOARD_Y);
  gr.addColorStop(0, "#5BCB6E"); gr.addColorStop(0.18, "#3FA45A"); gr.addColorStop(0.2, "#8A6A4A"); gr.addColorStop(1, "#5A3E32");
  x.fillStyle = gr; x.fillRect(0, 186, W, BOARD_Y - 186);
  // road stones
  x.fillStyle = "rgba(255,230,190,.18)";
  for (let i = 0; i < 18; i++) { x.beginPath(); x.ellipse(10 + i * 21, 205 + (i % 2) * 5, 8, 3, 0, 0, 7); x.fill(); }
  // grass tufts
  x.fillStyle = "#7FE08A";
  for (let i = 0; i < 30; i++) { const gx = (i * 53) % W; x.beginPath(); x.moveTo(gx, 189); x.lineTo(gx + 2, 182); x.lineTo(gx + 4, 189); x.fill(); }

  // board backdrop
  const bd = x.createLinearGradient(0, BOARD_Y, 0, H);
  bd.addColorStop(0, "#2A1E6A"); bd.addColorStop(1, "#160F3A");
  x.fillStyle = bd; x.fillRect(0, BOARD_Y, W, BOARD_H);
  // stone bricks
  x.strokeStyle = "rgba(140,120,220,.10)"; x.lineWidth = 1;
  for (let row = 0; row < BOARD_H / 22; row++) {
    const y = BOARD_Y + row * 22;
    x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke();
    for (let col = 0; col < 9; col++) { const bx = col * 44 + (row % 2) * 22; x.beginPath(); x.moveTo(bx, y); x.lineTo(bx, y + 22); x.stroke(); }
  }
  // vignette
  const vg = x.createRadialGradient(W / 2, BOARD_Y + BOARD_H / 2, 80, W / 2, BOARD_Y + BOARD_H / 2, 330);
  vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(8,4,24,.55)");
  x.fillStyle = vg; x.fillRect(0, BOARD_Y, W, BOARD_H);
  // frame between lane and board
  x.fillStyle = "#1B1440"; x.fillRect(0, BOARD_Y - 4, W, 8);
  x.fillStyle = "#FFC93C"; x.fillRect(0, BOARD_Y - 2, W, 3);
  // bottom basin
  x.fillStyle = "#1B1440"; x.fillRect(0, H - 4, W, 4);
  return c;
}

// ---------- loop ----------
function loop(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0);
  last = ts;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(bg, 0, 0);
  ctx.setTransform(scale, 0, 0, scale, 0, extra * scale);
  if (game) {
    if (!paused) game.update(dt);
    game.render(ctx);
  }
  requestAnimationFrame(loop);
}

// ---------- screens ----------
function show(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.add("hidden"));
  if (id) $(id).classList.remove("hidden");
  $("#hud").classList.toggle("hidden", !game || id === "#screen-map" || id === "#screen-title");
}

function syncMute() {
  for (const b of [$("#btn-mute"), $("#btn-mute-hud")]) b.classList.toggle("off", isMuted());
}

function unlocked(i) { return i === 0 || (save.stars[i - 1] || 0) > 0; }

function buildMap() {
  const list = $("#map-list");
  list.innerHTML = "";
  ACTS.forEach(([a, b], ai) => {
    const act = document.createElement("div");
    act.className = "act";
    act.innerHTML = `<h3>${t("act" + (ai + 1))}</h3>`;
    const nodes = document.createElement("div");
    nodes.className = "nodes";
    for (let i = a; i < b; i++) {
      const n = document.createElement("button");
      const st = save.stars[i] || 0;
      n.className = "node" + (LEVELS[i].boss ? " boss" : "") + (unlocked(i) ? "" : " locked");
      n.innerHTML = `${unlocked(i) ? i + 1 : "🔒"}<span class="nstars">${[0, 1, 2].map((k) => `<span class="${k < st ? "" : "dim"}">★</span>`).join("")}</span>`;
      if (unlocked(i)) n.onclick = () => { sfx.click(); openIntro(i); };
      nodes.appendChild(n);
    }
    act.appendChild(nodes);
    list.appendChild(act);
  });
  $("#star-total").textContent = `${save.stars.reduce((a, b) => a + (b || 0), 0)} / ${LEVELS.length * 3}`;
}

function openMap() { game = null; stopMusic(); buildMap(); show("#screen-map"); }

function openIntro(i) {
  current = i;
  const L = LEVELS[i];
  game = new Game(L, i, images, onEnd);
  game.setZoom(laneZoom());
  paused = true;
  $("#intro-title").textContent = t("level", { n: i + 1 });
  $("#intro-tip").textContent = t("tips")[i];
  const counts = {};
  for (const [ty, n] of L.enemies) counts[ty] = (counts[ty] || 0) + n;
  $("#intro-enemies").innerHTML = Object.keys(counts).map((ty) => {
    const d = ENEMIES[ty];
    const weakEl = d.el === "prism" ? null : Object.keys(BEATS).find((k) => BEATS[k] === d.el);
    const tag = d.el === "prism" ? t("shifting") : `<span class="el ${weakEl}">${t("weakTo", { el: t(weakEl) })}</span>`;
    return `<div class="foe"><img src="img/${d.img}.png" alt=""><b class="cnt">×${counts[ty]}</b> ${t(ty)}<span class="weak">${tag}</span>${d.shield ? `<span class="weak">${t("shield")}</span>` : ""}</div>`;
  }).join("");
  $("#hud-level").textContent = t("level", { n: i + 1 });
  show("#screen-intro");
}

function startLevel() {
  initAudio();
  paused = false;
  show(null);
  $("#hud").classList.remove("hidden");
  startMusic(!!LEVELS[current].boss);
}

function onEnd(res) {
  stopMusic();
  if (res.win) {
    save.stars[current] = Math.max(save.stars[current] || 0, res.stars);
    localStorage.setItem("pp_save", JSON.stringify(save));
  }
  $("#result-title").textContent = res.win ? t("victory") : t("defeat");
  $("#result-text").textContent = res.win ? t("resultWin", { n: res.dropsLeft }) : res.reason === "reach" ? t("resultLoseReach") : t("resultLoseEmpty");
  const stars = [...$("#result-stars").children];
  stars.forEach((s) => s.classList.remove("on"));
  stars.forEach((s, k) => { if (k < res.stars) setTimeout(() => { s.classList.add("on"); sfx.star(k); }, 350 + k * 320); });
  $("#btn-next").classList.toggle("hidden", !res.win || current >= LEVELS.length - 1);
  show("#screen-result");
}

function bindUI() {
  $("#btn-play").onclick = () => { initAudio(); sfx.click(); openMap(); };
  $("#btn-map-back").onclick = () => { sfx.click(); show("#screen-title"); };
  $("#btn-start").onclick = () => { sfx.click(); startLevel(); };
  $("#btn-pause").onclick = (e) => { e.stopPropagation(); if (!game || game.over) return; paused = true; sfx.click(); show("#screen-pause"); };
  $("#btn-resume").onclick = () => { sfx.click(); paused = false; show(null); $("#hud").classList.remove("hidden"); };
  $("#btn-restart").onclick = () => { sfx.click(); openIntro(current); };
  $("#btn-quit").onclick = () => { sfx.click(); openMap(); };
  $("#btn-retry").onclick = () => { sfx.click(); openIntro(current); };
  $("#btn-levels").onclick = () => { sfx.click(); openMap(); };
  $("#btn-next").onclick = () => { sfx.click(); openIntro(current + 1); };
  const toggleMute = (e) => { e.stopPropagation(); initAudio(); setMuted(!isMuted()); syncMute(); };
  $("#btn-mute").onclick = toggleMute;
  $("#btn-mute-hud").onclick = toggleMute;

  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (game && !paused) { initAudio(); game.pour(); }
  });
  window.addEventListener("keydown", (e) => {
    if ((e.code === "Space" || e.code === "Enter") && game && !paused) { e.preventDefault(); game.pour(); }
    if (e.code === "Escape" && game && !game.over) { paused ? $("#btn-resume").click() : $("#btn-pause").click(); }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && game && !paused && !game.over) { paused = true; show("#screen-pause"); }
  });
}

boot();
