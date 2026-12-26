// Arte procedural original: casas, edificios, terreno, personajes. Vista 3/4 (frente + lateral derecho).
export type Kind = 'cabana' | 'rancho' | 'colonial' | 'tudor' | 'mansion' | 'castillo' | 'taller' | 'aserradero' | 'banco' | 'parque' | 'fuente';
export type Theme = 'verano' | 'lago' | 'otono' | 'nieve' | 'desierto' | 'costa';
export const WORLD_W = 1024, WORLD_H = 700, MARGIN = 420;
const EXT_W = WORLD_W + 2 * MARGIN;
let THEME: Theme = 'verano';
export const setTheme = (t: Theme) => { THEME = t; };
let NIGHT = 0;
export const setNight = (n: number) => { NIGHT = n; };

type Tex = 'siding' | 'brick' | 'stucco' | 'stone' | 'wood' | 'metal';
interface Style { floors: number; w: number; wall: string; roof: string; trim: string; door: string; rh: number; tex: Tex; beams?: boolean; columns?: boolean; tower?: boolean }
export const STYLE: Record<Kind, Style> = {
  cabana:     { floors: 1, w: 84,  wall: '#f1dfae', roof: '#3f6db3', trim: '#fff7e0', door: '#7a3b22', rh: 26, tex: 'siding' },
  rancho:     { floors: 1, w: 118, wall: '#b8553d', roof: '#3a3a42', trim: '#f4ead0', door: '#4a2c1a', rh: 24, tex: 'brick' },
  colonial:   { floors: 2, w: 108, wall: '#f4f1e6', roof: '#2d2f36', trim: '#ffffff', door: '#26407a', rh: 30, tex: 'siding', columns: true },
  tudor:      { floors: 2, w: 118, wall: '#eadfc2', roof: '#4a3a33', trim: '#5a3a24', door: '#3a2414', rh: 36, tex: 'stucco', beams: true },
  mansion:    { floors: 3, w: 128, wall: '#d9c58f', roof: '#2f5fa8', trim: '#fff6dc', door: '#5a1e2a', rh: 34, tex: 'stone', columns: true, tower: true },
  fuente:     { floors: 1, w: 120, wall: '#9aa', roof: '#778', trim: '#fff', door: '#000', rh: 20, tex: 'stucco' },
  parque:     { floors: 1, w: 120, wall: '#6fae44', roof: '#3f8a34', trim: '#fff', door: '#000', rh: 20, tex: 'stucco' },
  castillo:   { floors: 2, w: 140, wall: '#b7bac4', roof: '#2f5fa8', trim: '#e6e8ee', door: '#4a3320', rh: 0, tex: 'stone', tower: true },
  taller:     { floors: 1, w: 150, wall: '#b9bec6', roof: '#2f6fb5', trim: '#e9edf2', door: '#555a62', rh: 12, tex: 'metal' },
  aserradero: { floors: 1, w: 120, wall: '#a8362c', roof: '#6b5a4a', trim: '#f2e8d8', door: '#e8dcc4', rh: 28, tex: 'wood' },
  banco:      { floors: 2, w: 132, wall: '#efe2b4', roof: '#2f6fb5', trim: '#fff8e0', door: '#3a2a14', rh: 14, tex: 'stone', columns: true },
};
// variantes de color por tipo [pared, tejado, moldura]
const PAL: Partial<Record<Kind, string[][]>> = {
  cabana:   [['#f1dfae', '#3f6db3', '#fff7e0'], ['#cfe6f4', '#b5533c', '#ffffff'], ['#f4c9c9', '#4f7f55', '#fff4f0'], ['#d9ecc0', '#7a4a8c', '#ffffff']],
  rancho:   [['#b8553d', '#3a3a42', '#f4ead0'], ['#c9b08a', '#7a3b2a', '#fff4dc'], ['#8a6a58', '#2f4f6a', '#efe0c8'], ['#d8cbb0', '#4a5a3a', '#ffffff']],
  colonial: [['#f4f1e6', '#2d2f36', '#ffffff'], ['#f2e2a8', '#6a3030', '#ffffff'], ['#b8d0e6', '#33415c', '#ffffff'], ['#dcc7d8', '#4a3a4f', '#fffaf5']],
  tudor:    [['#eadfc2', '#4a3a33', '#5a3a24'], ['#e8d0d0', '#3b4a5a', '#4a2a2a'], ['#d8e2c4', '#5a3a2a', '#3a4a24'], ['#e0e0e8', '#6a2f2f', '#2a2a3a']],
  mansion:  [['#d9c58f', '#2f5fa8', '#fff6dc'], ['#c9a89a', '#4a2f4f', '#fff0e6'], ['#b9c8d8', '#6a2f2f', '#ffffff'], ['#d8d2c4', '#2f6a4f', '#fffbe8']],
  castillo: [['#b7bac4', '#2f5fa8', '#e6e8ee'], ['#c8b79a', '#8a2f3a', '#f2e8d4'], ['#a8b4c4', '#2f6a5a', '#e8eef4'], ['#c4c0cc', '#6a3f8a', '#eeeaf4']],
};
export const isHouse = (k: Kind) => ['cabana', 'rancho', 'colonial', 'tudor', 'mansion', 'castillo'].includes(k);

export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function poly(c: CanvasRenderingContext2D, pts: number[][], fill: string | CanvasGradient, stroke = 'rgba(0,0,0,.45)', lw = 1.2) {
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
  c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
}
function vgrad(c: CanvasRenderingContext2D, y0: number, y1: number, a: string, b: string) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
function hgrad(c: CanvasRenderingContext2D, x0: number, x1: number, a: string, b: string, m?: string) { const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, a); if (m) g.addColorStop(0.45, m); g.addColorStop(1, b); return g; }

function win(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, trim: string, shutters: boolean, lit0: boolean) {
  const lit = lit0 || (NIGHT > 0.45 && Math.abs(Math.floor(x * 7 + y * 3)) % 3 !== 0);
  if (shutters) { c.fillStyle = '#3d6b4a'; c.fillRect(x - 5, y, 4, h); c.fillRect(x + w + 1, y, 4, h); c.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 2; k < h; k += 3) { c.fillRect(x - 5, y + k, 4, 0.7); c.fillRect(x + w + 1, y + k, 4, 0.7); } }
  c.fillStyle = trim; c.fillRect(x - 1.5, y - 1.5, w + 3, h + 3);
  c.fillStyle = lit ? vgrad(c, y, y + h, '#fff2b8', '#f0b64a') : vgrad(c, y, y + h, '#cdeefc', '#5a8fb0'); c.fillRect(x, y, w, h);
  if (!lit) { c.fillStyle = 'rgba(255,255,255,.38)'; c.beginPath(); c.moveTo(x + 1, y + h - 1); c.lineTo(x + 1, y + 1); c.lineTo(x + w * 0.7, y + 1); c.closePath(); c.fill(); }
  c.fillStyle = trim; c.fillRect(x + w / 2 - 0.7, y, 1.4, h); c.fillRect(x, y + h / 2 - 0.7, w, 1.4);
  c.fillStyle = shade(trim, -30); c.fillRect(x - 2.5, y + h + 1.5, w + 5, 2);
}

