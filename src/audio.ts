// Audio original sintetizado con Web Audio: efectos y una melodía propia de "obra alegre".
let ac: AudioContext | null = null;
let master: GainNode, musicG: GainNode, sfxG: GainNode;
export const settings = { music: true, sfx: true, vol: 0.8 };
let playing = false, timer = 0, nextT = 0, step = 0;

function ensure() {
  if (ac) return ac;
  const A = window.AudioContext || (window as any).webkitAudioContext; if (!A) return null;
  ac = new A(); master = ac.createGain(); master.gain.value = settings.vol; master.connect(ac.destination);
  musicG = ac.createGain(); musicG.gain.value = 0.5; musicG.connect(master);
  sfxG = ac.createGain(); sfxG.gain.value = 0.9; sfxG.connect(master);
  return ac;
}
export function suspendAudio(hide: boolean) { if (!ac) return; if (hide) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); }
export function unlock() { const a = ensure(); if (a && a.state === 'suspended') a.resume(); }

function tone(freq: number, t: number, dur: number, type: OscillatorType, vol: number, dest: AudioNode, slide = 0) {
  const a = ac!, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
}
function noise(t: number, dur: number, vol: number, dest: AudioNode, hp = 2000) {
  const a = ac!, n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = buf; f.type = 'highpass'; f.frequency.value = hp; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(dest); s.start(t);
}
const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export type Sfx = 'click' | 'coin' | 'build' | 'done' | 'error' | 'win' | 'lose' | 'buy' | 'star';
export function sfx(name: Sfx) {
  if (!settings.sfx) return; const a = ensure(); if (!a) return; const t = a.currentTime;
  switch (name) {
    case 'click': tone(660, t, 0.06, 'square', 0.12, sfxG); break;
    case 'coin': tone(988, t, 0.09, 'square', 0.14, sfxG); tone(1319, t + 0.07, 0.22, 'square', 0.14, sfxG); break;
    case 'buy': tone(523, t, 0.08, 'triangle', 0.2, sfxG); tone(784, t + 0.07, 0.14, 'triangle', 0.2, sfxG); break;
    case 'build': noise(t, 0.05, 0.3, sfxG, 1500); tone(180, t, 0.09, 'square', 0.1, sfxG, -80); noise(t + 0.18, 0.05, 0.3, sfxG, 1500); tone(200, t + 0.18, 0.09, 'square', 0.1, sfxG, -80); break;
    case 'done': [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.07, 0.18, 'triangle', 0.22, sfxG)); break;
    case 'star': [784, 988, 1175].forEach((f, i) => tone(f, t + i * 0.06, 0.2, 'triangle', 0.2, sfxG)); break;
    case 'error': tone(180, t, 0.18, 'sawtooth', 0.15, sfxG, -60); break;
    case 'win': [523, 659, 784, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.12, 0.3, 'triangle', 0.25, sfxG)); break;
    case 'lose': [392, 349, 311, 262].forEach((f, i) => tone(f, t + i * 0.2, 0.35, 'triangle', 0.22, sfxG)); break;
  }
}

// Melodía propia: progresión C – Am – F – G, bajo saltarín, arpegio de marimba y "martillazos".
const CH = [[48, 52, 55, 60], [45, 48, 52, 57], [41, 45, 48, 53], [43, 47, 50, 55]];
const MEL = [76, 0, 74, 72, 0, 67, 69, 0, 72, 0, 71, 69, 0, 64, 67, 0];
const BPM = 112, SP = 60 / BPM / 2; // corchea
function sched(horizon?: number) {
  if (!ac || !playing) return;
  const until = horizon ?? ac.currentTime + 0.4;
  while (nextT < until) {
    const bar = Math.floor(step / 16) % 4, s = step % 16, ch = CH[bar];
    if (s % 4 === 0) tone(mtof(ch[0] - 12), nextT, SP * 1.8, 'triangle', 0.5, musicG);
    if (s % 4 === 2) tone(mtof(ch[2] - 12), nextT, SP * 1.2, 'triangle', 0.35, musicG);
    tone(mtof(ch[(s >> 1) % 4] + 12), nextT, SP * 0.9, 'sine', 0.22, musicG);
    const m = MEL[(s + (bar % 2) * 4) % 16] ; if (m && (bar < 2 || s % 2 === 0)) tone(mtof(m + (bar === 2 ? -5 : bar === 3 ? -3 : 0)), nextT, SP * 1.4, 'square', 0.1, musicG);
    if (s % 8 === 4) { noise(nextT, 0.04, 0.35, musicG, 3500); tone(mtof(96), nextT, 0.1, 'triangle', 0.08, musicG); }
    if (s % 2 === 0) noise(nextT, 0.02, 0.1, musicG, 7000);
    nextT += SP; step++;
  }
}
export function startMusic() {
  if (!settings.music) return; const a = ensure(); if (!a || playing) return;
  playing = true; nextT = a.currentTime + 0.1; step = 0; timer = window.setInterval(sched, 120);
}
export function stopMusic() { playing = false; clearInterval(timer); }
export function setMusic(on: boolean) { settings.music = on; on ? startMusic() : stopMusic(); }

export function setVolume(v: number) { settings.vol = Math.max(0, Math.min(1, v)); if (master) master.gain.value = settings.vol; }

/** Renderiza música o un efecto sin altavoces y devuelve estadísticas (para pruebas automáticas). */
export async function analyze(what: 'music' | Sfx, seconds = 8) {
  const A = (window as any).OfflineAudioContext || (window as any).webkitOfflineAudioContext;
  const off: OfflineAudioContext = new A(1, 44100 * seconds, 44100);
  const saved = { ac, master, musicG, sfxG, playing, step, nextT, sfxOn: settings.sfx };
  ac = off as unknown as AudioContext; master = off.createGain(); master.gain.value = settings.vol; master.connect(off.destination);
  musicG = off.createGain(); musicG.gain.value = 0.5; musicG.connect(master); sfxG = off.createGain(); sfxG.gain.value = 0.9; sfxG.connect(master);
  if (what === 'music') { playing = true; step = 0; nextT = 0; sched(seconds); } else { settings.sfx = true; sfx(what); }
  const buf = await off.startRendering(); const d = buf.getChannelData(0);
  ac = saved.ac; master = saved.master; musicG = saved.musicG; sfxG = saved.sfxG; playing = saved.playing; step = saved.step; nextT = saved.nextT; settings.sfx = saved.sfxOn;
  let peak = 0, sum = 0, clips = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > peak) peak = v; sum += v * v; if (v >= 0.999) clips++; }
  const win = 2205; let silent = 0, n = 0; for (let i = 0; i + win < d.length; i += win) { let s = 0; for (let k = 0; k < win; k++) s += d[i + k] * d[i + k]; n++; if (Math.sqrt(s / win) < 1e-3) silent++; }
  return { peak: +peak.toFixed(3), rms: +Math.sqrt(sum / d.length).toFixed(4), clips, silentRatio: +(silent / n).toFixed(2) };
}
