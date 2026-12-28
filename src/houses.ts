// Renderizador de edificios (original). Vista 3/4: fachada frontal + lateral derecho, luz desde arriba-izquierda.
// Se hornea una vez en un lienzo (sprite) y las partes animadas (humo, banderas, sierra) se dibujan aparte.
import type { Kind, Theme } from './art';

type RC = CanvasRenderingContext2D;
type Tex = 'siding' | 'brick' | 'stucco' | 'stone' | 'wood' | 'metal' | 'log';
export interface Opt { theme: Theme; night: number; stars: number; v: number }

interface Spec {
  w: number; floors: number; fh: number; tex: Tex; roof: 'gable' | 'hip' | 'mansard' | 'flat'; rh: number; bays: number;
  door: number; // posición de la puerta como fracción del ancho (-0.5..0.5)
  pal: string[][]; // [pared, tejado, moldura, acento]
}
const CIVIC = new Set(['banco', 'biblioteca', 'museo', 'hospital', 'negocios']);
const NEWK = new Set(['policia', 'hospital', 'tienda', 'inmobiliaria', 'negocios', 'jardineria', 'reciclaje', 'fabrica', 'monumento', 'energia']);
export const SPECS: Record<string, Spec> = {
  correos: { w: 118, floors: 1, fh: 40, tex: 'brick', roof: 'hip', rh: 22, bays: 4, door: 0,
    pal: [['#a8483a', '#2f4f7a', '#f6efe0', '#2f5fa8'], ['#c9a478', '#6a3030', '#fff6e4', '#2f5a3f'], ['#8f5a4a', '#3a4a5a', '#f2e8d4', '#a82f2f'], ['#c8b8a0', '#4a3a5a', '#ffffff', '#2f5fa8']] },
  biblioteca: { w: 132, floors: 2, fh: 36, tex: 'stone', roof: 'flat', rh: 10, bays: 5, door: 0,
    pal: [['#cdbf9f', '#2f6a5a', '#f8f1dc', '#4a2f1a'], ['#bfc8d6', '#6a3030', '#ffffff', '#2a3a5a'], ['#d8c4b0', '#3a4a6a', '#fff6e8', '#5a2a2a'], ['#c8cdb8', '#7a4a2a', '#fffbe8', '#2a4a3a']] },
  museo: { w: 146, floors: 2, fh: 36, tex: 'stone', roof: 'flat', rh: 12, bays: 5, door: 0,
    pal: [['#e4dcc8', '#8a3b2a', '#ffffff', '#2a2a3a'], ['#d6d6dc', '#2f5fa8', '#ffffff', '#3a2a2a'], ['#e8d6b8', '#4a6a4a', '#fffaf0', '#2a2a2a'], ['#dcd0e0', '#5a3a7a', '#ffffff', '#2a2a3a']] },
  surf: { w: 104, floors: 1, fh: 38, tex: 'wood', roof: 'gable', rh: 22, bays: 3, door: 0.12,
    pal: [['#58c4c8', '#e8745a', '#fff6dc', '#2a5a7a'], ['#f2c85a', '#3a8aa8', '#fff6dc', '#c0392b'], ['#e8745a', '#2f6a7a', '#fff6dc', '#f2c230'], ['#8ad0a8', '#7a4a8a', '#fff6dc', '#2a5a7a']] },
  costmart: { w: 168, floors: 1, fh: 46, tex: 'metal', roof: 'flat', rh: 6, bays: 6, door: 0,
    pal: [['#e6e2d6', '#c0392b', '#ffffff', '#2f5fa8'], ['#dfe6ea', '#2f6fb5', '#ffffff', '#c0392b'], ['#efe6c8', '#3a7a3f', '#ffffff', '#7a2f2f'], ['#e2d8e8', '#7a4a8a', '#ffffff', '#f2c230']] },
  policia: { w: 124, floors: 1, fh: 42, tex: 'brick', roof: 'hip', rh: 20, bays: 4, door: 0,
    pal: [['#6f86a8', '#2a3550', '#f2efe6', '#2f5fa8'], ['#7a8aa0', '#33384a', '#ffffff', '#c8302a'], ['#8a96b0', '#2a3a5a', '#f6f2e6', '#2f5fa8'], ['#6a7a98', '#3a3a50', '#ffffff', '#3a6ac8']] },
  hospital: { w: 146, floors: 2, fh: 36, tex: 'stucco', roof: 'flat', rh: 10, bays: 6, door: 0,
    pal: [['#f2f4f6', '#8fa4b8', '#ffffff', '#c8302a'], ['#eef2f0', '#7a9a8a', '#ffffff', '#2f7a5a'], ['#f4f0ec', '#9a8a8a', '#ffffff', '#c8302a'], ['#eaf0f6', '#6a86a8', '#ffffff', '#2f5fa8']] },
  tienda: { w: 112, floors: 1, fh: 38, tex: 'siding', roof: 'gable', rh: 18, bays: 3, door: 0.1,
    pal: [['#f0e2b0', '#b8452e', '#ffffff', '#3a7a3f'], ['#e8d0d8', '#3a6a8a', '#ffffff', '#c8302a'], ['#d8e8d0', '#8a5a2a', '#ffffff', '#2f5fa8'], ['#f4e8c8', '#6a3a7a', '#ffffff', '#e8a313']] },
  inmobiliaria: { w: 110, floors: 1, fh: 40, tex: 'stucco', roof: 'hip', rh: 18, bays: 3, door: 0,
    pal: [['#e8dcc0', '#2f6a5a', '#ffffff', '#2f6a5a'], ['#dcd4e8', '#4a3a6a', '#ffffff', '#c8a02a'], ['#e0e8dc', '#3a5a3a', '#ffffff', '#2f5fa8'], ['#f0dcd0', '#7a3a2a', '#ffffff', '#2f6a5a']] },
  negocios: { w: 128, floors: 2, fh: 36, tex: 'metal', roof: 'flat', rh: 8, bays: 5, door: 0,
    pal: [['#cfd8e0', '#4a5a6a', '#ffffff', '#2f5fa8'], ['#d6d2c6', '#5a5a5a', '#ffffff', '#2f7a5a'], ['#c8d4de', '#3a4a5a', '#ffffff', '#c8a02a'], ['#d8d0e0', '#5a4a6a', '#ffffff', '#2f5fa8']] },
  jardineria: { w: 118, floors: 1, fh: 36, tex: 'wood', roof: 'gable', rh: 20, bays: 3, door: 0.1,
    pal: [['#cfe3b8', '#3a7a3f', '#ffffff', '#2f7a3f'], ['#e4e8c0', '#5a7a3a', '#ffffff', '#3a6a3f'], ['#d8e8d0', '#2f6a5a', '#ffffff', '#2f7a5a'], ['#eadfb8', '#6a7a3a', '#ffffff', '#3a7a3f']] },
  reciclaje: { w: 128, floors: 1, fh: 40, tex: 'metal', roof: 'flat', rh: 8, bays: 4, door: 0.2,
    pal: [['#b8d4c0', '#3a6a4a', '#ffffff', '#2f7a3f'], ['#c0d8d8', '#3a5a6a', '#ffffff', '#2f7a5a'], ['#c8d8b8', '#4a6a3a', '#ffffff', '#3a7a3f'], ['#b8ccd8', '#3a4a6a', '#ffffff', '#2f7a3f']] },
  fabrica: { w: 150, floors: 1, fh: 46, tex: 'brick', roof: 'flat', rh: 8, bays: 6, door: 0.3,
    pal: [['#9a6a54', '#4a4a52', '#e8e0d0', '#3a3a42'], ['#8a7a6a', '#3a3a42', '#e8e0d0', '#5a4a3a'], ['#a07a5a', '#4a4440', '#e8e0d0', '#3a3a42'], ['#8a8a92', '#3a3a42', '#e8e0d0', '#4a4a52']] },
  monumento: { w: 120, floors: 2, fh: 40, tex: 'stone', roof: 'flat', rh: 12, bays: 3, door: 0,
    pal: [['#e8e4d8', '#8a7a5a', '#ffffff', '#c8a02a'], ['#dcd8e0', '#5a5a7a', '#ffffff', '#c8a02a'], ['#e4dcc8', '#7a5a3a', '#ffffff', '#b8862a'], ['#d8e0e0', '#4a6a7a', '#ffffff', '#c8a02a']] },
  energia: { w: 124, floors: 1, fh: 40, tex: 'metal', roof: 'flat', rh: 8, bays: 4, door: 0.2,
    pal: [['#d8dce0', '#2f5fa8', '#ffffff', '#e8c04a'], ['#d0d8d0', '#2f7a5a', '#ffffff', '#e8c04a'], ['#dcd8d0', '#3a4a6a', '#ffffff', '#e8a313'], ['#d0dce4', '#2a5a8a', '#ffffff', '#e8c04a']] },
  cine: { w: 128, floors: 2, fh: 36, tex: 'stucco', roof: 'flat', rh: 8, bays: 3, door: 0,
    pal: [['#c8423a', '#2a2a36', '#f6e8c8', '#2a2a36'], ['#3a5a9a', '#2a2a36', '#f6e8c8', '#e8c04a'], ['#7a3a8a', '#2a2a36', '#f6e8c8', '#e8c04a'], ['#2f7a6a', '#2a2a36', '#f6e8c8', '#e8c04a']] },
  finca: { w: 152, floors: 2, fh: 40, tex: 'siding', roof: 'hip', rh: 22, bays: 7, door: 0,
    pal: [['#f4f1e8', '#6c7078', '#ffffff', '#2f4f7a'], ['#efe6cc', '#5a5f68', '#fffdf4', '#3f2f2a'], ['#e4ecf2', '#6a6f78', '#ffffff', '#2f5a45'], ['#f0e2e0', '#74707a', '#fff9f6', '#5a2f3a']] },
  bomberos: { w: 148, floors: 1, fh: 46, tex: 'brick', roof: 'gable', rh: 14, bays: 4, door: 0.36,
    pal: [['#b8452e', '#4a4a52', '#f4efe2', '#d8382a'], ['#a8503a', '#3b4a5a', '#f2ecdc', '#c8302a'], ['#c0553c', '#4a3b3b', '#f6efe0', '#d8402e'], ['#a84a3a', '#3b3b4a', '#f0e8d6', '#c8382e']] },
  rancho: { w: 132, floors: 1, fh: 40, tex: 'brick', roof: 'hip', rh: 24, bays: 5, door: 0.2,
    pal: [['#b3533c', '#3b3b44', '#f2e8d0', '#3a4f6a'], ['#c8aa84', '#7a3b2a', '#fff2d8', '#2f5a3f'], ['#8a6554', '#2f4f6a', '#efe0c8', '#7a2f2f'], ['#cfc3a8', '#4a5a3a', '#ffffff', '#4a3a5a']] },
  colonial: { w: 114, floors: 2, fh: 38, tex: 'siding', roof: 'hip', rh: 32, bays: 5, door: 0,
    pal: [['#f2efe2', '#2d2f36', '#ffffff', '#26407a'], ['#f0dd9c', '#6a3030', '#ffffff', '#2f5a3f'], ['#aecbe4', '#33415c', '#ffffff', '#7a2f3a'], ['#dcc4d6', '#4a3a4f', '#fffaf5', '#3a4a6a']] },
  tudor: { w: 122, floors: 2, fh: 38, tex: 'stucco', roof: 'gable', rh: 40, bays: 4, door: -0.14,
    pal: [['#eadfc2', '#4a3a33', '#5a3a24', '#3a2414'], ['#e8d0d0', '#3b4a5a', '#4a2a2a', '#2f3a24'], ['#d8e2c4', '#5a3a2a', '#3a4a24', '#4a2a1a'], ['#e2e2ea', '#6a2f2f', '#2a2a3a', '#2a2a3a']] },
  mansion: { w: 136, floors: 3, fh: 34, tex: 'stone', roof: 'mansard', rh: 38, bays: 5, door: 0,
    pal: [['#d9c58f', '#2f5fa8', '#fff6dc', '#5a1e2a'], ['#c9a89a', '#4a2f4f', '#fff0e6', '#2a3a5a'], ['#b9c8d8', '#6a2f2f', '#ffffff', '#2f4a3a'], ['#d8d2c4', '#2f6a4f', '#fffbe8', '#4a2a2a']] },
  castillo: { w: 142, floors: 2, fh: 38, tex: 'stone', roof: 'flat', rh: 0, bays: 4, door: 0,
    pal: [['#b7bac4', '#2f5fa8', '#e6e8ee', '#4a3320'], ['#c8b79a', '#8a2f3a', '#f2e8d4', '#3a2a1a'], ['#a8b4c4', '#2f6a5a', '#e8eef4', '#3a3a2a'], ['#c4c0cc', '#6a3f8a', '#eeeaf4', '#2a2a3a']] },
  taller: { w: 152, floors: 1, fh: 44, tex: 'metal', roof: 'gable', rh: 12, bays: 4, door: 0.36,
    pal: [['#b9bec6', '#2f6fb5', '#e9edf2', '#555a62'], ['#c9b98a', '#8a3b2a', '#f4eed8', '#3a4a5a'], ['#a8b8a8', '#4a5a6a', '#eef4ee', '#5a3a2a'], ['#bcb0c8', '#3a3a4a', '#f0ecf4', '#2a4a5a']] },
  aserradero: { w: 126, floors: 1, fh: 46, tex: 'wood', roof: 'gable', rh: 32, bays: 3, door: 0,
    pal: [['#a8362c', '#6b5a4a', '#f2e8d8', '#e8dcc4'], ['#6a8a4a', '#4a3a2a', '#f2ecd8', '#d8c8a8'], ['#4a6a8a', '#5a5a5a', '#eef0f4', '#c8d0d8'], ['#9a6a3a', '#3a3a3a', '#f4ead4', '#e0d0b0']] },
  banco: { w: 138, floors: 2, fh: 38, tex: 'stone', roof: 'flat', rh: 14, bays: 5, door: 0,
    pal: [['#efe2b4', '#2f6fb5', '#fff8e0', '#3a2a14'], ['#e0d6c0', '#2f5a3f', '#fffaf0', '#2a1a14'], ['#d8d8d8', '#7a2f2f', '#ffffff', '#2a2a2a'], ['#e8d8c0', '#3a3a6a', '#fff6e0', '#3a2a1a']] },
};