const TEXC = new Map<string, HTMLCanvasElement>();
/** Las texturas se pintan una sola vez en un lienzo y luego se reutilizan (mucho más rápido). */
function texture(c: CanvasRenderingContext2D, tex: Tex, x: number, y: number, w: number, h: number, seed: number, base: string) {
  const key = `${tex}|${Math.round(w)}|${Math.round(h)}|${seed}`;
  let cv = TEXC.get(key);
  if (!cv) {
    cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w * 2)); cv.height = Math.max(1, Math.ceil(h * 2));
    const cc = cv.getContext('2d')!; cc.scale(2, 2); drawTexture(cc, tex, 0, 0, w, h, seed, base); TEXC.set(key, cv);
  }
  c.drawImage(cv, x, y, w, h);
}
function drawTexture(c: CanvasRenderingContext2D, tex: Tex, x: number, y: number, w: number, h: number, seed: number, base: string) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  const R = rng(seed);
  if (tex === 'siding') { for (let yy = y + 4; yy < y + h; yy += 5) { c.fillStyle = 'rgba(0,0,0,.11)'; c.fillRect(x, yy, w, 1); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(x, yy + 1, w, 0.8); } }
  else if (tex === 'brick') { for (let yy = y, r = 0; yy < y + h; yy += 5, r++) { c.fillStyle = 'rgba(30,10,5,.3)'; c.fillRect(x, yy, w, 0.8); for (let xx = x + (r % 2) * 7; xx < x + w; xx += 14) c.fillRect(xx, yy, 0.8, 5); } for (let i = 0; i < w * h / 70; i++) { c.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.08)' : 'rgba(255,200,160,.08)'; c.fillRect(x + R() * w, y + R() * h, 6, 3); } }
  else if (tex === 'stone') { for (let yy = y, r = 0; yy < y + h; yy += 9, r++) { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x, yy, w, 0.9); let xx = x + R() * 10; while (xx < x + w) { c.fillRect(xx, yy, 0.9, 9); xx += 14 + R() * 12; } } for (let i = 0; i < w * h / 90; i++) { c.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.09)'; c.fillRect(x + R() * w, y + R() * h, 5, 3); } }
  else if (tex === 'wood') { for (let xx = x + 4; xx < x + w; xx += 6) { c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(xx, y, 1, h); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(xx + 1, y, 0.8, h); } }
  else if (tex === 'metal') { for (let xx = x + 3; xx < x + w; xx += 7) { c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(xx, y, 1.5, h); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(xx + 2.5, y, 1.5, h); } }
  else { for (let i = 0; i < w * h / 14; i++) { c.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.14)'; c.fillRect(x + R() * w, y + R() * h, 1.4, 1.4); } }
  c.fillStyle = 'rgba(0,0,0,0)'; void base; c.restore();
}

function lawn(): string { return THEME === 'nieve' ? '#e8f0f2' : THEME === 'otono' ? '#9a9a48' : THEME === 'desierto' ? '#d6bb7c' : THEME === 'costa' ? '#8fbf5a' : '#6fae44'; }
function snowCap(c: CanvasRenderingContext2D, x0: number, x1: number, yR: number, yE: number, sk: number) {
  // franja de nieve a lo largo de la cumbrera (x0..x1), de yR (cumbrera) hacia yE (alero)
  const R = rng(sk); c.beginPath(); c.moveTo(x0, yR - 1); c.lineTo(x1, yR - 1);
  for (let x = x1; x >= x0; x -= 7) c.lineTo(x, yR + (yE - yR) * (0.3 + R() * 0.18));
  c.closePath(); c.fillStyle = '#f6faff'; c.fill(); c.strokeStyle = 'rgba(120,140,170,.5)'; c.lineWidth = 1; c.stroke();
}

function yardBack(c: CanvasRenderingContext2D, kind: Kind, w: number, dx: number, dy: number, doorX: number) {
  c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(dx * 0.35, dy * 0.2 + 8, w * 0.84, 24, 0, 0, 7); c.fill();
  c.fillStyle = lawn(); c.beginPath(); c.ellipse(dx * 0.35, dy * 0.2 + 5, w * 0.8, 21, 0, 0, 7); c.fill();
  c.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 14; i++) { c.fillRect(-w * 0.7 + i * w * 0.11, 8 + (i % 3) * 5, 5, 1.4); }
  if (kind === 'taller') { c.fillStyle = '#6b6b72'; c.beginPath(); c.moveTo(-w * 0.45, 4); c.lineTo(w * 0.45, 4); c.lineTo(w * 0.5, 24); c.lineTo(-w * 0.5, 24); c.closePath(); c.fill(); c.fillStyle = '#e8c23a'; for (let x = -w * 0.4; x < w * 0.4; x += 28) c.fillRect(x, 8, 2, 12); }
  else { c.fillStyle = THEME === 'nieve' ? '#d8dde4' : '#dac9a2'; c.beginPath(); c.moveTo(doorX - 9, 0); c.lineTo(doorX + 9, 0); c.lineTo(doorX + 22, 26); c.lineTo(doorX - 6, 26); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; c.stroke(); }
}
function yardFront(c: CanvasRenderingContext2D, kind: Kind, stars: number, v: number, w: number, doorX: number) {
  const house = isHouse(kind), R = rng(v * 31 + stars);
  const bush = THEME === 'otono' ? '#c47a2a' : THEME === 'nieve' ? '#9dbfa8' : '#3f8a34';
  for (const x of [-w / 2 + 2, w / 2 - 2]) { c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(x + 2, 3, 12, 4, 0, 0, 7); c.fill(); c.fillStyle = shade(bush, -25); c.beginPath(); c.ellipse(x, -3, 11, 8, 0, 0, 7); c.fill(); c.fillStyle = bush; c.beginPath(); c.ellipse(x - 2, -6, 9, 7, 0, 0, 7); c.fill(); }
  if (house && stars >= 1 && THEME !== 'nieve') for (let x = -w / 2 + 14; x < w / 2 - 12; x += 7) { if (Math.abs(x - doorX) < 16) continue; c.fillStyle = ['#e4452f', '#f7c928', '#f08ab0', '#ffffff'][Math.floor(R() * 4)]; c.beginPath(); c.arc(x, 2 + R() * 2, 1.8, 0, 7); c.fill(); }
  if (house && stars >= 2) { // valla
    c.fillStyle = '#f7f4ea'; c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.8;
    for (let x = -w / 2 - 6; x <= w / 2 + 6; x += 7) { if (Math.abs(x - doorX - 8) < 14) continue; c.fillRect(x, 16, 3.4, 11); c.strokeRect(x, 16, 3.4, 11); }
    c.fillStyle = '#f7f4ea'; c.fillRect(-w / 2 - 6, 19, w / 2 + doorX - 6, 2); c.fillRect(doorX + 8 + 14, 19, w / 2 - doorX + 4, 2);
  }
  if (house) { c.fillStyle = '#5a4a3a'; c.fillRect(w / 2 + 16, 14, 2.4, 14); c.fillStyle = '#2f5fa8'; c.fillRect(w / 2 + 12, 9, 11, 7); c.fillStyle = '#e4452f'; c.fillRect(w / 2 + 21, 7, 1.6, 4); }
  if (kind === 'taller') { c.fillStyle = '#2f5fa8'; c.fillRect(-w / 2 - 18, 6, 9, 13); c.strokeStyle = '#0006'; c.strokeRect(-w / 2 - 18, 6, 9, 13); c.fillStyle = '#222'; c.beginPath(); c.arc(w / 2 + 6, 18, 6, 0, 7); c.fill(); c.fillStyle = '#777'; c.beginPath(); c.arc(w / 2 + 6, 18, 2.4, 0, 7); c.fill(); }
}

