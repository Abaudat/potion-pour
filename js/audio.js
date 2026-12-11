// Procedural Web Audio: SFX + a small looping arcade tune.
let ctx = null, master = null, sfxBus = null, musicBus = null;
let muted = localStorage.getItem("pp_muted") === "1";
let musicTimer = null, musicStep = 0, musicBoss = false, nextNoteTime = 0;
const lastPlay = {};

export function isMuted() { return muted; }

export function initAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.8;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 6;
  master.connect(comp).connect(ctx.destination);
  sfxBus = ctx.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);
  musicBus = ctx.createGain(); musicBus.gain.value = 0.22; musicBus.connect(master);
}

export function setMuted(m) {
  muted = m;
  localStorage.setItem("pp_muted", m ? "1" : "0");
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.05);
}

function throttle(key, ms) {
  const now = performance.now();
  if (lastPlay[key] && now - lastPlay[key] < ms) return true;
  lastPlay[key] = now;
  return false;
}

function tone({ type = "sine", f = 440, f2 = null, dur = 0.15, vol = 0.3, attack = 0.005, bus = sfxBus, when = 0 }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + when;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(bus);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

let noiseBuf = null;
function noise({ dur = 0.2, vol = 0.3, type = "bandpass", f = 1000, f2 = null, q = 1, when = 0 }) {
  if (!ctx) return;
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t0 = ctx.currentTime + when;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t0);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(fl).connect(g).connect(sfxBus);
  s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.02);
}

export const sfx = {
  pour() { tone({ type: "sine", f: 520, f2: 880, dur: 0.12, vol: 0.25 }); },
  plink(count) {
    if (throttle("plink", 35)) return;
    const f = Math.min(2400, 700 + Math.log2(1 + count) * 160) * (0.95 + Math.random() * 0.1);
    tone({ type: "triangle", f, f2: f * 1.02, dur: 0.07, vol: 0.12 });
  },
  gate(mult) {
    if (throttle("gate", 60)) return;
    noise({ dur: 0.18, vol: 0.18, f: 600, f2: 2400, q: 2 });
    tone({ type: "square", f: 180 + mult * 40, f2: 90, dur: 0.12, vol: 0.08 });
  },
  collect() { if (throttle("collect", 45)) return; tone({ type: "sine", f: 1200, f2: 1800, dur: 0.06, vol: 0.06 }); },
  hit(el, weak) {
    if (throttle("hit" + el, 50)) return;
    if (el === "fire") noise({ dur: 0.22, vol: 0.22, type: "lowpass", f: 3000, f2: 400 });
    else if (el === "frost") { tone({ type: "sine", f: 2200, f2: 1600, dur: 0.18, vol: 0.12 }); tone({ type: "sine", f: 3300, dur: 0.12, vol: 0.06 }); }
    else if (el === "storm") { tone({ type: "sawtooth", f: 900, f2: 120, dur: 0.16, vol: 0.12 }); noise({ dur: 0.08, vol: 0.15, type: "highpass", f: 3000 }); }
    else tone({ type: "triangle", f: 600, f2: 300, dur: 0.1, vol: 0.12 });
    if (weak && !throttle("crunch", 120)) { noise({ dur: 0.25, vol: 0.35, type: "lowpass", f: 900, f2: 120 }); tone({ type: "sine", f: 120, f2: 45, dur: 0.25, vol: 0.4 }); }
  },
  death() { if (throttle("death", 80)) return; tone({ type: "square", f: 400, f2: 60, dur: 0.3, vol: 0.12 }); noise({ dur: 0.3, vol: 0.2, f: 800, f2: 200 }); },
  hurt() { tone({ type: "sawtooth", f: 200, f2: 50, dur: 0.6, vol: 0.3 }); noise({ dur: 0.5, vol: 0.3, type: "lowpass", f: 600 }); },
  unlock() { [660, 880, 1320].forEach((f, i) => tone({ type: "triangle", f, dur: 0.15, vol: 0.15, when: i * 0.07 })); },
  dig() { if (throttle("dig", 40)) return; noise({ dur: 0.07, vol: 0.12, type: "bandpass", f: 400 + Math.random() * 300, q: 3 }); },
  star(i) { tone({ type: "triangle", f: [784, 988, 1319][i] || 1319, dur: 0.35, vol: 0.25 }); tone({ type: "sine", f: ([784, 988, 1319][i] || 1319) * 2, dur: 0.25, vol: 0.08 }); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone({ type: "triangle", f, dur: 0.3, vol: 0.2, when: i * 0.1 })); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone({ type: "triangle", f, dur: 0.35, vol: 0.2, when: i * 0.14 })); },
  click() { tone({ type: "triangle", f: 880, f2: 1200, dur: 0.06, vol: 0.12 }); },
};

// --- Music: 16-step loop, marimba-ish lead + pizzicato bass + light drums
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
const LEAD_A = [0, -1, 2, -1, 4, 2, -1, 5, 4, -1, 2, -1, 3, -1, 1, -1];
const LEAD_B = [5, -1, 4, 2, 4, -1, 7, -1, 6, 5, 4, -1, 2, 3, 1, -1];
const BASS = [0, 0, 7, 0, 5, 5, 3, 4];
const BOSS_LEAD = [0, 0, 3, -1, 0, 0, 4, -1, 0, 0, 5, 4, 3, -1, 1, -1];

function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

function scheduleStep(step, time) {
  const bar = Math.floor(step / 16) % 4;
  const s = step % 16;
  const root = musicBoss ? 57 : 60;
  const lead = musicBoss ? BOSS_LEAD : (bar % 2 ? LEAD_B : LEAD_A);
  const when = time - ctx.currentTime;
  if (lead[s] >= 0) {
    const f = midi(root + 12 + SCALE[lead[s]]);
    tone({ type: "triangle", f, dur: 0.22, vol: 0.32, bus: musicBus, when });
    tone({ type: "sine", f: f * 4, dur: 0.05, vol: 0.06, bus: musicBus, when });
  }
  if (s % 2 === 0) {
    const bn = BASS[(s / 2) | 0] + (bar === 3 ? 5 : 0);
    tone({ type: musicBoss ? "sawtooth" : "triangle", f: midi(root - 12 + bn), dur: 0.18, vol: musicBoss ? 0.22 : 0.4, bus: musicBus, when });
  }
  if (s % 4 === 0) tone({ type: "sine", f: 150, f2: 45, dur: 0.14, vol: 0.6, bus: musicBus, when });
  if (s % 4 === 2) noise({ dur: 0.05, vol: 0.06, type: "highpass", f: 6000, when });
  if (musicBoss && s % 8 === 4) noise({ dur: 0.12, vol: 0.12, type: "bandpass", f: 1800, when });
}

export function startMusic(boss = false) {
  if (!ctx) return;
  musicBoss = boss;
  if (musicTimer) return;
  nextNoteTime = ctx.currentTime + 0.1;
  musicStep = 0;
  musicTimer = setInterval(() => {
    const stepDur = musicBoss ? 0.125 : 0.14;
    while (nextNoteTime < ctx.currentTime + 0.25) {
      scheduleStep(musicStep++, nextNoteTime);
      nextNoteTime += stepDur;
    }
  }, 60);
}

export function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
}