// ---------- utilidades ----------
const c8 = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
export function adj(hex: string, a: number): string { const n = parseInt(hex.slice(1), 16); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => c8(v + a).toString(16).padStart(2, '0')).join(''); }
function mixc(a: string, b: string, t: number): string { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16); const f = (s: number) => c8(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t); return '#' + [16, 8, 0].map(s => f(s).toString(16).padStart(2, '0')).join(''); }
function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function lgV(c: RC, y0: number, y1: number, stops: [number, string][]) { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; }
function lgH(c: RC, x0: number, x1: number, stops: [number, string][]) { const g = c.createLinearGradient(x0, 0, x1, 0); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; }
function poly(c: RC, pts: number[][], fill: string | CanvasGradient, stroke = 'rgba(0,0,0,.5)', lw = 1.1) {
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
}
const lit = (o: Opt, x: number, y: number) => o.night > 0.45 && (Math.abs(Math.floor(x * 7 + y * 3 + o.v * 11)) % 5) < 3;

// ---------- texturas de pared ----------
function wallTex(c: RC, tex: Tex, x: number, y: number, w: number, h: number, base: string, seed: number) {
  const R = rng(seed + 17);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = base; c.fillRect(x, y, w, h);
  if (tex === 'siding') {
    for (let yy = y; yy < y + h; yy += 5.5) { c.fillStyle = adj(base, (R() - 0.5) * 8); c.fillRect(x, yy, w, 5.5); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(x, yy, w, 0.9); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x, yy + 4.6, w, 0.9); }
  } else if (tex === 'brick') {
    c.fillStyle = 'rgba(235,225,210,.45)'; c.fillRect(x, y, w, h);
    for (let yy = y, r = 0; yy < y + h; yy += 5.2, r++) for (let xx = x - (r % 2) * 6; xx < x + w; xx += 12.4) { c.fillStyle = adj(base, (R() - 0.5) * 26); c.fillRect(xx + 0.5, yy + 0.5, 11.4, 4.2); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(xx + 0.5, yy + 0.5, 11.4, 0.8); }
  } else if (tex === 'stone') {
    c.fillStyle = 'rgba(40,35,30,.35)'; c.fillRect(x, y, w, h);
    for (let yy = y; yy < y + h; ) { const bh = 8 + R() * 4; for (let xx = x - R() * 14; xx < x + w; ) { const bw = 15 + R() * 15; c.fillStyle = adj(base, (R() - 0.5) * 24); c.fillRect(xx + 0.7, yy + 0.7, bw - 1.4, bh - 1.4); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(xx + 0.7, yy + 0.7, bw - 1.4, 1); c.fillRect(xx + 0.7, yy + 0.7, 1, bh - 1.4); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(xx + 0.7, yy + bh - 1.4, bw - 1.4, 0.8); xx += bw; } yy += bh; }
  } else if (tex === 'wood') {
    for (let xx = x; xx < x + w; xx += 6.2) { c.fillStyle = adj(base, (R() - 0.5) * 14); c.fillRect(xx, y, 6.2, h); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(xx + 5.2, y, 1, h); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(xx, y, 0.8, h); if (R() < 0.12) { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(xx + 3, y + R() * h, 1.4, 2.4, 0, 0, 7); c.fill(); } }
  } else if (tex === 'metal') {
    for (let xx = x; xx < x + w; xx += 7) { c.fillStyle = lgH(c, xx, xx + 7, [[0, adj(base, 26)], [0.5, adj(base, 6)], [1, adj(base, -26)]]); c.fillRect(xx, y, 7, h); }
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x, y + h * 0.5, w, 1);
  } else if (tex === 'log') {
    for (let yy = y; yy < y + h; yy += 7.4) { c.fillStyle = lgV(c, yy, yy + 7.4, [[0, adj(base, 30)], [0.5, base], [1, adj(base, -38)]]); c.fillRect(x, yy, w, 7.4); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x, yy + 7, w, 0.8); }
  } else { // estuco
    c.fillStyle = lgH(c, x, x + w, [[0, adj(base, 8)], [1, adj(base, -6)]]); c.fillRect(x, y, w, h);
    for (let i = 0; i < w * h / 10; i++) { c.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.16)'; c.fillRect(x + R() * w, y + R() * h, 1.5, 1.5); }
  }
  c.restore();
}