/** Dibuja un edificio con la base centrada en (0,0). v = variante de color (0..3). */
export function drawBuilding(c: CanvasRenderingContext2D, kind: Kind, stars: number, t = 0, v = 0) {
  if (kind === 'parque') { drawPark(c, t, v); return; }
  if (kind === 'fuente') { drawFountain(c, t, v); return; }
  const S0 = STYLE[kind], pal = PAL[kind]?.[v % 4];
  const S: Style = pal ? { ...S0, wall: pal[0], roof: pal[1], trim: pal[2] } : S0;
  const sc = 1 + stars * 0.05, w = S.w * sc, fh = 36 * sc, H = S.floors * fh;
  const dx = w * 0.36, dy = -w * 0.15, o = 6, rh = S.rh * sc, yT = -H;
  const house = isHouse(kind), seed = v * 977 + kind.length * 131;
  const doorX = kind === 'taller' || kind === 'aserradero' ? w / 2 - 28 : -6;
  c.save();
  yardBack(c, kind, w, dx, dy, doorX);
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(dx * 0.55, dy * 0.4 + 4, w * 0.7, 11, 0, 0, 7); c.fill();
  c.fillStyle = '#8d8d92'; c.fillRect(-w / 2 - 2, -5, w + 4, 6);
  poly(c, [[w / 2 + 2, -5], [w / 2 + dx + 2, dy - 5], [w / 2 + dx + 2, dy + 1], [w / 2 + 2, 1]], '#6f6f75', '');
  if (kind === 'castillo') { drawCastle(c, S, stars, t, w, H, fh, dx, dy, seed); yardFront(c, kind, stars, v, w, 0); c.restore(); return; }
  if (S.tower || (stars >= 4 && house)) drawTower(c, -w / 2 - 6, H + 22, S, stars >= 4, seed);
  // pared lateral
  c.save(); c.transform(1, dy / dx, 0, 1, w / 2, 0);
  c.fillStyle = vgrad(c, -H, 0, shade(S.wall, -38), shade(S.wall, -66)); c.fillRect(0, -H, dx, H);
  texture(c, S.tex, 0, -H, dx, H, seed + 5, S.wall);
  c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1.2; c.strokeRect(0, -H, dx, H);
  if (kind !== 'taller') for (let f = 0; f < S.floors; f++) for (let i = 0; i < Math.max(1, Math.round(dx / 34)); i++) win(c, 9 + i * 30, -H + f * fh + fh * 0.22, 14, fh * 0.46, shade(S.trim, -45), false, (seed + f + i) % 5 === 0);
  c.restore();
  // pared frontal
  c.fillStyle = vgrad(c, -H, 0, shade(S.wall, 16), shade(S.wall, -16)); c.fillRect(-w / 2, -H, w, H);
  texture(c, S.tex, -w / 2, -H, w, H, seed, S.wall);
  c.fillStyle = hgrad(c, -w / 2, w / 2, 'rgba(255,255,255,.16)', 'rgba(0,0,0,.14)'); c.fillRect(-w / 2, -H, w, H);
  c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1.4; c.strokeRect(-w / 2, -H, w, H);
  c.fillStyle = shade(S.trim, -10); c.fillRect(-w / 2 - 1, -H - 1, w + 2, 3); // cornisa
  if (S.floors > 1) { c.fillStyle = shade(S.wall, -30); c.fillRect(-w / 2, -H + fh - 1, w, 2); }
  if (S.beams) { c.strokeStyle = S.trim; c.lineWidth = 3; for (let f = 0; f < S.floors; f++) { const y = -H + f * fh; c.beginPath(); c.moveTo(-w / 2, y); c.lineTo(w / 2, y); c.stroke(); for (let x = -w / 2; x <= w / 2; x += w / 4) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w / 8, y + fh); c.moveTo(x, y + fh); c.lineTo(x + w / 8, y); c.stroke(); } } }
  // ventanas y puerta
  if (kind === 'taller') {
    for (let i = 0; i < 2; i++) { const x = -w / 2 + 12 + i * 52; c.fillStyle = '#e3e7ec'; c.fillRect(x, -fh * 0.78, 44, fh * 0.78); c.strokeStyle = '#8b919a'; c.lineWidth = 1; for (let y = -fh * 0.78; y < 0; y += 5) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 44, y); c.stroke(); } c.strokeRect(x, -fh * 0.78, 44, fh * 0.78); }
    c.fillStyle = '#f2c230'; for (let x = -w / 2; x < w / 2; x += 14) c.fillRect(x, -4, 7, 4);
    win(c, w / 2 - 30, -fh * 0.7, 14, 12, S.trim, false, true);
  } else if (kind === 'aserradero') {
    c.fillStyle = S.door; c.fillRect(-26, -fh * 0.8, 52, fh * 0.8); c.strokeStyle = '#a8362c'; c.lineWidth = 2; c.strokeRect(-26, -fh * 0.8, 52, fh * 0.8);
    c.beginPath(); c.moveTo(-26, -fh * 0.8); c.lineTo(26, 0); c.moveTo(26, -fh * 0.8); c.lineTo(-26, 0); c.stroke();
    win(c, -w / 2 + 14, -fh * 0.7, 12, 12, S.trim, false, false); win(c, w / 2 - 28, -fh * 0.7, 12, 12, S.trim, false, true);
    for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#c89a5a' : '#b4844a'; c.beginPath(); c.ellipse(w / 2 + 12 + (i % 3) * 11, -6 - Math.floor(i / 3) * 10 + dy * 0.5, 6, 6, 0, 0, 7); c.fill(); c.strokeStyle = '#6a4a22'; c.stroke(); c.fillStyle = '#e8c88a'; c.beginPath(); c.arc(w / 2 + 12 + (i % 3) * 11, -6 - Math.floor(i / 3) * 10 + dy * 0.5, 2.4, 0, 7); c.fill(); }
  } else {
    const n = Math.max(2, Math.round(w / 30));
    for (let f = 0; f < S.floors; f++) for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + 0.5) * (w / n) - 6;
      if (f === S.floors - 1 && Math.abs(x - doorX) < 16 && kind !== 'banco') continue;
      win(c, x, -H + f * fh + fh * 0.2, 12, fh * 0.5, S.trim, stars >= 1 && house, (seed + f * 3 + i * 7) % 6 === 0);
    }
    c.fillStyle = S.trim; c.fillRect(doorX - 12, -fh * 0.84 - 2, 24, fh * 0.84 + 2);
    c.fillStyle = vgrad(c, -fh, 0, shade(S.door, 18), S.door); c.fillRect(doorX - 9, -fh * 0.84, 18, fh * 0.84);
    c.strokeStyle = 'rgba(0,0,0,.3)'; c.strokeRect(doorX - 6, -fh * 0.78, 12, fh * 0.34); c.strokeRect(doorX - 6, -fh * 0.40, 12, fh * 0.34);
    c.fillStyle = '#e8c04a'; c.beginPath(); c.arc(doorX + 5, -fh * 0.4, 1.6, 0, 7); c.fill();
    c.fillStyle = '#b8b8bc'; c.fillRect(doorX - 14, -2, 28, 3); c.fillStyle = '#9a9aa0'; c.fillRect(doorX - 16, 0, 32, 2);
  }
  if (S.columns || (stars >= 3 && house)) {
    poly(c, [[-26, -fh * 0.98], [26, -fh * 0.98], [0, -fh * 1.28]], S.trim);
    for (const x of [-22, 22]) { c.fillStyle = vgrad(c, -fh, 0, S.trim, shade(S.trim, -35)); c.fillRect(x - 2.5, -fh * 0.98, 5, fh * 0.98); c.strokeStyle = 'rgba(0,0,0,.35)'; c.strokeRect(x - 2.5, -fh * 0.98, 5, fh * 0.98); }
  }
  // gablete lateral
  poly(c, [[w / 2, yT], [w / 2 + dx, yT + dy], [w / 2 + dx / 2, yT + dy / 2 - rh]], shade(S.wall, -52));
  // tejado frontal con tejas
  const x0 = -w / 2 - o, x1 = w / 2 + o, eY = yT + 5, rX = dx / 2, rY = dy / 2 - rh - 5;
  poly(c, [[x0, eY], [x1, eY], [x1 + rX, eY + rY], [x0 + rX, eY + rY]], vgrad(c, eY + rY, eY, shade(S.roof, 30), shade(S.roof, -24)));
  const rows = Math.max(4, Math.round(rh / 5));
  for (let k = 0; k < rows; k++) {
    const u = k / rows, u2 = (k + 1) / rows, ya = eY + rY * u, yb = eY + rY * u2, xa = x0 + rX * u;
    c.strokeStyle = 'rgba(0,0,0,.24)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(xa, ya); c.lineTo(xa + (x1 - x0), ya); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.13)'; c.beginPath(); for (let x = xa + (k % 2) * 4; x < xa + (x1 - x0); x += 8) { c.moveTo(x, ya); c.lineTo(x + rX * (u2 - u), yb); } c.stroke();
  }
  c.fillStyle = shade(S.roof, -50); c.fillRect(x0, eY - 1, x1 - x0, 2.4);       // canalón
  c.strokeStyle = shade(S.roof, 40); c.lineWidth = 2; c.beginPath(); c.moveTo(x0 + rX, eY + rY); c.lineTo(x1 + rX, eY + rY); c.stroke(); // cumbrera
  poly(c, [[w / 2 + o, yT + 5], [w / 2 + o + dx / 2, yT + dy / 2 - rh], [w / 2 + dx + o, yT + dy + 5]], shade(S.roof, -48), 'rgba(0,0,0,.4)');
  if (THEME === 'nieve') snowCap(c, x0 + rX, x1 + rX, eY + rY, eY, seed);
  if (house && stars >= 2) { const dxm = -w * 0.22, dym = yT - rh * 0.35; poly(c, [[dxm - 9, dym + 8], [dxm + 9, dym + 8], [dxm + 9, dym - 4], [dxm - 9, dym - 4]], S.wall); poly(c, [[dxm - 12, dym - 3], [dxm + 12, dym - 3], [dxm, dym - 15]], shade(S.roof, -10)); c.fillStyle = '#9fd0ea'; c.fillRect(dxm - 5, dym - 2, 10, 8); }
  if (stars >= 3 || kind === 'tudor' || kind === 'rancho' || kind === 'aserradero') {
    const cx = w * 0.28, top = yT - rh - 9; poly(c, [[cx - 6, yT - rh * 0.1], [cx + 6, yT - rh * 0.1], [cx + 6, top], [cx - 6, top]], '#9a4a3a');
    texture(c, 'brick', cx - 6, top, 12, yT - rh * 0.1 - top, 3, '#9a4a3a'); c.fillStyle = '#4a2a22'; c.fillRect(cx - 7, top - 2, 14, 3);
    if (kind === 'aserradero' || kind === 'rancho') { c.fillStyle = 'rgba(210,210,215,.55)'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(cx + Math.sin(t * 1.5 + i) * 4 + i * 2, top - 8 - i * 9 - ((t * 8) % 9), 4 + i * 1.6, 0, 7); c.fill(); } }
  }
  if (kind === 'aserradero') {
    c.save(); c.translate(0, yT + 15); c.rotate(t * 2.5); c.fillStyle = '#c9ced6'; c.strokeStyle = '#555a62'; c.lineWidth = 1;
    c.beginPath(); for (let k = 0; k < 16; k++) { const r = k % 2 ? 8 : 12, an = k * Math.PI / 8; c.lineTo(Math.cos(an) * r, Math.sin(an) * r); } c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#555a62'; c.beginPath(); c.arc(0, 0, 2.6, 0, 7); c.fill(); c.restore();
    c.fillStyle = '#d8b878'; for (let k = 0; k < 4; k++) c.fillRect(-w / 2 - 22, -3 - k * 4, 20, 3.4);
  }
  if (kind === 'banco') {
    c.fillStyle = '#c9c9ce'; for (let k = 0; k < 3; k++) { c.fillRect(-34 - k * 4, -k * 3 - 3, 68 + k * 8, 3.4); }
    for (const fx of [-w / 2 + 6, w / 2 - 6]) { c.fillStyle = '#6a5a4a'; c.fillRect(fx - 1, yT - 20, 2, 26); c.fillStyle = '#2f6fb5'; c.beginPath(); c.moveTo(fx + 1, yT - 20); c.lineTo(fx + 15, yT - 16 + Math.sin(t * 3 + fx) * 2); c.lineTo(fx + 1, yT - 10); c.fill(); }
    c.fillStyle = '#fff8e0'; c.strokeStyle = '#3a2a14'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, yT + 20, 7, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, yT + 20); c.lineTo(0, yT + 15); c.moveTo(0, yT + 20); c.lineTo(4, yT + 22); c.stroke();
    poly(c, [[-w / 2 + 14, yT - 4], [w / 2 - 14, yT - 4], [w / 2 - 14, yT - 26], [-w / 2 + 14, yT - 26]], '#2c4a2a', '#e8c04a', 1.8);
    c.font = 'bold 18px system-ui'; c.textAlign = 'center'; c.fillStyle = '#7cff7c'; c.strokeStyle = '#0a2a0a'; c.lineWidth = 3; c.strokeText('$$$', 0, yT - 9); c.fillText('$$$', 0, yT - 9);
  }
  if (kind === 'taller') {
    for (const vx of [-w / 2 + 22, -w / 2 + 52]) { c.fillStyle = '#8b919a'; c.fillRect(vx, yT - rh + 2, 12, 9); c.fillStyle = '#5b616a'; c.fillRect(vx - 2, yT - rh, 16, 3); }
    c.strokeStyle = '#e8c23a'; c.lineWidth = 2; c.strokeRect(w / 2 - 34, yT + 22, 20, 12);
    c.strokeStyle = '#555'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(w / 2 - 28, yT + 32); c.lineTo(w / 2 - 20, yT + 24); c.stroke(); c.beginPath(); c.arc(w / 2 - 19, yT + 23, 2.4, 0, 7); c.stroke();
  }
  if (kind === 'taller') { c.font = 'bold 9px system-ui'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('TALLER', 0, yT + 16); }
  if (house && stars >= 4) { c.fillStyle = '#e8c04a'; c.fillRect(-1, yT - rh - 30, 2, 18); poly(c, [[1, yT - rh - 30], [15, yT - rh - 26 + Math.sin(t * 3) * 1.8], [1, yT - rh - 21]], '#e4452f'); }
  yardFront(c, kind, stars, v, w, doorX);
  c.restore();
}
function drawTower(c: CanvasRenderingContext2D, x: number, th: number, S: Style, gold: boolean, seed: number) {
  const r = 15;
  c.fillStyle = hgrad(c, x - r, x + r, shade(S.wall, 26), shade(S.wall, -46), shade(S.wall, 4)); c.fillRect(x - r, -th, r * 2, th);
  texture(c, S.tex === 'siding' ? 'stucco' : S.tex, x - r, -th, r * 2, th, seed + 9, S.wall);
  c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1.2; c.strokeRect(x - r, -th, r * 2, th);
  win(c, x - 4, -th + 14, 8, 14, S.trim, false, false); win(c, x - 4, -th * 0.5, 8, 14, S.trim, false, seed % 2 === 0);
  const col = gold ? '#d9a62a' : S.roof;
  poly(c, [[x - r - 4, -th], [x, -th], [x, -th - 36]], shade(col, 22)); poly(c, [[x, -th], [x + r + 4, -th], [x, -th - 36]], shade(col, -28));
  c.fillStyle = '#e8c04a'; c.beginPath(); c.arc(x, -th - 37, 2.4, 0, 7); c.fill();
}
function drawCastle(c: CanvasRenderingContext2D, S: Style, stars: number, t: number, w: number, H: number, fh: number, dx: number, dy: number, seed: number) {
  // torreón central (detrás)
  const kx = dx * 0.5, ky = dy * 0.5;
  c.save(); c.translate(kx, ky - H);
  c.fillStyle = hgrad(c, -22, 22, shade(S.wall, 24), shade(S.wall, -50), shade(S.wall, 0)); c.fillRect(-22, -56, 44, 56 + H * 0.4);
  texture(c, 'stone', -22, -56, 44, 56 + H * 0.4, seed, S.wall); c.strokeStyle = 'rgba(0,0,0,.45)'; c.strokeRect(-22, -56, 44, 56 + H * 0.4);
  win(c, -4, -42, 8, 16, S.trim, false, true);
  poly(c, [[-27, -56], [0, -56], [0, -96]], shade(stars >= 4 ? '#d9a62a' : S.roof, 24)); poly(c, [[0, -56], [27, -56], [0, -96]], shade(stars >= 4 ? '#d9a62a' : S.roof, -30));
  c.fillStyle = '#e4452f'; c.fillRect(-0.5, -112, 1.5, 16); poly(c, [[1, -112], [15, -108 + Math.sin(t * 3) * 2], [1, -103]], '#e4452f');
  c.restore();
  // pared lateral
  c.save(); c.transform(1, dy / dx, 0, 1, w / 2, 0); c.fillStyle = vgrad(c, -H, 0, shade(S.wall, -40), shade(S.wall, -70)); c.fillRect(0, -H, dx, H); texture(c, 'stone', 0, -H, dx, H, seed + 2, S.wall); c.strokeStyle = 'rgba(0,0,0,.4)'; c.strokeRect(0, -H, dx, H); c.restore();
  // muro frontal con almenas
  c.fillStyle = vgrad(c, -H, 0, shade(S.wall, 14), shade(S.wall, -20)); c.fillRect(-w / 2, -H, w, H); texture(c, 'stone', -w / 2, -H, w, H, seed, S.wall);
  c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1.4; c.strokeRect(-w / 2, -H, w, H);
  for (let x = -w / 2; x < w / 2 - 4; x += 16) { c.fillStyle = shade(S.wall, 6); c.fillRect(x, -H - 9, 10, 10); c.strokeRect(x, -H - 9, 10, 10); }
  // portón
  c.fillStyle = '#3a2a1a'; c.beginPath(); c.moveTo(-14, 0); c.lineTo(-14, -26); c.arc(0, -26, 14, Math.PI, 0); c.lineTo(14, 0); c.closePath(); c.fill(); c.strokeStyle = '#8a6a3a'; c.lineWidth = 2; c.stroke();
  c.strokeStyle = '#6a5a4a'; c.lineWidth = 1; for (let x = -10; x <= 10; x += 5) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, -34); c.stroke(); }
  for (const x of [-w * 0.3, w * 0.3]) { c.fillStyle = '#1c2a3a'; c.fillRect(x - 3, -H * 0.65, 6, 14); c.fillStyle = '#ffe9a8'; if (stars >= 1) c.fillRect(x - 2, -H * 0.65 + 2, 4, 10); }
  // torres de flanco
  for (const sx of [-w / 2 + 2, w / 2 - 2]) {
    const th = H + 38, r = 18;
    c.fillStyle = hgrad(c, sx - r, sx + r, shade(S.wall, 28), shade(S.wall, -54), shade(S.wall, 4)); c.fillRect(sx - r, -th, r * 2, th);
    texture(c, 'stone', sx - r, -th, r * 2, th, seed + (sx > 0 ? 7 : 3), S.wall); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1.3; c.strokeRect(sx - r, -th, r * 2, th);
    win(c, sx - 3, -th + 16, 6, 14, S.trim, false, true); win(c, sx - 3, -th * 0.5, 6, 14, S.trim, false, false);
    const col = stars >= 4 ? '#d9a62a' : S.roof;
    poly(c, [[sx - r - 5, -th], [sx, -th], [sx, -th - 46]], shade(col, 24)); poly(c, [[sx, -th], [sx + r + 5, -th], [sx, -th - 46]], shade(col, -30));
    c.fillStyle = '#e8c04a'; c.beginPath(); c.arc(sx, -th - 47, 2.6, 0, 7); c.fill();
  }
}

/** Obra en curso: se revela según el progreso, con andamios y obreros. */
export function drawSite(c: CanvasRenderingContext2D, kind: Kind, stars: number, prog: number, isUpgrade: boolean, t: number, v = 0, walk = 1) {
  const S = STYLE[kind], w = S.w * (1 + stars * 0.05) + 30, h = S.floors * 36 + S.rh + 60;
  c.save();
  if (!isUpgrade) {
    c.fillStyle = '#b98a58'; c.beginPath(); c.ellipse(0, 0, w * 0.55, 15, 0, 0, 7); c.fill();
    c.save(); c.beginPath(); c.rect(-w, -h * prog, w * 2, h * prog + 20); c.clip(); drawBuilding(c, kind, stars, t, v); c.restore();
  } else drawBuilding(c, kind, stars, t, v);
  c.strokeStyle = '#8a5a2a'; c.lineWidth = 2.5;
  const top = -h * (isUpgrade ? 0.8 : Math.max(0.3, prog));
  for (const x of [-w / 2 + 4, w / 2 - 4]) { c.beginPath(); c.moveTo(x, 2); c.lineTo(x, top); c.stroke(); }
  c.lineWidth = 3; for (let y = -16; y > top; y -= 30) { c.beginPath(); c.moveTo(-w / 2, y); c.lineTo(w / 2, y); c.stroke(); }
  c.lineWidth = 1.5; c.beginPath(); c.moveTo(-w / 2 + 4, 0); c.lineTo(w / 2 - 4, top); c.stroke();
  // material
  c.fillStyle = '#b5532e'; for (let i = 0; i < 6; i++) c.fillRect(w / 2 + 6 + (i % 3) * 8, -3 - Math.floor(i / 3) * 5, 7, 4);
  c.fillStyle = '#c89a5a'; c.fillRect(-w / 2 - 22, -4, 18, 4); c.fillRect(-w / 2 - 20, -8, 18, 4);
  const L = (a: number, b: number) => a + (b - a) * walk;
  const ends: [number, number, number][] = [[-w / 4, -2, 0], [w / 5, -2, 1.7]];
  ends.forEach(([ex, ey, ph], i) => { const sx = (i ? 30 : -30) + (i ? w * 0.4 : -w * 0.4), sy = 54; drawWorker(c, L(sx, ex), L(sy, ey), t, ph, walk >= 1, ex < sx ? -1 : 1); });
  c.restore();
}
/** Obrero pequeño. work = martillando; si no, camina. */
export function drawWorker(c: CanvasRenderingContext2D, x: number, y: number, t: number, ph = 0, work = false, dir = 1) {
  c.save(); c.translate(x, y); c.scale(dir, 1);
  const s = Math.sin(t * (work ? 9 : 7) + ph);
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, 1, 6, 2, 0, 0, 7); c.fill();
  c.strokeStyle = '#33405a'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-1.5, -7); c.lineTo(-1.5 + (work ? 0 : s * 2.2), 0); c.moveTo(1.5, -7); c.lineTo(1.5 - (work ? 0 : s * 2.2), 0); c.stroke();
  c.fillStyle = '#e8892a'; c.fillRect(-3.4, -15, 6.8, 8.5);
  c.fillStyle = '#f2c230'; c.fillRect(-3.4, -12, 6.8, 1.4);
  c.fillStyle = '#f2c07a'; c.beginPath(); c.arc(0, -18, 3, 0, 7); c.fill();
  c.fillStyle = '#f2c230'; c.beginPath(); c.arc(0, -18.6, 3.5, Math.PI, 0); c.fill(); c.fillRect(-4.2, -18.8, 8.4, 1.2);
  c.strokeStyle = '#f2c07a'; c.lineWidth = 2; c.beginPath(); c.moveTo(2, -13); const ang = work ? s * 0.9 - 0.6 : 0.3; c.lineTo(2 + Math.cos(ang) * 6, -13 + Math.sin(ang) * 6); c.stroke();
  if (work) { c.strokeStyle = '#6a4a2a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(2 + Math.cos(ang) * 6, -13 + Math.sin(ang) * 6); c.lineTo(2 + Math.cos(ang) * 11, -13 + Math.sin(ang) * 11 - 2); c.stroke(); c.fillStyle = '#777'; c.fillRect(2 + Math.cos(ang) * 11 - 2, -13 + Math.sin(ang) * 11 - 4, 5, 3); }
  c.restore();
}
export function drawBubble(c: CanvasRenderingContext2D, icon: string, t: number) {
  const b = Math.sin(t * 5) * 2;
  c.save(); c.translate(0, b); c.fillStyle = '#fff'; c.strokeStyle = '#c52a1c'; c.lineWidth = 2.5;
  c.beginPath(); c.arc(0, 0, 16, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-5, 14); c.lineTo(0, 24); c.lineTo(5, 14); c.fillStyle = '#fff'; c.fill(); c.stroke();
  c.font = '18px system-ui'; c.textAlign = 'center'; c.fillStyle = '#000'; c.fillText(icon, 0, 6); c.restore();
}