// ---------- elementos ----------
function windowD(c: RC, x: number, y: number, w: number, h: number, trim: string, accent: string, o: Opt, opts: { shutters?: boolean; box?: boolean; arch?: boolean; diamond?: boolean }) {
  const on = lit(o, x, y);
  if (opts.shutters) for (const s of [-1, 1]) {
    const sx = s < 0 ? x - w * 0.46 - 1 : x + w + 1; c.fillStyle = accent; c.fillRect(sx, y - 1, w * 0.46, h + 2);
    c.fillStyle = 'rgba(0,0,0,.28)'; for (let k = 2; k < h; k += 3) c.fillRect(sx, y + k, w * 0.46, 0.8);
    c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 0.8; c.strokeRect(sx, y - 1, w * 0.46, h + 2);
  }
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 2, y - 2, w + 5, h + 5);
  c.fillStyle = trim; c.fillRect(x - 2, y - 2, w + 4, h + 4);
  const glass = on ? lgV(c, y, y + h, [[0, '#fff3c0'], [1, '#f0b24a']]) : o.night > 0.45 ? lgV(c, y, y + h, [[0, '#2f4268'], [1, '#161f38']]) : lgV(c, y, y + h, [[0, '#cdeefd'], [0.55, '#7fb0d0'], [1, '#4a7a9a']]);
  c.fillStyle = glass; if (opts.arch) { c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); c.fill(); } else c.fillRect(x, y, w, h);
  if (!on && o.night <= 0.45) { c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.moveTo(x + 1, y + h * 0.7); c.lineTo(x + 1, y + 1); c.lineTo(x + w * 0.72, y + 1); c.closePath(); c.fill(); }
  c.fillStyle = trim;
  if (opts.diamond) { c.strokeStyle = trim; c.lineWidth = 0.9; for (let i = -h; i < w + h; i += 4) { c.beginPath(); c.moveTo(x + i, y); c.lineTo(x + i + h, y + h); c.moveTo(x + i + h, y); c.lineTo(x + i, y + h); c.stroke(); } }
  else { c.fillRect(x + w / 2 - 0.6, y, 1.2, h); c.fillRect(x, y + h * 0.5 - 0.6, w, 1.2); if (h > 18) c.fillRect(x, y + h * 0.25 - 0.5, w, 1); }
  c.fillStyle = adj(trim, -34); c.fillRect(x - 3.5, y - 4, w + 7, 2.6);                  // dintel
  c.fillStyle = adj(trim, -10); c.fillRect(x - 3.5, y + h + 1.6, w + 7, 2.6); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 3, y + h + 4.2, w + 6, 1.2); // alféizar
  if (opts.box) { c.fillStyle = '#6a4a2a'; c.fillRect(x - 2, y + h + 4, w + 4, 4.5); const R = rng(Math.floor(x * 3 + y)); for (let i = 0; i < w + 2; i += 3) { c.fillStyle = ['#e4452f', '#f7c928', '#f08ab0', '#3f8a34'][Math.floor(R() * 4)]; c.beginPath(); c.arc(x - 1 + i, y + h + 3.4, 2, 0, 7); c.fill(); } }
  if (on) { c.fillStyle = 'rgba(255,225,150,.2)'; c.beginPath(); c.arc(x + w / 2, y + h / 2, w * 1.1, 0, 7); c.fill(); }
}
function doorD(c: RC, x: number, y: number, w: number, h: number, trim: string, accent: string, o: Opt, fancy: boolean) {
  c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x - w / 2 - 3, y - h - 3, w + 6, h + 3);
  c.fillStyle = trim; c.fillRect(x - w / 2 - 3, y - h - 3, w + 6, h + 3);
  c.fillStyle = lgV(c, y - h, y, [[0, adj(accent, 22)], [1, adj(accent, -18)]]); c.fillRect(x - w / 2, y - h, w, h);
  c.strokeStyle = adj(accent, -45); c.lineWidth = 1;
  for (const [px, py, pw, ph] of [[-w / 2 + 2.5, -h + 3, w / 2 - 3.5, h * 0.4], [1, -h + 3, w / 2 - 3.5, h * 0.4], [-w / 2 + 2.5, -h * 0.5, w / 2 - 3.5, h * 0.42], [1, -h * 0.5, w / 2 - 3.5, h * 0.42]]) { c.strokeRect(x + px, y + py, pw, ph); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(x + px, y + py, pw, 1); }
  if (fancy) { c.fillStyle = o.night > 0.45 ? '#ffe9a8' : '#bfe6f7'; c.beginPath(); c.arc(x, y - h + 6, w / 2 - 2, Math.PI, 0); c.fill(); c.strokeStyle = trim; c.stroke(); }
  c.fillStyle = '#e8c04a'; c.beginPath(); c.arc(x + w / 2 - 3, y - h * 0.46, 1.6, 0, 7); c.fill();
  c.fillStyle = '#b8b8bc'; c.fillRect(x - w / 2 - 6, y, w + 12, 3); c.fillStyle = '#9a9aa0'; c.fillRect(x - w / 2 - 9, y + 3, w + 18, 2.4); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - w / 2 - 9, y + 5.4, w + 18, 1.4);
  // farol de entrada
  c.fillStyle = o.night > 0.45 ? '#ffe9a8' : '#5a5a5a'; c.fillRect(x + w / 2 + 6, y - h * 0.75, 3.4, 6);
}
function columns(c: RC, x0: number, x1: number, yTop: number, yBot: number, n: number, trim: string) {
  for (let i = 0; i < n; i++) {
    const x = x0 + (x1 - x0) * (n === 1 ? 0.5 : i / (n - 1)), cw = 5.2;
    c.fillStyle = lgH(c, x - cw, x + cw, [[0, adj(trim, 14)], [0.55, trim], [1, adj(trim, -46)]]); c.fillRect(x - cw / 2, yTop, cw, yBot - yTop);
    c.fillStyle = 'rgba(0,0,0,.18)'; for (let k = -1; k <= 1; k += 1) c.fillRect(x + k * 1.4, yTop, 0.6, yBot - yTop);
    c.fillStyle = adj(trim, -8); c.fillRect(x - cw * 0.8, yTop - 2, cw * 1.6, 3); c.fillRect(x - cw * 0.8, yBot - 3, cw * 1.6, 3);
    c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 0.8; c.strokeRect(x - cw / 2, yTop, cw, yBot - yTop);
  }
}
function shingles(c: RC, x0: number, eY: number, L: number, rX: number, rY: number, base: string, seed: number, glossy = true) {
  const R = rng(seed + 91), N = Math.max(5, Math.round(Math.abs(rY) / 4.6));
  c.save(); c.transform(1, 0, rX, rY, x0, eY);
  c.fillStyle = lgV(c, 0, 1, [[0, adj(base, 22)], [1, adj(base, -26)]]); c.fillRect(0, 0, L, 1);
  for (let k = 0; k < N; k++) {
    const y0 = k / N, hh = 1 / N, sw = 7;
    for (let X = -(k % 2) * sw / 2; X < L; X += sw) {
      c.fillStyle = adj(base, (R() - 0.5) * 24 + (0.5 - y0) * 20); c.fillRect(Math.max(0, X) + 0.2, y0 + hh * 0.05, Math.min(sw - 0.5, L - Math.max(0, X)), hh * 0.95);
      c.fillStyle = 'rgba(0,0,0,.26)'; c.fillRect(Math.max(0, X), y0 + hh * 0.84, Math.min(sw, L - Math.max(0, X)), hh * 0.18);
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(Math.max(0, X) + sw - 0.55, y0, 0.55, hh);
    }
  }
  if (glossy) { c.fillStyle = lgH(c, 0, L, [[0, 'rgba(255,255,255,.2)'], [0.4, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.18)']]); c.fillRect(0, 0, L, 1); }
  c.restore();
}
function chimneyAt(c: RC, x: number, yBase: number, top: number, stone: boolean, w = 14) {
  const base = stone ? '#8a8a90' : '#9a4a3a';
  c.fillStyle = lgH(c, x - w / 2, x + w / 2, [[0, adj(base, 20)], [1, adj(base, -34)]]); c.fillRect(x - w / 2, top, w, yBase - top);
  wallTex(c, stone ? 'stone' : 'brick', x - w / 2, top, w, yBase - top, base, Math.floor(x));
  c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x + w / 4, top, w / 4, yBase - top);
  c.fillStyle = '#4a4a50'; c.fillRect(x - w / 2 - 2, top - 3.5, w + 4, 4); c.fillStyle = '#222'; c.fillRect(x - w / 2 + 2, top - 5, w - 4, 2);
  c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 0.9; c.strokeRect(x - w / 2, top, w, yBase - top);
}
function dormer(c: RC, x: number, y: number, w: number, o: Opt, S: Spec, pal: string[]) {
  const h = w * 0.78;
  c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x - w / 2 + 2, y - h + 2, w, h);
  wallTex(c, S.tex === 'brick' || S.tex === 'stone' || S.tex === 'log' ? 'siding' : S.tex, x - w / 2, y - h, w, h, pal[0], Math.floor(x));
  c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1; c.strokeRect(x - w / 2, y - h, w, h);
  windowD(c, x - w * 0.2, y - h + 4, w * 0.4, h - 9, pal[2], pal[3], o, {});
  poly(c, [[x - w / 2 - 3, y - h], [x + w / 2 + 3, y - h], [x, y - h - w * 0.55]], adj(pal[1], 6));
  poly(c, [[x + w / 2 + 3, y - h], [x + w / 2 + 9, y - h - 3], [x + 4, y - h - w * 0.58], [x, y - h - w * 0.55]], adj(pal[1], -34), 'rgba(0,0,0,.4)');
}
function tower(c: RC, x: number, th: number, S: Spec, pal: string[], gold: boolean, seed: number, o: Opt) {
  const r = 16;
  wallTex(c, S.tex === 'siding' || S.tex === 'log' ? 'stucco' : S.tex, x - r, -th, r * 2, th, pal[0], seed);
  c.fillStyle = lgH(c, x - r, x + r, [[0, 'rgba(255,255,255,.25)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.5)']]); c.fillRect(x - r, -th, r * 2, th);
  c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1.2; c.strokeRect(x - r, -th, r * 2, th);
  windowD(c, x - 4, -th + 16, 8, 15, pal[2], pal[3], o, { arch: true }); windowD(c, x - 4, -th * 0.5, 8, 15, pal[2], pal[3], o, { arch: true });
  const col = gold ? '#d9a62a' : pal[1];
  c.fillStyle = adj(pal[0], -25); c.fillRect(x - r - 3, -th - 3, r * 2 + 6, 5);
  poly(c, [[x - r - 5, -th], [x, -th], [x, -th - 42]], adj(col, 24)); poly(c, [[x, -th], [x + r + 5, -th], [x, -th - 42]], adj(col, -34));
  for (let k = 1; k < 5; k++) { c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 0.8; const yy = -th - k * 8; c.beginPath(); c.moveTo(x - (r + 5) * (1 - k / 5.2), yy); c.lineTo(x + (r + 5) * (1 - k / 5.2), yy); c.stroke(); }
  c.fillStyle = '#e8c04a'; c.beginPath(); c.arc(x, -th - 43, 2.6, 0, 7); c.fill();
}

// posiciones compartidas con la capa animada
export function dims(kind: string, stars: number) {
  const S = SPECS[kind], sc = 1 + stars * 0.045, w = S.w * sc, fh = S.fh * sc, H = S.floors * fh;
  return { S, sc, w, fh, H, dx: w * 0.34, dy: -w * 0.14, yT: -H, rh: S.rh * sc };
}
export function chimneyPositions(kind: string, stars: number): { x: number; top: number }[] {
  const { S, w, yT, rh } = dims(kind, stars); const out: { x: number; top: number }[] = [];
  if (kind === 'castillo' || CIVIC.has(kind) || kind === 'cine' || kind === 'taller' || kind === 'bomberos') return out;
  if (kind === 'finca') return [{ x: -w * 0.36, top: yT - rh * 0.55 - 14 }, { x: w * 0.36, top: yT - rh * 0.55 - 14 }];
  const hasC = kind === 'rancho' || kind === 'colonial' || kind === 'tudor' || kind === 'aserradero' || stars >= 3;
  if (hasC) out.push({ x: w * (S.roof === 'hip' ? 0.2 : 0.3), top: yT - rh * 0.55 - 14 });
  if (kind === 'colonial') out.push({ x: -w * 0.3, top: yT - rh * 0.5 - 12 });
  return out;
}

export function renderBuilding(c: RC, kind: Kind, o: Opt) {
  const { S, w, fh, H, dx, dy, yT, rh } = dims(kind, o.stars);
  const stars = o.stars, pal = S.pal[o.v % 4], [wall, roofC, trim, accent] = pal, house = kind !== 'taller' && kind !== 'bomberos' && kind !== 'aserradero' && !CIVIC.has(kind) && kind !== 'cine' && kind !== 'correos' && kind !== 'surf' && kind !== 'costmart';
  const seed = o.v * 977 + kind.length * 131 + stars;
  const doorX = S.door * w;
  c.save();
  // sombra proyectada suave
  c.save(); c.translate(dx * 0.5 + H * 0.22, dy * 0.25 + 4); c.scale(1, 0.2);
  const rg = c.createRadialGradient(0, 0, 4, 0, 0, w * 0.9 + H * 0.4); rg.addColorStop(0, 'rgba(0,0,0,.5)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = rg; c.beginPath(); c.arc(0, 0, w * 0.9 + H * 0.4, 0, 7); c.fill(); c.restore();
  if (kind === 'castillo') { castle(c, o, S, pal, w, H, fh, dx, dy, seed); c.restore(); return; }
  // cimientos
  wallTex(c, 'stone', -w / 2 - 2, -7, w + 4, 8, '#8d8d92', seed);
  c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-w / 2 - 2, -1, w + 4, 2);
  poly(c, [[w / 2 + 2, -7], [w / 2 + dx + 2, dy - 7], [w / 2 + dx + 2, dy + 1], [w / 2 + 2, 1]], '#6a6a70', '');
  // torre / ala
  if (kind === 'mansion' || (stars >= 4 && house)) tower(c, -w / 2 - 4, H + 26, S, pal, stars >= 4, seed, o);
  // pared lateral
  c.save(); c.transform(1, dy / dx, 0, 1, w / 2, 0);
  wallTex(c, S.tex, 0, -H, dx, H, wall, seed + 5);
  c.fillStyle = lgV(c, -H, 0, [[0, 'rgba(0,0,0,.22)'], [1, 'rgba(0,0,0,.36)']]); c.fillRect(0, -H, dx, H);
  c.fillStyle = lgH(c, 0, dx, [[0, 'rgba(0,0,0,.14)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, -H, dx, H);
  c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1.2; c.strokeRect(0, -H, dx, H);
  if (kind !== 'taller') for (let f = 0; f < S.floors; f++) for (let i = 0; i < Math.max(1, Math.round(dx / 36)); i++) windowD(c, 10 + i * 32, -H + f * fh + fh * 0.2, 13, fh * 0.5, adj(trim, -50), adj(accent, -30), o, {});
  c.restore();
  // pared frontal
  wallTex(c, S.tex, -w / 2, -H, w, H, wall, seed);
  c.fillStyle = lgH(c, -w / 2, w / 2, [[0, 'rgba(255,255,255,.18)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.2)']]); c.fillRect(-w / 2, -H, w, H);
  c.fillStyle = lgV(c, -H, -H + 12, [[0, 'rgba(0,0,0,.28)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(-w / 2, -H, w, 12);   // sombra del alero
  c.fillStyle = lgV(c, -14, 0, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.3)']]); c.fillRect(-w / 2, -14, w, 14);       // oclusión en la base
  c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1.4; c.strokeRect(-w / 2, -H, w, H);
  // esquineros / sillares
  if (S.tex === 'stone' || kind === 'colonial' || kind === 'finca' || kind === 'rancho') for (const sx of [-w / 2, w / 2 - 6]) { c.fillStyle = adj(trim, -8); c.fillRect(sx, -H, 6, H); c.fillStyle = 'rgba(0,0,0,.18)'; for (let yy = -H; yy < 0; yy += 12) c.fillRect(sx, yy, 6, 1); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.8; c.strokeRect(sx, -H, 6, H); }
  c.fillStyle = adj(trim, -6); c.fillRect(-w / 2 - 1.5, -H - 1, w + 3, 4); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-w / 2 - 1.5, -H + 3, w + 3, 1.2); // cornisa
  if (kind === 'colonial' || kind === 'finca' || kind === 'mansion' || CIVIC.has(kind)) { c.fillStyle = adj(trim, -20); for (let x = -w / 2 + 2; x < w / 2 - 2; x += 5) c.fillRect(x, -H + 4.2, 2.6, 2.6); } // dentículos
  if (S.floors > 1) { c.fillStyle = adj(trim, -14); c.fillRect(-w / 2, -H + fh - 1.4, w, 3); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-w / 2, -H + fh + 1.6, w, 1.2); }
  if (kind === 'tudor') { // entramado
    c.strokeStyle = trim; c.lineWidth = 3.2; c.lineCap = 'butt';
    for (let f = 0; f < S.floors; f++) { const y = -H + f * fh; c.beginPath(); c.moveTo(-w / 2, y); c.lineTo(w / 2, y); c.stroke(); }
    for (let x = -w / 2; x <= w / 2 + 0.1; x += w / 6) { c.beginPath(); c.moveTo(x, -H); c.lineTo(x, 0); c.stroke(); }
    c.lineWidth = 2.4; for (let x = -w / 2; x < w / 2 - 1; x += w / 3) { c.beginPath(); c.moveTo(x, -H + fh); c.lineTo(x + w / 6, -H + 2); c.moveTo(x + w / 6, -H + fh); c.lineTo(x + w / 3, -H + 2); c.stroke(); }
  }
  // puertas y ventanas por tipo
  if (kind === 'taller' || kind === 'bomberos') {
    for (let i = 0; i < 2; i++) { const x = -w / 2 + 10 + i * 56, dw = 48, dh = fh * 0.84; c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x - 2, -dh - 2, dw + 4, dh + 2); c.fillStyle = lgV(c, -dh, 0, [[0, kind === 'bomberos' ? '#e8584a' : '#f0f2f5'], [1, kind === 'bomberos' ? '#a8281e' : '#c6cbd2']]); c.fillRect(x, -dh, dw, dh); c.fillStyle = 'rgba(0,0,0,.22)'; for (let y = -dh + 5; y < 0; y += 5.2) c.fillRect(x, y, dw, 1); c.fillStyle = 'rgba(255,255,255,.3)'; for (let y = -dh + 6; y < 0; y += 5.2) c.fillRect(x, y, dw, 0.8); c.strokeStyle = adj(trim, -50); c.lineWidth = 1.4; c.strokeRect(x, -dh, dw, dh); for (let k = 0; k < 4; k++) { c.fillStyle = '#fff'; c.fillRect(x + 6 + k * 10, -dh + 7, 6, 4); c.strokeRect(x + 6 + k * 10, -dh + 7, 6, 4); } }
    c.fillStyle = '#f2c230'; for (let x = -w / 2 + 2; x < w / 2 - 6; x += 12) { c.beginPath(); c.moveTo(x, -3); c.lineTo(x + 6, -3); c.lineTo(x + 10, 0); c.lineTo(x + 4, 0); c.fill(); }
    doorD(c, doorX, 0, 16, fh * 0.75, trim, accent, o, false); windowD(c, doorX - 38, -fh * 0.7, 14, 13, trim, accent, o, {});
  } else if (kind === 'aserradero') {
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-30, -fh * 0.88, 60, fh * 0.88); c.fillStyle = adj(accent, 0); c.fillRect(-28, -fh * 0.86, 56, fh * 0.86);
    wallTex(c, 'wood', -28, -fh * 0.86, 56, fh * 0.86, adj(accent, -8), seed); c.strokeStyle = trim; c.lineWidth = 2.4; c.strokeRect(-28, -fh * 0.86, 56, fh * 0.86); c.beginPath(); c.moveTo(-28, -fh * 0.86); c.lineTo(28, 0); c.moveTo(28, -fh * 0.86); c.lineTo(-28, 0); c.moveTo(0, -fh * 0.86); c.lineTo(0, 0); c.stroke();
    c.fillStyle = adj(accent, -40); c.fillRect(-12, yT + 7, 24, 14); c.strokeStyle = trim; c.lineWidth = 1.6; c.strokeRect(-12, yT + 7, 24, 14); c.beginPath(); c.moveTo(0, yT + 7); c.lineTo(0, yT + 21); c.stroke(); // portón del henil
    windowD(c, -w / 2 + 12, -fh * 0.72, 13, 14, trim, '#444', o, {}); windowD(c, w / 2 - 26, -fh * 0.72, 13, 14, trim, '#444', o, {});
  } else if (CIVIC.has(kind)) {
    const n = 5, cw = w * 0.56;
    // pórtico con frontón
    c.fillStyle = adj(wall, -22); c.fillRect(-cw / 2 - 4, -H + 8, cw + 8, H - 8); wallTex(c, 'stone', -cw / 2 - 4, -H + 8, cw + 8, H - 8, adj(wall, -14), seed + 2);
    c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-cw / 2 - 4, -H + 8, cw + 8, 8);
    doorD(c, 0, 0, 24, fh * 0.86, trim, accent, o, true);
    columns(c, -cw / 2, cw / 2, -H + 14, -3, n, trim);
    poly(c, [[-cw / 2 - 10, -H + 6], [cw / 2 + 10, -H + 6], [0, -H - 20]], adj(trim, -4)); poly(c, [[-cw / 2 - 2, -H + 4], [cw / 2 + 2, -H + 4], [0, -H - 13]], adj(wall, -6), 'rgba(0,0,0,.3)');
    for (const side of [-1, 1]) for (let f = 0; f < 2; f++) for (let i = 0; i < 2; i++) { const x = side * (cw / 2 + 14 + i * 14) - 5; if (Math.abs(x) < w / 2 - 6) windowD(c, x, -H + f * fh + fh * 0.2, 10, fh * 0.52, trim, accent, o, { arch: f === 0 }); }
    for (let k = 0; k < 4; k++) { c.fillStyle = adj('#c9c9ce', -k * 6); c.fillRect(-cw / 2 - 8 - k * 4, -k * 3 - 3, cw + 16 + k * 8, 3.4); }
  } else {
    const n = S.bays; let cnt = 0;
    const garage = kind === 'rancho';
    for (let f = 0; f < S.floors; f++) for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + 0.5) * (w / n), ww = Math.min(14, w / n * 0.5);
      if (f === 0 && Math.abs(x - doorX) < 15) continue;
      if (f === 0 && garage && x < -w / 2 + w * 0.42) continue;
      if (kind === 'mansion' && f === 0 && Math.abs(x) < 20) continue;
      const wy = -H + f * fh + fh * 0.2, wh = fh * 0.52;
      windowD(c, x - ww / 2, wy, ww, wh, trim, accent, o, { shutters: stars >= 1 && kind !== 'tudor', box: stars >= 1 && f === 0, diamond: kind === 'tudor', arch: kind === 'mansion' && f === 1 }); cnt++;
    }
    if (garage) { const gx = -w / 2 + 8, gw = w * 0.36, gh = fh * 0.78; c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(gx - 2, -gh - 2, gw + 4, gh + 2); c.fillStyle = lgV(c, -gh, 0, [[0, '#f4f0e6'], [1, '#d4cfc2']]); c.fillRect(gx, -gh, gw, gh); c.fillStyle = 'rgba(0,0,0,.18)'; for (let y = -gh + 7; y < 0; y += 8) c.fillRect(gx, y, gw, 1); c.strokeStyle = 'rgba(0,0,0,.5)'; c.strokeRect(gx, -gh, gw, gh); for (let k = 0; k < 4; k++) { c.fillStyle = '#fff'; c.fillRect(gx + 5 + k * 10, -gh + 5, 7, 4); c.strokeRect(gx + 5 + k * 10, -gh + 5, 7, 4); } }
    doorD(c, kind === 'mansion' ? 0 : doorX, 0, kind === 'mansion' ? 20 : 16, fh * 0.84, trim, accent, o, kind !== 'rancho');
    if (kind === 'finca') { // gran pórtico neoclásico de dos plantas
      const pw = 66, top = -H + 10;
      c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(-pw / 2 - 4, top - 1, pw + 8, 5);
      columns(c, -pw / 2 + 4, pw / 2 - 4, top + 3, -2, 4, trim);
      poly(c, [[-pw / 2 - 12, top], [pw / 2 + 12, top], [0, top - 26]], trim, 'rgba(0,0,0,.45)'); poly(c, [[-pw / 2 - 4, top - 2], [pw / 2 + 4, top - 2], [0, top - 21]], adj(wall, -12), 'rgba(0,0,0,.25)');
      c.fillStyle = '#d8d3c8'; c.fillRect(-pw / 2 - 10, 0, pw + 20, 4); c.fillRect(-pw / 2 - 6, -3, pw + 12, 3);
    } else if (kind === 'colonial' || kind === 'mansion' || (stars >= 3 && house && kind !== 'tudor')) { // pórtico
      const px = kind === 'mansion' || kind === 'colonial' ? 0 : doorX, pw = kind === 'mansion' ? 38 : 30;
      c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(px - pw / 2 - 3, -fh * 0.99, pw + 6, 4);
      columns(c, px - pw / 2 + 2, px + pw / 2 - 2, -fh * 0.98, -2, 2, trim);
      poly(c, [[px - pw / 2 - 8, -fh * 0.98], [px + pw / 2 + 8, -fh * 0.98], [px, -fh * 1.34]], trim, 'rgba(0,0,0,.45)'); poly(c, [[px - pw / 2 - 2, -fh * 1.0], [px + pw / 2 + 2, -fh * 1.0], [px, -fh * 1.27]], adj(wall, -10), 'rgba(0,0,0,.25)');
      c.fillStyle = '#d8d3c8'; c.fillRect(px - pw / 2 - 6, 0, pw + 12, 3);
    } else if (kind === 'rancho' && stars >= 1) { // porche
      const px = doorX, pw = 38;
      poly(c, [[px - pw / 2 - 5, -fh * 0.98], [px + pw / 2 + 5, -fh * 0.98], [px + pw / 2 + 9, -fh * 0.98 - 9], [px - pw / 2 - 1, -fh * 0.98 - 9]], adj(roofC, 4)); c.fillStyle = adj(roofC, -40); c.fillRect(px - pw / 2 - 5, -fh * 0.98, pw + 10, 2.4);
      columns(c, px - pw / 2 + 2, px + pw / 2 - 2, -fh * 0.96, -1, 2, adj(trim, -6)); c.fillStyle = '#7a5a38'; c.fillRect(px - pw / 2 - 5, -1, pw + 10, 4); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(px - pw / 2 - 5, 3, pw + 10, 1.4);
    }
    void cnt;
  }
  // gablete lateral
  const x0 = -w / 2 - 6, x1 = w / 2 + 6, eY = yT + 5;
  if (S.roof === 'gable') {
    const rX = dx / 2, rY = dy / 2 - rh - 5;
    poly(c, [[w / 2, yT], [w / 2 + dx, yT + dy], [w / 2 + dx / 2, yT + dy / 2 - rh]], adj(wall, -30));
    if (kind === 'tudor') { c.strokeStyle = adj(trim, -20); c.lineWidth = 2; c.beginPath(); c.moveTo(w / 2 + dx / 2, yT + dy / 2 - rh); c.lineTo(w / 2 + dx / 2, yT + dy / 2); c.stroke(); }
    shingles(c, x0, eY, x1 - x0, rX, rY, roofC, seed);
    c.fillStyle = adj(roofC, -60); c.fillRect(x0, eY - 1, x1 - x0, 2.8); c.fillStyle = adj(trim, -4); c.fillRect(x0, eY - 3, x1 - x0, 1.6);
    c.strokeStyle = adj(roofC, 46); c.lineWidth = 2.4; c.beginPath(); c.moveTo(x0 + rX, eY + rY); c.lineTo(x1 + rX, eY + rY); c.stroke();
    poly(c, [[w / 2 + 6, eY], [w / 2 + 6 + rX, eY + rY], [w / 2 + dx + 6, yT + dy + 5]], adj(roofC, -26), 'rgba(0,0,0,.4)');
    if (kind === 'tudor') { // hastial frontal
      const gx = doorX, gw = 46, gb = eY + 3, gh = 34;
      poly(c, [[gx - gw / 2, gb], [gx + gw / 2, gb], [gx, gb - gh]], kind === 'tudor' ? adj(wall, 4) : adj(wall, 10));
      if (kind === 'tudor') { c.strokeStyle = trim; c.lineWidth = 2.4; c.beginPath(); c.moveTo(gx, gb); c.lineTo(gx, gb - gh + 6); c.moveTo(gx - gw / 4, gb); c.lineTo(gx - gw / 8, gb - gh / 2); c.moveTo(gx + gw / 4, gb); c.lineTo(gx + gw / 8, gb - gh / 2); c.stroke(); }
      else { c.fillStyle = o.night > 0.45 ? '#ffe9a8' : '#bfe6f7'; c.beginPath(); c.arc(gx, gb - 9, 4.4, 0, 7); c.fill(); c.strokeStyle = trim; c.lineWidth = 1.6; c.stroke(); }
      poly(c, [[gx - gw / 2 - 4, gb + 1], [gx, gb - gh - 3], [gx + gw / 2 + 4, gb + 1], [gx + gw / 2 + 4, gb - 2], [gx, gb - gh - 7], [gx - gw / 2 - 4, gb - 2]], adj(roofC, 8), 'rgba(0,0,0,.4)');
    }
  } else if (S.roof === 'hip' || S.roof === 'mansard') {
    const FL = [x0, eY], FR = [x1, eY], BR = [x1 + dx, eY + dy], rLen = w * (S.roof === 'mansard' ? 0.5 : 0.4);
    const cx = (x0 + x1) / 2 + dx / 2, cy = eY + dy / 2 - rh;
    const RL = [cx - rLen / 2, cy], RR = [cx + rLen / 2, cy];
    // plano lateral (derecha)
    c.save(); c.beginPath(); c.moveTo(FR[0], FR[1]); c.lineTo(BR[0], BR[1]); c.lineTo(RR[0], RR[1]); c.closePath(); c.clip();
    c.fillStyle = adj(roofC, -26); c.fillRect(FR[0] - 2, RR[1] - 4, dx + 6, eY - RR[1] + 6);
    c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 1; for (let k = 1; k < 8; k++) { const u = k / 8; c.beginPath(); c.moveTo(FR[0] + (RR[0] - FR[0]) * u, FR[1] + (RR[1] - FR[1]) * u); c.lineTo(BR[0] + (RR[0] - BR[0]) * u, BR[1] + (RR[1] - BR[1]) * u); c.stroke(); }
    c.restore(); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(FR[0], FR[1]); c.lineTo(BR[0], BR[1]); c.lineTo(RR[0], RR[1]); c.closePath(); c.stroke();
    // plano frontal (trapecio con tejas)
    c.save(); c.beginPath(); c.moveTo(FL[0], FL[1]); c.lineTo(FR[0], FR[1]); c.lineTo(RR[0], RR[1]); c.lineTo(RL[0], RL[1]); c.closePath(); c.clip();
    const sl = (RL[0] - FL[0]) / (FL[1] - RL[1]);
    shingles(c, FL[0] - Math.abs(sl) * 0, eY, (FR[0] - FL[0]), RL[0] - FL[0] > 0 ? (RL[0] - FL[0]) : 0, RL[1] - eY, roofC, seed);
    c.restore(); c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(FL[0], FL[1]); c.lineTo(FR[0], FR[1]); c.lineTo(RR[0], RR[1]); c.lineTo(RL[0], RL[1]); c.closePath(); c.stroke();
    c.fillStyle = adj(roofC, -60); c.fillRect(x0, eY - 1, x1 - x0, 2.8); c.fillStyle = adj(trim, -4); c.fillRect(x0, eY - 3, x1 - x0, 1.6);
    c.strokeStyle = adj(roofC, 46); c.lineWidth = 2.2; c.beginPath(); c.moveTo(RL[0], RL[1]); c.lineTo(RR[0], RR[1]); c.stroke();
    if (o.theme === 'nieve') { // nieve sobre el tejado
      const m = (p: number[], q: number[], u: number) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
      poly(c, [RL, RR, m(RR, FR, 0.55), m(RL, FL, 0.55)], 'rgba(244,248,252,.93)', 'rgba(150,170,190,.5)', 1);
      poly(c, [RR, m(RR, BR, 0.9), m(RR, FR, 0.5)], 'rgba(230,238,246,.9)', '');
      c.fillStyle = 'rgba(255,255,255,.95)'; for (let k = 0; k < 6; k++) { const q = m(m(RL, FL, 0.55), m(RR, FR, 0.55), k / 5.5); c.beginPath(); c.arc(q[0], q[1], 3.2, 0, 7); c.fill(); }
    }
    if (S.roof === 'mansard') { c.strokeStyle = adj(roofC, 60); c.lineWidth = 2; c.beginPath(); c.moveTo(FL[0], FL[1]); c.lineTo(FR[0], FR[1]); c.stroke(); }
  } else if (S.roof === 'flat' && (CIVIC.has(kind))) {
    poly(c, [[x0 - 2, yT + 2], [x1 + 2, yT + 2], [x1 + dx + 2, yT + dy + 2], [x0 + dx - 2, yT + dy + 2]], adj(roofC, -30)); c.fillStyle = lgV(c, yT - 8, yT + 4, [[0, adj(wall, 8)], [1, adj(wall, -24)]]); c.fillRect(x0, yT - 7, x1 - x0, 9); c.strokeStyle = 'rgba(0,0,0,.5)'; c.strokeRect(x0, yT - 7, x1 - x0, 9);
    c.fillStyle = adj(roofC, -10); c.beginPath(); c.moveTo(-26, yT - 7); c.quadraticCurveTo(0, yT - 40, 26, yT - 7); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,.5)'; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.moveTo(-20, yT - 9); c.quadraticCurveTo(-8, yT - 32, 0, yT - 30); c.quadraticCurveTo(-10, yT - 22, -12, yT - 9); c.fill();
  }
  // dormers
  if (house && stars >= 2 && (S.roof === 'hip' || S.roof === 'mansard' || S.roof === 'gable') && kind !== 'tudor') for (const dxm of kind === 'mansion' ? [-w * 0.3, 0, w * 0.3] : [-w * 0.24]) dormer(c, dxm + (S.roof === 'gable' ? 0 : dx * 0.1), yT - rh * 0.05 + 2, kind === 'mansion' ? 22 : 18, o, S, pal);
  // chimeneas
  for (const ch of chimneyPositions(kind, stars)) chimneyAt(c, ch.x, ch.top + 40, ch.top, kind === 'mansion' || kind === 'finca');
  // letreros
  if (kind === 'banco') { poly(c, [[-w / 2 + 16, yT - 12], [w / 2 - 16, yT - 12], [w / 2 - 16, yT - 36], [-w / 2 + 16, yT - 36]], '#244a2a', '#e8c04a', 2); c.font = 'bold 19px system-ui'; c.textAlign = 'center'; c.fillStyle = '#7cff7c'; c.strokeStyle = '#06200a'; c.lineWidth = 3; c.strokeText('$$$', 0, yT - 17); c.fillText('$$$', 0, yT - 17); c.beginPath(); c.fillStyle = '#fff8e0'; c.strokeStyle = '#3a2a14'; c.lineWidth = 1.5; c.arc(0, yT + 22, 7, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, yT + 22); c.lineTo(0, yT + 17); c.moveTo(0, yT + 22); c.lineTo(4, yT + 24); c.stroke(); }
  if (kind === 'biblioteca' || kind === 'museo') { const txt = kind === 'biblioteca' ? 'BIBLIOTECA' : 'MUSEO'; poly(c, [[-w / 2 + 14, yT - 30], [w / 2 - 14, yT - 30], [w / 2 - 14, yT - 48], [-w / 2 + 14, yT - 48]], kind === 'museo' ? '#3a2a1a' : '#2a3f2a', '#e8c04a', 1.6); c.font = 'bold 11px system-ui'; c.textAlign = 'center'; c.fillStyle = '#f6e8b0'; c.fillText(txt, 0, yT - 35); }
  if (NEWK.has(kind)) { // letrero propio de cada edificio de servicio
    const T: Record<string, [string, string, number]> = { policia: ['POLICÍA', '#1f3f7a', 44], hospital: ['HOSPITAL', '#c8302a', 52], tienda: ['TIENDA', '#3a7a3f', 36], inmobiliaria: ['INMOBILIARIA', '#2f6a5a', 56], negocios: ['NEGOCIOS', '#2f5fa8', 50], jardineria: ['JARDINERÍA', '#2f7a3f', 50], reciclaje: ['RECICLAJE', '#2f7a5a', 48], fabrica: ['FÁBRICA', '#4a4a52', 40], monumento: ['MONUMENTO', '#8a6a1a', 52], energia: ['ENERGÍA', '#2f5fa8', 42] };
    const [txt, col, hw] = T[kind], sy = kind === 'hospital' || kind === 'negocios' ? yT - 34 : yT - 4;
    poly(c, [[-hw, sy], [hw, sy], [hw, sy - 15], [-hw, sy - 15]], col, '#fff', 1.4); c.font = 'bold 9.5px system-ui'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(txt, 0, sy - 4.5);
    if (kind === 'hospital') { c.fillStyle = '#c8302a'; c.fillRect(w / 2 - 22, yT - 74, 10, 28); c.fillRect(w / 2 - 31, yT - 65, 28, 10); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.strokeRect(w / 2 - 22, yT - 74, 10, 28); }
    if (kind === 'policia') { c.fillStyle = '#e8c04a'; c.beginPath(); c.moveTo(w / 2 - 20, yT - 52); c.lineTo(w / 2 - 12, yT - 49); c.lineTo(w / 2 - 12, yT - 40); c.lineTo(w / 2 - 20, yT - 35); c.lineTo(w / 2 - 28, yT - 40); c.lineTo(w / 2 - 28, yT - 49); c.closePath(); c.fill(); c.strokeStyle = '#2a1708'; c.lineWidth = 1.2; c.stroke(); }
    if (kind === 'fabrica') { for (const [cx2, hh] of [[-w / 2 + 26, 54], [-w / 2 + 50, 42]] as [number, number][]) { c.fillStyle = '#7a4a3a'; c.fillRect(cx2 - 6, yT - hh, 12, hh + 10); c.fillStyle = '#d8d0c0'; c.fillRect(cx2 - 6, yT - hh, 12, 4); c.fillStyle = 'rgba(200,200,200,.55)'; c.beginPath(); c.arc(cx2 + 4 + Math.sin(seed + cx2) * 3, yT - hh - 8, 6, 0, 7); c.fill(); } }
    if (kind === 'monumento') { c.fillStyle = '#e8e4d8'; poly(c, [[-9, yT - 12], [9, yT - 12], [6, yT - 88], [0, yT - 100], [-6, yT - 88]], '#e8e4d8', 'rgba(0,0,0,.45)', 1.4); c.fillStyle = '#c8a02a'; c.beginPath(); c.arc(0, yT - 106, 3.4, 0, 7); c.fill(); }
    if (kind === 'energia') { for (let i = 0; i < 3; i++) { const px = -w / 2 + 14 + i * 34; poly(c, [[px, yT - 8], [px + 30, yT - 8], [px + 26, yT - 30], [px - 4, yT - 30]], '#1f3f7a', '#cfe0f4', 1.2); c.strokeStyle = '#8fb4e0'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(px + 13, yT - 8); c.lineTo(px + 11, yT - 30); c.stroke(); } }
    if (kind === 'jardineria') { for (let i = 0; i < 5; i++) { c.fillStyle = ['#e8584a', '#f2c230', '#b86ad8', '#fff', '#e8584a'][i]; c.beginPath(); c.arc(-w / 2 + 14 + i * 22, 7, 3.4, 0, 7); c.fill(); c.fillStyle = '#c28a52'; c.fillRect(-w / 2 + 11 + i * 22, 8, 6, 5); } }
    if (kind === 'tienda') { for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fff' : '#c8302a'; c.fillRect(-w / 2 + 6 + i * ((w - 12) / 6), yT + 6, (w - 12) / 6, 9); } }
  }
  if (kind === 'correos') { // toldo, buzón y letrero
    const ty = -fh * 0.98; poly(c, [[-w / 2 + 6, ty], [w / 2 - 6, ty], [w / 2 - 1, ty + 10], [-w / 2 + 1, ty + 10]], '#2f5fa8', 'rgba(0,0,0,.4)'); c.fillStyle = '#f6efe0'; for (let x = -w / 2 + 6; x < w / 2 - 8; x += 14) c.fillRect(x, ty, 7, 9);
    poly(c, [[-26, yT - 6], [26, yT - 6], [26, yT - 22], [-26, yT - 22]], '#1f3f7a', '#f6efe0', 1.4); c.font = 'bold 10px system-ui'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('CORREOS', 0, yT - 11);
    c.fillStyle = '#2f5fa8'; c.fillRect(w / 2 - 22, -22, 10, 16); c.beginPath(); c.arc(w / 2 - 17, -22, 5, Math.PI, 0); c.fill(); c.fillStyle = '#111'; c.fillRect(w / 2 - 20, -17, 6, 1.4);
  }
  if (kind === 'bomberos') { // torre de mangueras con reloj y letrero
    const tx = w / 2 - 22, tw = 30, th = fh * 2.1;
    poly(c, [[tx - tw / 2, 0], [tx + tw / 2, 0], [tx + tw / 2, -th], [tx - tw / 2, -th]], adj(wall, 6), 'rgba(0,0,0,.5)', 1.3);
    poly(c, [[tx + tw / 2, 0], [tx + tw / 2 + 9, -4], [tx + tw / 2 + 9, -th - 4], [tx + tw / 2, -th]], adj(wall, -34), 'rgba(0,0,0,.5)', 1.2);
    poly(c, [[tx - tw / 2 - 4, -th], [tx + tw / 2 + 4, -th], [tx, -th - 16]], adj(roofC, 8), 'rgba(0,0,0,.5)', 1.2);
    c.fillStyle = '#f6f0dc'; c.beginPath(); c.arc(tx, -th + 12, 6.4, 0, 7); c.fill(); c.strokeStyle = '#3a2a1a'; c.lineWidth = 1.2; c.stroke(); c.beginPath(); c.moveTo(tx, -th + 12); c.lineTo(tx, -th + 8); c.moveTo(tx, -th + 12); c.lineTo(tx + 3, -th + 12); c.stroke();
    c.fillStyle = '#2a1a14'; for (let k = 0; k < 4; k++) c.fillRect(tx - 5, -th + 26 + k * 12, 10, 6);
    poly(c, [[-w / 2 + 14, yT + 4], [w / 2 - 50, yT + 4], [w / 2 - 50, yT + 17], [-w / 2 + 14, yT + 17]], '#d8382a', '#fff', 1.2); c.font = 'bold 10px system-ui'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('BOMBEROS', (-w / 2 + 14 + w / 2 - 50) / 2, yT + 14.5);
  }
  if (kind === 'costmart') { // banner grande y carros de compra
    poly(c, [[-w / 2 + 8, yT + 5], [w / 2 - 8, yT + 5], [w / 2 - 8, yT + 21], [-w / 2 + 8, yT + 21]], '#c0392b', '#fff', 1.4);
    c.font = 'bold 12px system-ui'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('MEGATIENDA', 0, yT + 17);
    c.strokeStyle = '#8a8a92'; c.lineWidth = 1.2; for (let i = 0; i < 3; i++) { const bx = w / 2 - 34 + i * 9; c.beginPath(); c.moveTo(bx, -12); c.lineTo(bx + 7, -12); c.lineTo(bx + 5, -5); c.lineTo(bx + 1, -5); c.closePath(); c.stroke(); }
  }
  if (kind === 'surf') { // tablas apoyadas y letrero
    const cols = ['#e4452f', '#f2c230', '#2f6fb5', '#fff', '#3fa86a'];
    for (let i = 0; i < 5; i++) { const bx = -w / 2 - 4 + i * 8.5; c.save(); c.translate(bx, -4); c.rotate(-0.1 + i * 0.03); c.fillStyle = cols[i]; c.beginPath(); c.ellipse(0, -fh * 0.5, 4.4, fh * 0.55, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 0.9; c.stroke(); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(-0.7, -fh * 1.0, 1.4, fh * 1.0); c.restore(); }
    poly(c, [[w / 2 - 38, yT + 18], [w / 2 - 6, yT + 18], [w / 2 - 6, yT + 4], [w / 2 - 38, yT + 4]], '#1f5a7a', '#fff6dc', 1.2); c.font = 'bold 10px system-ui'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('SURF', w / 2 - 22, yT + 15);
  }
  if (kind === 'cine') { // marquesina con luces
    const my = -fh * 0.95; poly(c, [[-w / 2 + 14, my], [w / 2 - 14, my], [w / 2 - 8, my + 14], [-w / 2 + 8, my + 14]], '#1a1a22', '#e8c04a', 1.6);
    for (let i = 0, n = 12; i < n; i++) { c.fillStyle = (i % 2 === 0) !== (o.night > 0.45) ? '#fff3b0' : '#ffb84a'; c.beginPath(); c.arc(-w / 2 + 16 + i * ((w - 32) / (n - 1)), my + 12, 1.8, 0, 7); c.fill(); }
    c.font = 'bold 10px system-ui'; c.textAlign = 'center'; c.fillStyle = '#ffe9a8'; c.fillText('CINE', 0, my + 9);
    poly(c, [[w / 2 - 22, yT + 6], [w / 2 - 6, yT + 6], [w / 2 - 6, yT - 46], [w / 2 - 22, yT - 46]], '#1a1a22', '#e8c04a', 1.4); c.save(); c.translate(w / 2 - 14, yT - 20); c.rotate(-Math.PI / 2); c.font = 'bold 12px system-ui'; c.fillStyle = '#ff6a5a'; c.fillText('CINE', 0, 4); c.restore();
  }
  if (kind === 'taller') {
    for (const vx of [-w / 2 + 22, -w / 2 + 56]) { c.fillStyle = lgH(c, vx, vx + 14, [[0, '#a8aeb8'], [1, '#5b616a']]); c.fillRect(vx, yT - rh - 2, 14, 11); c.fillStyle = '#444'; c.fillRect(vx - 2, yT - rh - 4, 18, 3); }
    poly(c, [[-w / 2 + 10, yT + 28], [-w / 2 + 70, yT + 28], [-w / 2 + 70, yT + 12], [-w / 2 + 10, yT + 12]], '#243a5a', '#e8e8e8', 1.4); c.font = 'bold 10px system-ui'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('TALLER', -w / 2 + 40, yT + 24);
  }
  if (kind === 'aserradero') { c.fillStyle = adj(roofC, -20); c.fillRect(-30, yT - 2, 60, 3); }
  // oro de 4 estrellas
  if (house && stars >= 4 && S.roof !== 'flat') { c.strokeStyle = '#e8c04a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, eY - 0.5); c.lineTo(x1, eY - 0.5); c.stroke(); }
  // gotera
  c.strokeStyle = 'rgba(70,70,76,.85)'; c.lineWidth = 2; c.beginPath(); c.moveTo(w / 2 - 3, yT + 4); c.lineTo(w / 2 - 3, -6); c.stroke();
  c.restore();
}

function castle(c: RC, o: Opt, S: Spec, pal: string[], w: number, H: number, fh: number, dx: number, dy: number, seed: number) {
  const [wall, roofC, trim] = pal, stars = o.stars;
  // torreón central
  c.save(); c.translate(dx * 0.5, dy * 0.5 - H);
  wallTex(c, 'stone', -24, -60, 48, 60 + H * 0.45, wall, seed + 1);
  c.fillStyle = lgH(c, -24, 24, [[0, 'rgba(255,255,255,.22)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.45)']]); c.fillRect(-24, -60, 48, 60 + H * 0.45); c.strokeStyle = 'rgba(0,0,0,.5)'; c.strokeRect(-24, -60, 48, 60 + H * 0.45);
  windowD(c, -5, -46, 10, 18, trim, pal[3], o, { arch: true });
  const gold = stars >= 4 ? '#d9a62a' : roofC;
  poly(c, [[-30, -60], [0, -60], [0, -104]], adj(gold, 24)); poly(c, [[0, -60], [30, -60], [0, -104]], adj(gold, -34));
  c.fillStyle = '#e8c04a'; c.fillRect(-0.8, -124, 1.6, 22);
  c.restore();
  // pared lateral
  c.save(); c.transform(1, dy / dx, 0, 1, w / 2, 0); wallTex(c, 'stone', 0, -H, dx, H, wall, seed + 2); c.fillStyle = 'rgba(0,0,0,.32)'; c.fillRect(0, -H, dx, H); c.strokeStyle = 'rgba(0,0,0,.5)'; c.strokeRect(0, -H, dx, H);
  for (let i = 0; i < 2; i++) { c.fillStyle = '#10161f'; c.fillRect(12 + i * 30, -H * 0.6, 4, 14); } c.restore();
  // muro frontal
  wallTex(c, 'stone', -w / 2, -H, w, H, wall, seed);
  c.fillStyle = lgH(c, -w / 2, w / 2, [[0, 'rgba(255,255,255,.16)'], [1, 'rgba(0,0,0,.22)']]); c.fillRect(-w / 2, -H, w, H);
  c.fillStyle = lgV(c, -14, 0, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.3)']]); c.fillRect(-w / 2, -14, w, 14);
  c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1.4; c.strokeRect(-w / 2, -H, w, H);
  c.fillStyle = adj(wall, -14); c.fillRect(-w / 2 - 3, -H - 2, w + 6, 6);
  for (let x = -w / 2 - 2; x < w / 2 - 6; x += 16) { c.fillStyle = adj(wall, 8); c.fillRect(x, -H - 12, 10, 11); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + 6, -H - 12, 4, 11); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1; c.strokeRect(x, -H - 12, 10, 11); }
  // portón con rastrillo
  c.fillStyle = '#241a10'; c.beginPath(); c.moveTo(-16, 0); c.lineTo(-16, -28); c.arc(0, -28, 16, Math.PI, 0); c.lineTo(16, 0); c.closePath(); c.fill();
  c.strokeStyle = '#8a8a90'; c.lineWidth = 1.4; for (let x = -12; x <= 12; x += 6) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, -36); c.stroke(); } for (let y = -6; y > -36; y -= 9) { c.beginPath(); c.moveTo(-15, y); c.lineTo(15, y); c.stroke(); }
  c.strokeStyle = adj(wall, -40); c.lineWidth = 3; c.beginPath(); c.moveTo(-18, 0); c.lineTo(-18, -28); c.arc(0, -28, 18, Math.PI, 0); c.lineTo(18, 0); c.stroke();
  for (const x of [-w * 0.3, w * 0.3]) { c.fillStyle = '#10161f'; c.fillRect(x - 2.6, -H * 0.62, 5.2, 15); c.fillStyle = o.night > 0.45 || stars >= 1 ? '#ffd780' : '#10161f'; c.fillRect(x - 1.6, -H * 0.62 + 2, 3.2, 11); }
  // estandartes
  for (const bx of [-w * 0.16, w * 0.16]) { c.fillStyle = pal[1]; poly(c, [[bx - 6, -H * 0.8], [bx + 6, -H * 0.8], [bx + 6, -H * 0.8 + 22], [bx, -H * 0.8 + 17], [bx - 6, -H * 0.8 + 22]], pal[1], 'rgba(0,0,0,.4)', 0.9); }
  // torres de flanco
  for (const sx of [-w / 2 + 2, w / 2 - 2]) {
    const th = H + 40, r = 19;
    wallTex(c, 'stone', sx - r, -th, r * 2, th, wall, seed + (sx > 0 ? 7 : 3));
    c.fillStyle = lgH(c, sx - r, sx + r, [[0, 'rgba(255,255,255,.3)'], [0.45, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.55)']]); c.fillRect(sx - r, -th, r * 2, th);
    c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1.3; c.strokeRect(sx - r, -th, r * 2, th);
    windowD(c, sx - 3.5, -th + 17, 7, 14, trim, pal[3], o, { arch: true }); c.fillStyle = '#10161f'; c.fillRect(sx - 1.6, -th * 0.5, 3.2, 14);
    c.fillStyle = adj(wall, -22); c.fillRect(sx - r - 4, -th - 3, r * 2 + 8, 6);
    const col = stars >= 4 ? '#d9a62a' : roofC;
    poly(c, [[sx - r - 6, -th], [sx, -th], [sx, -th - 50]], adj(col, 26)); poly(c, [[sx, -th], [sx + r + 6, -th], [sx, -th - 50]], adj(col, -36));
    for (let k = 1; k < 6; k++) { c.strokeStyle = 'rgba(0,0,0,.24)'; c.lineWidth = 0.8; const yy = -th - k * 8; const half = (r + 6) * (1 - k / 6.2); c.beginPath(); c.moveTo(sx - half, yy); c.lineTo(sx + half, yy); c.stroke(); }
    c.fillStyle = '#e8c04a'; c.beginPath(); c.arc(sx, -th - 51, 2.8, 0, 7); c.fill();
  }
}

/** Capa animada: humo de chimeneas, banderas y sierra. */
export function renderAnim(c: RC, kind: Kind, stars: number, t: number, v: number) {
  const { w, H, yT, rh } = dims(kind, stars);
  c.save();
  for (const ch of chimneyPositions(kind, stars)) { c.fillStyle = 'rgba(215,215,220,.5)'; for (let i = 0; i < 3; i++) { const u = ((t * 0.55 + i / 3) % 1); c.globalAlpha = 0.5 * (1 - u); c.beginPath(); c.arc(ch.x + Math.sin(t * 1.4 + i * 2) * 4 + u * 10, ch.top - 8 - u * 30, 3.4 + u * 6, 0, 7); c.fill(); } c.globalAlpha = 1; }
  const flag = (fx: number, fy: number, col: string) => { c.fillStyle = '#6a5a4a'; c.fillRect(fx - 0.9, fy, 1.8, 24); c.fillStyle = col; c.beginPath(); c.moveTo(fx + 1, fy + 1); for (let k = 0; k <= 10; k++) c.lineTo(fx + 1 + k * 1.5, fy + 2 + Math.sin(t * 4 + k * 0.6) * 1.8); for (let k = 10; k >= 0; k--) c.lineTo(fx + 1 + k * 1.5, fy + 11 + Math.sin(t * 4 + k * 0.6) * 1.8); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.8; c.stroke(); };
  if (kind === 'castillo') { const th = H + 40; flag(0 + dims(kind, stars).dx * 0.5, -H - 118 + dims(kind, stars).dy * 0.5, '#e4452f'); void th; }
  else if (stars >= 4 && kind !== 'banco' && kind !== 'taller' && kind !== 'aserradero') flag(w * 0.05, yT - rh - 34, '#e4452f');
  if (kind === 'banco') { for (const fx of [-w / 2 + 6, w / 2 - 6]) flag(fx, yT - 26, '#2f6fb5'); }
  if (kind === 'aserradero') { c.save(); c.translate(0, yT + 14); c.rotate(t * 2.6); c.fillStyle = '#d5dae2'; c.strokeStyle = '#555a62'; c.lineWidth = 1; c.beginPath(); for (let k = 0; k < 18; k++) { const r = k % 2 ? 9 : 13, an = k * Math.PI / 9; c.lineTo(Math.cos(an) * r, Math.sin(an) * r); } c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#555a62'; c.beginPath(); c.arc(0, 0, 3, 0, 7); c.fill(); c.restore(); }
  void v; void yT;
  c.restore();
}