export function drawForSale(c: CanvasRenderingContext2D, price: string) {
  c.save(); c.fillStyle = lawn(); c.beginPath(); c.ellipse(0, -2, 74, 20, 0, 0, 7); c.fill();
  c.fillStyle = 'rgba(0,0,0,.1)'; for (let i = 0; i < 9; i++) c.fillRect(-60 + i * 14, -10 + (i % 3) * 6, 5, 1.4);
  c.strokeStyle = '#6a4a2a'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(-26, 0); c.lineTo(-26, -58); c.moveTo(26, 0); c.lineTo(26, -58); c.stroke();
  poly(c, [[-40, -80], [40, -80], [40, -44], [-40, -44]], '#f7f4ea', '#6a4a2a', 2);
  c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(-38, -62, 76, 1);
  c.font = 'bold 13px system-ui'; c.textAlign = 'center'; c.fillStyle = '#c52a1c'; c.fillText('SE VENDE', 0, -64);
  c.fillStyle = '#9a1a10'; c.fillText(price, 0, -49);
  c.restore();
}
export function drawEmptyLot(c: CanvasRenderingContext2D) {
  c.fillStyle = lawn(); c.beginPath(); c.ellipse(0, -2, 74, 20, 0, 0, 7); c.fill();
  c.fillStyle = '#a07848'; c.beginPath(); c.ellipse(0, -4, 62, 17, 0, 0, 7); c.fill();
  c.fillStyle = '#b98a58'; c.beginPath(); c.ellipse(0, -6, 52, 12, 0, 0, 7); c.fill();
  const R = rng(5); for (let i = 0; i < 30; i++) { c.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.1)' : 'rgba(255,255,255,.12)'; c.fillRect(-48 + R() * 96, -14 + R() * 16, 3, 1.6); }
  c.strokeStyle = '#6a4a2a'; c.lineWidth = 2; for (const x of [-48, 48]) { c.beginPath(); c.moveTo(x, -4); c.lineTo(x, -22); c.stroke(); c.fillStyle = '#f2c230'; c.fillRect(x - 3, -26, 6, 6); }
  c.strokeStyle = '#f2c230'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-48, -23); c.lineTo(48, -23); c.stroke();
}
export function drawStars(c: CanvasRenderingContext2D, n: number) {
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 17; c.save(); c.translate(x, 0); c.beginPath();
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 3.4 : 8, a = -Math.PI / 2 + k * Math.PI / 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath(); c.fillStyle = vgrad(c, -8, 8, '#ffe27a', '#e8a712'); c.fill(); c.strokeStyle = '#7a5a08'; c.lineWidth = 1.3; c.stroke(); c.restore();
  }
}
export function drawCoin(c: CanvasRenderingContext2D, t: number) {
  const s = 1 + Math.sin(t * 5) * 0.06;
  c.save(); c.scale(s, s);
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(1, 12, 11, 4, 0, 0, 7); c.fill();
  c.fillStyle = '#c8901a'; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill();
  c.fillStyle = vgrad(c, -11, 11, '#ffe27a', '#e0a41c'); c.beginPath(); c.arc(0, -1, 11.5, 0, 7); c.fill();
  c.strokeStyle = '#8a5a08'; c.lineWidth = 1.5; c.stroke();
  c.font = 'bold 14px system-ui'; c.textAlign = 'center'; c.fillStyle = '#8a5a08'; c.fillText('$', 0, 4);
  c.restore();
}

// ---- fondo del paisaje (se pinta una vez por nivel) ----
export const ROW_Y = [190, 400, 610];
export const roadY = (row: number, x: number) => ROW_Y[row] + 48 + Math.sin(x / 150 + row * 1.7) * 14;

const GROUND: Record<Theme, { base: string; spots: string[]; road: string }> = {
  verano: { base: '#74a346', spots: ['rgba(96,140,52,.5)', 'rgba(140,170,70,.45)', 'rgba(190,150,70,.25)'], road: '#4e4e55' },
  lago:   { base: '#6fae58', spots: ['rgba(80,150,70,.5)', 'rgba(150,190,90,.4)', 'rgba(200,190,110,.25)'], road: '#55555c' },
  otono:  { base: '#9a9a48', spots: ['rgba(150,120,50,.5)', 'rgba(190,130,50,.45)', 'rgba(110,100,40,.4)'], road: '#504a48' },
  nieve:  { base: '#e6eef2', spots: ['rgba(190,205,215,.55)', 'rgba(255,255,255,.6)', 'rgba(150,120,90,.35)'], road: '#5a5e66' },
  desierto: { base: '#e0c48a', spots: ['rgba(200,160,90,.5)', 'rgba(240,215,150,.5)', 'rgba(160,110,60,.3)'], road: '#5a5450' },
  costa:  { base: '#8dbd5c', spots: ['rgba(80,160,80,.45)', 'rgba(210,200,120,.4)', 'rgba(150,200,90,.4)'], road: '#58585e' },
};

export function paintBackground(c: CanvasRenderingContext2D, lotRects: { x: number; y: number }[], theme: Theme = THEME) {
  THEME = theme;
  const G = GROUND[theme], R = rng(7 + theme.length * 13);
  c.fillStyle = G.base; c.fillRect(-MARGIN, 0, EXT_W, WORLD_H);
  for (let i = 0; i < 3200; i++) { const g = R(); c.fillStyle = g < 0.4 ? G.spots[0] : g < 0.75 ? G.spots[1] : G.spots[2]; c.beginPath(); c.ellipse(R() * EXT_W - MARGIN, R() * WORLD_H, 2 + R() * 8, 1 + R() * 3, 0, 0, 7); c.fill(); }
  const roadPath = (row: number) => { c.beginPath(); for (let x = -MARGIN; x <= WORLD_W + MARGIN; x += 16) { const y = roadY(row, x); x === -MARGIN ? c.moveTo(x, y) : c.lineTo(x, y); } };
  // lago en el margen derecho
  if (theme === 'lago' || theme === 'costa') {
    c.save(); c.beginPath(); c.moveTo(WORLD_W + 40, -10); for (let y = 0; y <= WORLD_H + 20; y += 20) c.lineTo(WORLD_W + 40 + Math.sin(y / 60) * 40 + (y > 300 ? 20 : 0), y); c.lineTo(WORLD_W + MARGIN, WORLD_H + 20); c.lineTo(WORLD_W + MARGIN, -10); c.closePath();
    c.fillStyle = theme === 'costa' ? '#f0e2b0' : '#d8cfa0'; c.fill(); c.translate(26, 0); c.fillStyle = theme === 'costa' ? vgrad(c, 0, WORLD_H, '#5fe0d8', '#1f8fc0') : vgrad(c, 0, WORLD_H, '#6fc2e8', '#2f86c0'); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; for (let i = 0; i < 60; i++) { const x = WORLD_W + 90 + R() * 330, y = R() * WORLD_H; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8, y - 3, x + 16, y); c.stroke(); }
    c.restore();
  }
  for (let row = 0; row < 3; row++) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    roadPath(row); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 50; c.translate(0, 3); c.stroke(); c.translate(0, -3);
    roadPath(row); c.strokeStyle = theme === 'nieve' ? '#c8d0d8' : '#9b9ba0'; c.lineWidth = 48; c.stroke();
    roadPath(row); c.strokeStyle = G.road; c.lineWidth = 40; c.stroke();
    if (theme === 'nieve') { roadPath(row); c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 6; c.stroke(); }
    roadPath(row); c.strokeStyle = '#e8c23a'; c.lineWidth = 2.5; c.setLineDash([16, 12]); c.stroke(); c.setLineDash([]);
  }
  const waterX = WORLD_W + 40;
  const blocked = (x: number, y: number) => {
    for (let row = 0; row < 3; row++) if (Math.abs(y - roadY(row, x)) < 34) return true;
    if ((theme === 'lago' || theme === 'costa') && x > waterX - 30) return true;
    return lotRects.some(r => Math.abs(x - r.x) < 92 && y > r.y - 120 && y < r.y + 26);
  };
  const trees: { x: number; y: number; k: number }[] = [];
  for (let i = 0; i < 1600 && trees.length < 320; i++) { const x = R() * EXT_W - MARGIN, y = 20 + R() * (WORLD_H - 10); if (!blocked(x, y)) trees.push({ x, y, k: Math.floor(R() * 4) }); }
  trees.sort((a, b) => a.y - b.y);
  for (const tr of trees) tree(c, tr.x, tr.y, tr.k, theme);
  for (let i = 0; i < 260; i++) { const x = R() * EXT_W - MARGIN, y = R() * WORLD_H; if (blocked(x, y)) continue; const cols = theme === 'otono' ? ['#c47a2a', '#a8501f'] : theme === 'nieve' ? ['#9dbfa8', '#e6eef2'] : theme === 'desierto' ? ['#9a8a3a', '#c4a060'] : ['#3f8a34', '#b8782a']; c.fillStyle = cols[R() < 0.6 ? 0 : 1]; c.beginPath(); c.ellipse(x, y, 7, 5, 0, 0, 7); c.fill(); }
  if (theme === 'nieve' || theme === 'desierto') { for (let i = 0; i < 60; i++) { const x = R() * EXT_W - MARGIN, y = R() * WORLD_H; if (blocked(x, y)) continue; c.fillStyle = theme === 'desierto' ? '#a8845a' : '#8c929c'; c.beginPath(); c.ellipse(x, y, 9, 6, 0, 0, 7); c.fill(); c.fillStyle = theme === 'desierto' ? '#c8a478' : '#f4f8ff'; c.beginPath(); c.ellipse(x, y - 2, 8, 3.5, 0, 0, 7); c.fill(); } }
}
function tree(c: CanvasRenderingContext2D, x: number, y: number, k: number, theme: Theme) {
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x + 4, y + 2, 12, 5, 0, 0, 7); c.fill();
  if (theme === 'desierto') {
    if (k < 2) { // cactus
      c.fillStyle = '#3f8a4a'; c.strokeStyle = '#1f4a2a'; c.lineWidth = 1;
      const rr = (px: number, py: number, w: number, h: number) => { c.beginPath(); c.roundRect(px, py, w, h, w / 2); c.fill(); c.stroke(); };
      rr(x - 4, y - 30, 8, 32); rr(x - 12, y - 20, 6, 14); rr(x - 12, y - 8 - 12, 6, 6); rr(x + 6, y - 24, 6, 14);
      c.fillStyle = '#e8a0b0'; c.beginPath(); c.arc(x, y - 31, 2.4, 0, 7); c.fill();
    } else { c.fillStyle = '#a8844a'; c.beginPath(); c.ellipse(x, y - 3, 10, 6, 0, 0, 7); c.fill(); c.strokeStyle = '#7a5a2a'; c.lineWidth = 1.2; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * 3, y - 2); c.lineTo(x + i * 4, y - 12); c.stroke(); } }
    return;
  }
  if (theme === 'costa' && k < 2) { // palmera
    c.strokeStyle = '#8a6a3a'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y + 1); c.quadraticCurveTo(x + 6, y - 18, x + 2, y - 34); c.stroke();
    c.fillStyle = '#3f9a4a'; c.strokeStyle = '#1f5a2a'; c.lineWidth = 1;
    for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.55; c.beginPath(); c.moveTo(x + 2, y - 34); c.quadraticCurveTo(x + 2 + Math.cos(a) * 14, y - 34 + Math.sin(a) * 14 - 4, x + 2 + Math.cos(a) * 24, y - 34 + Math.sin(a) * 20 + 8); c.quadraticCurveTo(x + 2 + Math.cos(a) * 14, y - 34 + Math.sin(a) * 10 + 2, x + 2, y - 34); c.fill(); c.stroke(); }
    c.fillStyle = '#6a4a22'; c.beginPath(); c.arc(x + 1, y - 33, 2.2, 0, 7); c.fill(); c.beginPath(); c.arc(x + 4, y - 32, 2.2, 0, 7); c.fill();
    return;
  }
  if (k < 2) {
    c.fillStyle = '#5a3a1e'; c.fillRect(x - 2, y - 8, 4, 10);
    for (let i = 0; i < 3; i++) { const yy = y - 6 - i * 11, ww = 15 - i * 3.5; poly(c, [[x - ww, yy], [x + ww, yy], [x, yy - 20]], i % 2 ? '#2f6a3a' : '#256030', 'rgba(0,0,0,.35)', 1); if (theme === 'nieve') poly(c, [[x - ww * 0.62, yy - 8], [x + ww * 0.62, yy - 8], [x, yy - 20]], '#f4f8ff', ''); }
  } else {
    c.fillStyle = '#5a3a1e'; c.fillRect(x - 2, y - 12, 4, 14);
    if (theme === 'nieve') { c.strokeStyle = '#5a3a1e'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y - 12); c.lineTo(x - 9, y - 26); c.moveTo(x, y - 16); c.lineTo(x + 9, y - 28); c.moveTo(x, y - 20); c.lineTo(x, y - 34); c.stroke(); return; }
    const col = k === 2 || theme === 'otono' ? (theme === 'otono' && k === 3 ? ['#e0a02a', '#c47a1f'] : ['#d9822b', '#c4601f']) : ['#4f9a3a', '#3b7f2c'];
    c.fillStyle = col[1]; c.beginPath(); c.arc(x + 2, y - 20, 14, 0, 7); c.fill();
    c.fillStyle = col[0]; c.beginPath(); c.arc(x - 3, y - 24, 12, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(x - 7, y - 28, 5, 0, 7); c.fill();
  }
}

/** Partículas ambientales sin estado (función del tiempo): nieve, hojas, aves, polvo. */
export function drawAmbient(c: CanvasRenderingContext2D, t: number, theme: Theme) {
  const span = EXT_W;
  c.save();
  if (theme === 'nieve') {
    c.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 90; i++) { const sp = 18 + (i * 37 % 25), x = ((i * 97.3 + Math.sin(t * 0.6 + i) * 18 + t * 6) % span) - MARGIN, y = (i * 53.7 + t * sp) % (WORLD_H + 20) - 10; c.beginPath(); c.arc(x, y, 1.4 + (i % 3) * 0.7, 0, 7); c.fill(); }
  } else if (theme === 'otono') {
    for (let i = 0; i < 40; i++) { const x = ((i * 131.7 + t * 14 + Math.sin(t + i) * 22) % span) - MARGIN, y = (i * 61.3 + t * (22 + i % 9)) % (WORLD_H + 20) - 10; c.save(); c.translate(x, y); c.rotate(t * 1.5 + i); c.fillStyle = ['#d9822b', '#c4601f', '#e0a02a'][i % 3]; c.beginPath(); c.ellipse(0, 0, 4, 2.2, 0, 0, 7); c.fill(); c.restore(); }
  } else if (theme === 'desierto') {
    c.fillStyle = 'rgba(230,200,140,.5)';
    for (let i = 0; i < 30; i++) { const x = ((i * 113.1 + t * 40) % span) - MARGIN, y = 120 + (i * 71.9) % (WORLD_H - 140) + Math.sin(t * 2 + i) * 4; c.beginPath(); c.ellipse(x, y, 5 + i % 4, 1.2, 0, 0, 7); c.fill(); }
  } else {
    c.strokeStyle = theme === 'lago' || theme === 'costa' ? '#f4f4f4' : '#2a2a2a'; c.lineWidth = 1.8; c.lineCap = 'round';
    for (let i = 0; i < 4; i++) { const x = ((i * 410 + t * (30 + i * 6)) % (span + 200)) - MARGIN - 100, y = 40 + (i * 57) % 160 + Math.sin(t * 0.7 + i) * 12, f = Math.sin(t * 7 + i * 2) * 4; c.beginPath(); c.moveTo(x - 7, y - f); c.quadraticCurveTo(x - 3, y - 4 - f * 0.3, x, y); c.quadraticCurveTo(x + 3, y - 4 - f * 0.3, x + 7, y - f); c.stroke(); }
  }
  c.restore();
}

function drawPark(c: CanvasRenderingContext2D, t: number, v: number) {
  const g = THEME === 'nieve' ? '#e8f0f2' : THEME === 'otono' ? '#9fa84a' : THEME === 'desierto' ? '#c9c07a' : '#74b84a';
  c.save();
  c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(4, 6, 92, 28, 0, 0, 7); c.fill();
  c.fillStyle = g; c.beginPath(); c.ellipse(0, 2, 88, 25, 0, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.ellipse(-10, -4, 60, 14, 0, 0, 7); c.fill();
  // senderos
  c.strokeStyle = '#dac9a2'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(-80, 6); c.quadraticCurveTo(0, -14, 80, 6); c.stroke();
  c.beginPath(); c.moveTo(0, 22); c.quadraticCurveTo(4, 10, 2, -6); c.stroke();
  // estanque
  c.fillStyle = '#9fb8c8'; c.beginPath(); c.ellipse(-38, -2, 22, 8, 0, 0, 7); c.fill(); c.fillStyle = '#5fb4e0'; c.beginPath(); c.ellipse(-38, -3, 19, 6, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; c.beginPath(); c.ellipse(-38 + Math.sin(t) * 5, -3, 4 + (t * 3) % 6, 1.6 + ((t * 3) % 6) / 4, 0, 0, 7); c.stroke();
  // banco
  c.fillStyle = '#7a5528'; c.fillRect(22, -4, 20, 3); c.fillRect(22, -10, 20, 2.4); c.fillRect(23, -2, 2, 5); c.fillRect(39, -2, 2, 5);
  // columpios
  c.strokeStyle = '#6a4a2a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(48, 4); c.lineTo(54, -30); c.lineTo(78, -30); c.lineTo(72, 4); c.moveTo(54, -30); c.lineTo(48, 4); c.stroke();
  for (const sx of [58, 69]) { const sw = Math.sin(t * 2.2 + sx) * 6; c.strokeStyle = '#444'; c.lineWidth = 1; c.beginPath(); c.moveTo(sx, -30); c.lineTo(sx + sw, -9); c.stroke(); c.fillStyle = '#e4452f'; c.fillRect(sx + sw - 4, -9, 8, 2.4); }
  // árboles y flores
  const trees: [number, number, number][] = [[-70, -12, 0], [-52, -26, 1], [30, -30, 0], [8, -22, 1], [-18, -30, 0]];
  for (const [x, y, k] of trees) {
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(x + 3, y + 3, 10, 4, 0, 0, 7); c.fill();
    c.fillStyle = '#5a3a1e'; c.fillRect(x - 2, y - 14, 4, 16);
    if (k) { for (let i = 0; i < 3; i++) { const yy = y - 10 - i * 10, ww = 14 - i * 3; c.fillStyle = i % 2 ? '#2f6a3a' : '#256030'; c.beginPath(); c.moveTo(x - ww, yy); c.lineTo(x + ww, yy); c.lineTo(x, yy - 18); c.closePath(); c.fill(); } }
    else { c.fillStyle = THEME === 'otono' ? '#c4601f' : '#3b7f2c'; c.beginPath(); c.arc(x + 2, y - 22, 13, 0, 7); c.fill(); c.fillStyle = THEME === 'otono' ? '#d9822b' : '#4f9a3a'; c.beginPath(); c.arc(x - 3, y - 26, 11, 0, 7); c.fill(); }
  }
  const R = rng(v + 11); for (let i = 0; i < 16; i++) { c.fillStyle = ['#e4452f', '#f7c928', '#f08ab0', '#fff'][i % 4]; c.beginPath(); c.arc(-80 + R() * 160, 8 + R() * 10, 1.8, 0, 7); c.fill(); }
  c.restore();
}

function drawFountain(c: CanvasRenderingContext2D, t: number, v: number) {
  c.save();
  c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(4, 8, 90, 28, 0, 0, 7); c.fill();
  c.fillStyle = THEME === 'nieve' ? '#dfe6ea' : '#cfc7b4'; c.beginPath(); c.ellipse(0, 3, 86, 25, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; for (let r = 18; r < 86; r += 14) { c.beginPath(); c.ellipse(0, 3, r, r * 0.29, 0, 0, 7); c.stroke(); }
  for (let k = 0; k < 12; k++) { const an = k * Math.PI / 6; c.beginPath(); c.moveTo(Math.cos(an) * 16, 3 + Math.sin(an) * 5); c.lineTo(Math.cos(an) * 86, 3 + Math.sin(an) * 25); c.stroke(); }
  // cuenco
  c.fillStyle = '#a8a39a'; c.beginPath(); c.ellipse(0, 6, 40, 13, 0, 0, 7); c.fill();
  c.fillStyle = '#d8d3c8'; c.beginPath(); c.ellipse(0, 3, 40, 12, 0, 0, 7); c.fill();
  c.fillStyle = '#58b8e8'; c.beginPath(); c.ellipse(0, 2, 35, 9.5, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; for (let i = 0; i < 3; i++) { const r = ((t * 14 + i * 11) % 33); c.beginPath(); c.ellipse(0, 2, r, r * 0.27, 0, 0, 7); c.stroke(); }
  // pedestal y chorros
  c.fillStyle = '#bdb8ac'; c.fillRect(-5, -26, 10, 28); c.fillStyle = '#d8d3c8'; c.beginPath(); c.ellipse(0, -26, 12, 4, 0, 0, 7); c.fill(); c.fillRect(-3, -42, 6, 18); c.beginPath(); c.ellipse(0, -42, 8, 3, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgba(190,235,255,.95)'; c.lineWidth = 1.6; c.lineCap = 'round';
  for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4, ph = (t * 1.3 + i * 0.12) % 1, rr = 30; c.beginPath(); for (let s = 0; s <= 10; s++) { const u = s / 10, x = Math.cos(an) * rr * u, y = -44 + (u * (1 - u)) * -38 * (0.8 + 0.2 * Math.sin(t * 4 + i)) + u * 40 + Math.sin(an) * rr * 0.29 * u; s ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); void ph; }
  c.beginPath(); c.moveTo(0, -42); c.lineTo(0, -62 - Math.sin(t * 5) * 3); c.stroke();
  c.fillStyle = 'rgba(190,235,255,.9)'; for (let i = 0; i < 6; i++) { const u = (t * 1.6 + i / 6) % 1; c.beginPath(); c.arc(Math.cos(i * 1.05) * 12 * u, -62 + u * 62 - Math.sin(u * Math.PI) * 6, 1.6, 0, 7); c.fill(); }
  // bancos, farolas y arriates
  for (const sx of [-72, 72]) { c.fillStyle = '#7a5528'; c.fillRect(sx - 10, 4, 20, 3); c.fillRect(sx - 10, -2, 20, 2.4); c.fillRect(sx - 9, 6, 2, 5); c.fillRect(sx + 7, 6, 2, 5); }
  for (const sx of [-54, 54]) { c.strokeStyle = '#333'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(sx, 10); c.lineTo(sx, -32); c.stroke(); c.fillStyle = NIGHT > 0.45 ? '#ffe9a8' : '#f6ecc0'; c.beginPath(); c.arc(sx, -35, 5, 0, 7); c.fill(); c.strokeStyle = '#333'; c.lineWidth = 1; c.stroke(); if (NIGHT > 0.45) { c.fillStyle = 'rgba(255,233,168,.25)'; c.beginPath(); c.arc(sx, -35, 18, 0, 7); c.fill(); } }
  const R = rng(v + 3); for (let i = 0; i < 22; i++) { c.fillStyle = ['#e4452f', '#f7c928', '#f08ab0', '#fff'][i % 4]; c.beginPath(); c.arc(-82 + R() * 164, 12 + R() * 8, 2, 0, 7); c.fill(); }
  c.restore();
}
