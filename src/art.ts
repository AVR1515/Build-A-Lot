// Arte procedural original: casas, edificios, terreno. Vista 3/4 (frente + lateral derecho).
export type Kind = 'cabana' | 'rancho' | 'colonial' | 'tudor' | 'mansion' | 'taller' | 'aserradero' | 'banco';
export const WORLD_W = 1024, WORLD_H = 700, MARGIN = 420;
const EXT_W = WORLD_W + 2 * MARGIN;

interface Style { floors: number; w: number; wall: string; roof: string; trim: string; door: string; rh: number; beams?: boolean; columns?: boolean; tower?: boolean; brick?: boolean }
export const STYLE: Record<Kind, Style> = {
  cabana:     { floors: 1, w: 84,  wall: '#f1dfae', roof: '#3f6db3', trim: '#fff7e0', door: '#7a3b22', rh: 26 },
  rancho:     { floors: 1, w: 118, wall: '#b8553d', roof: '#3a3a42', trim: '#f4ead0', door: '#4a2c1a', rh: 24, brick: true },
  colonial:   { floors: 2, w: 108, wall: '#f4f1e6', roof: '#2d2f36', trim: '#ffffff', door: '#26407a', rh: 30, columns: true },
  tudor:      { floors: 2, w: 118, wall: '#eadfc2', roof: '#4a3a33', trim: '#5a3a24', door: '#3a2414', rh: 36, beams: true },
  mansion:    { floors: 3, w: 128, wall: '#d9c58f', roof: '#2f5fa8', trim: '#fff6dc', door: '#5a1e2a', rh: 34, columns: true, tower: true },
  taller:     { floors: 1, w: 150, wall: '#b9bec6', roof: '#2f6fb5', trim: '#e9edf2', door: '#555a62', rh: 12 },
  aserradero: { floors: 1, w: 120, wall: '#a8362c', roof: '#6b5a4a', trim: '#f2e8d8', door: '#e8dcc4', rh: 28 },
  banco:      { floors: 2, w: 132, wall: '#efe2b4', roof: '#2f6fb5', trim: '#fff8e0', door: '#3a2a14', rh: 14, columns: true },
};
export const isHouse = (k: Kind) => ['cabana', 'rancho', 'colonial', 'tudor', 'mansion'].includes(k);

export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function poly(c: CanvasRenderingContext2D, pts: number[][], fill: string | CanvasGradient, stroke = 'rgba(0,0,0,.45)', lw = 1.2) {
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
  c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
}
function vgrad(c: CanvasRenderingContext2D, y0: number, y1: number, a: string, b: string) {
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g;
}
function win(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, trim: string, shutters: boolean) {
  if (shutters) { c.fillStyle = '#3d6b4a'; c.fillRect(x - 5, y, 4, h); c.fillRect(x + w + 1, y, 4, h); }
  c.fillStyle = trim; c.fillRect(x - 1.5, y - 1.5, w + 3, h + 3);
  c.fillStyle = vgrad(c, y, y + h, '#bfe6f7', '#5a8fb0'); c.fillRect(x, y, w, h);
  c.fillStyle = trim; c.fillRect(x + w / 2 - 0.7, y, 1.4, h); c.fillRect(x, y + h / 2 - 0.7, w, 1.4);
  c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + 1, y + 1, w / 2 - 2, h / 2 - 2);
}

/** Dibuja un edificio con la base centrada en (0,0). */
export function drawBuilding(c: CanvasRenderingContext2D, kind: Kind, stars: number, t = 0) {
  const S = STYLE[kind], sc = 1 + stars * 0.05, w = S.w * sc, fh = 36 * sc, H = S.floors * fh;
  const dx = w * 0.36, dy = -w * 0.15, o = 6, rh = S.rh * sc, yT = -H;
  const house = isHouse(kind);
  c.save();
  // sombra
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(dx * 0.55, dy * 0.4 + 4, w * 0.72, 12, 0, 0, 7); c.fill();
  // cimientos
  c.fillStyle = '#8d8d92'; c.fillRect(-w / 2 - 2, -5, w + 4, 6);
  poly(c, [[w / 2 + 2, -5], [w / 2 + dx + 2, dy - 5], [w / 2 + dx + 2, dy + 1], [w / 2 + 2, 1]], '#6f6f75', '');
  // torre (detrás de la fachada)
  if (S.tower || stars >= 4 && house) drawTower(c, -w / 2 - 6, H, kind, stars, S);
  // pared lateral
  c.save(); c.transform(1, dy / dx, 0, 1, w / 2, 0);
  c.fillStyle = vgrad(c, -H, 0, shade(S.wall, -38), shade(S.wall, -62)); c.fillRect(0, -H, dx, H);
  c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1.2; c.strokeRect(0, -H, dx, H);
  for (let f = 0; f < S.floors; f++) for (let i = 0; i < Math.max(1, Math.round(dx / 34)); i++) {
    if (kind === 'taller') break;
    win(c, 8 + i * 30, -H + f * fh + fh * 0.22, 14, fh * 0.46, shade(S.trim, -40), false);
  }
  c.restore();
  // pared frontal
  c.fillStyle = vgrad(c, -H, 0, shade(S.wall, 14), shade(S.wall, -14)); c.fillRect(-w / 2, -H, w, H);
  if (S.brick) { c.strokeStyle = 'rgba(60,20,10,.28)'; c.lineWidth = 1; for (let y = -H + 6; y < 0; y += 6) { c.beginPath(); c.moveTo(-w / 2, y); c.lineTo(w / 2, y); c.stroke(); } }
  c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1.4; c.strokeRect(-w / 2, -H, w, H);
  if (S.beams) { c.strokeStyle = S.trim; c.lineWidth = 3; for (let f = 0; f < S.floors; f++) { const y = -H + f * fh; c.beginPath(); c.moveTo(-w / 2, y); c.lineTo(w / 2, y); c.stroke(); for (let x = -w / 2; x <= w / 2; x += w / 4) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w / 8, y + fh); c.stroke(); } } }
  // ventanas y puerta
  const doorX = kind === 'taller' || kind === 'aserradero' ? w / 2 - 28 : -6;
  if (kind === 'taller') {
    for (let i = 0; i < 2; i++) { const x = -w / 2 + 12 + i * 52; c.fillStyle = '#e3e7ec'; c.fillRect(x, -fh * 0.78, 44, fh * 0.78); c.strokeStyle = '#8b919a'; c.lineWidth = 1; for (let y = -fh * 0.78; y < 0; y += 5) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 44, y); c.stroke(); } c.strokeRect(x, -fh * 0.78, 44, fh * 0.78); }
    c.fillStyle = '#f2c230'; for (let x = -w / 2; x < w / 2; x += 14) c.fillRect(x, -4, 7, 4);
  } else if (kind === 'aserradero') {
    c.fillStyle = S.door; c.fillRect(-26, -fh * 0.8, 52, fh * 0.8); c.strokeStyle = '#a8362c'; c.lineWidth = 2; c.strokeRect(-26, -fh * 0.8, 52, fh * 0.8);
    c.beginPath(); c.moveTo(-26, -fh * 0.8); c.lineTo(26, 0); c.moveTo(26, -fh * 0.8); c.lineTo(-26, 0); c.stroke();
    for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#c89a5a' : '#b4844a'; c.beginPath(); c.ellipse(w / 2 + 12 + (i % 3) * 11, -6 - Math.floor(i / 3) * 10 + dy * 0.5, 6, 6, 0, 0, 7); c.fill(); c.strokeStyle = '#6a4a22'; c.stroke(); }
  } else {
    const n = Math.max(2, Math.round(w / 30));
    for (let f = 0; f < S.floors; f++) for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + 0.5) * (w / n) - 6;
      if (f === S.floors - 1 && Math.abs(x - doorX) < 16 && kind !== 'banco') continue;
      win(c, x, -H + f * fh + fh * 0.2, 12, fh * 0.5, S.trim, stars >= 1 && house);
    }
    // puerta
    c.fillStyle = S.trim; c.fillRect(doorX - 12, -fh * 0.84 - 2, 24, fh * 0.84 + 2);
    c.fillStyle = S.door; c.fillRect(doorX - 9, -fh * 0.84, 18, fh * 0.84);
    c.fillStyle = '#e8c04a'; c.beginPath(); c.arc(doorX + 5, -fh * 0.4, 1.6, 0, 7); c.fill();
    c.fillStyle = '#b8b8bc'; c.fillRect(doorX - 14, -2, 28, 3);
  }
  if (S.columns || stars >= 3 && house) { // pórtico
    c.fillStyle = S.trim; poly(c, [[-26, -fh * 0.98], [26, -fh * 0.98], [0, -fh * 1.28]], S.trim);
    for (const x of [-22, 22]) { c.fillRect(x - 2.5, -fh * 0.98, 5, fh * 0.98); c.strokeStyle = 'rgba(0,0,0,.35)'; c.strokeRect(x - 2.5, -fh * 0.98, 5, fh * 0.98); }
  }
  // gablete lateral
  poly(c, [[w / 2, yT], [w / 2 + dx, yT + dy], [w / 2 + dx / 2, yT + dy / 2 - rh]], shade(S.wall, -50));
  // tejado frontal
  const rg = vgrad(c, yT + dy / 2 - rh, yT + 4, shade(S.roof, 26), shade(S.roof, -22));
  poly(c, [[-w / 2 - o, yT + 5], [w / 2 + o, yT + 5], [w / 2 + o + dx / 2, yT + dy / 2 - rh], [-w / 2 - o + dx / 2, yT + dy / 2 - rh]], rg);
  c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 1;
  for (let k = 1; k < 6; k++) { const u = k / 6; c.beginPath(); c.moveTo(-w / 2 - o + (dx / 2) * u, yT + 5 + (dy / 2 - rh - 5) * u); c.lineTo(w / 2 + o + (dx / 2) * u, yT + 5 + (dy / 2 - rh - 5) * u); c.stroke(); }
  // tejado lateral (alero visible)
  poly(c, [[w / 2 + o, yT + 5], [w / 2 + o + dx / 2, yT + dy / 2 - rh], [w / 2 + dx + o, yT + dy + 5]], shade(S.roof, -45), 'rgba(0,0,0,.4)');
  // buhardilla, chimenea
  if (house && stars >= 2) { const dxm = -w * 0.22, dym = yT - rh * 0.35; poly(c, [[dxm - 9, dym + 8], [dxm + 9, dym + 8], [dxm + 9, dym - 4], [dxm - 9, dym - 4]], S.wall); poly(c, [[dxm - 12, dym - 3], [dxm + 12, dym - 3], [dxm, dym - 15]], shade(S.roof, -10)); c.fillStyle = '#9fd0ea'; c.fillRect(dxm - 5, dym - 2, 10, 8); }
  if (stars >= 3 || kind === 'tudor' || kind === 'rancho') { const cx = w * 0.28; poly(c, [[cx - 6, yT - rh * 0.1], [cx + 6, yT - rh * 0.1], [cx + 6, yT - rh - 9], [cx - 6, yT - rh - 9]], '#9a4a3a'); c.fillStyle = '#4a2a22'; c.fillRect(cx - 7, yT - rh - 11, 14, 3); }
  if (kind === 'banco') { // letrero $$$
    poly(c, [[-w / 2 + 14, yT - 4], [w / 2 - 14, yT - 4], [w / 2 - 14, yT - 24], [-w / 2 + 14, yT - 24]], '#2c4a2a', '#e8c04a', 1.5);
    c.font = 'bold 17px system-ui'; c.textAlign = 'center'; c.fillStyle = '#7cff7c'; c.strokeStyle = '#0a2a0a'; c.lineWidth = 3; c.strokeText('$$$', 0, yT - 8); c.fillText('$$$', 0, yT - 8);
  }
  if (kind === 'taller') { c.font = 'bold 9px system-ui'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('TALLER', 0, yT + 16); }
  // barra de mejora
  if (house && stars >= 4) { c.fillStyle = '#e8c04a'; c.fillRect(-1, yT - rh - 30, 2, 16); poly(c, [[1, yT - rh - 30], [14, yT - rh - 26 + Math.sin(t * 3) * 1.5], [1, yT - rh - 22]], '#e4452f'); }
  c.restore();
}
function drawTower(c: CanvasRenderingContext2D, x: number, H: number, kind: Kind, stars: number, S: Style) {
  const r = 15, th = H + 22;
  c.fillStyle = vgrad(c, -th, 0, shade(S.wall, 10), shade(S.wall, -40)); c.fillRect(x - r, -th, r * 2, th);
  c.strokeStyle = 'rgba(0,0,0,.45)'; c.strokeRect(x - r, -th, r * 2, th);
  win(c, x - 4, -th + 14, 8, 14, S.trim, false); win(c, x - 4, -th * 0.5, 8, 14, S.trim, false);
  const gold = stars >= 4;
  poly(c, [[x - r - 4, -th], [x + r + 4, -th], [x, -th - 34]], gold ? '#d9a62a' : shade(S.roof, 0));
}

/** Casa en obra: se revela según el progreso, con andamios. */
export function drawSite(c: CanvasRenderingContext2D, kind: Kind, stars: number, prog: number, isUpgrade: boolean, t: number) {
  const S = STYLE[kind], w = S.w * (1 + stars * 0.05) + 30, h = S.floors * 36 + S.rh + 50;
  c.save();
  if (!isUpgrade) {
    c.fillStyle = '#b98a58'; c.beginPath(); c.ellipse(0, 0, w * 0.5, 14, 0, 0, 7); c.fill();
    c.save(); c.beginPath(); c.rect(-w, -h * prog, w * 2, h * prog + 20); c.clip(); drawBuilding(c, kind, stars, t); c.restore();
  } else drawBuilding(c, kind, stars, t);
  // andamio
  c.strokeStyle = '#8a5a2a'; c.lineWidth = 2.5;
  const top = -h * (isUpgrade ? 0.8 : Math.max(0.3, prog)) ;
  for (const x of [-w / 2 + 4, w / 2 - 4]) { c.beginPath(); c.moveTo(x, 2); c.lineTo(x, top); c.stroke(); }
  c.lineWidth = 3; for (let y = -16; y > top; y -= 30) { c.beginPath(); c.moveTo(-w / 2, y); c.lineTo(w / 2, y); c.stroke(); }
  // obrero
  const wx = -w / 4 + Math.sin(t * 2) * w * 0.15;
  c.fillStyle = '#2c5fbf'; c.fillRect(wx - 3, -14, 6, 10); c.fillStyle = '#f2c07a'; c.beginPath(); c.arc(wx, -17, 3.2, 0, 7); c.fill();
  c.fillStyle = '#f2c230'; c.beginPath(); c.arc(wx, -18, 3.6, Math.PI, 0); c.fill();
  c.restore();
}

export function drawForSale(c: CanvasRenderingContext2D, price: string) {
  c.save(); c.strokeStyle = '#6a4a2a'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(-26, 0); c.lineTo(-26, -58); c.moveTo(26, 0); c.lineTo(26, -58); c.moveTo(-26, -58); c.lineTo(-26, -66); c.stroke();
  poly(c, [[-40, -80], [40, -80], [40, -44], [-40, -44]], '#f7f4ea', '#6a4a2a', 2);
  c.font = 'bold 13px system-ui'; c.textAlign = 'center'; c.fillStyle = '#c52a1c'; c.fillText('SE VENDE', 0, -64);
  c.font = 'bold 13px system-ui'; c.fillStyle = '#9a1a10'; c.fillText(price, 0, -49);
  c.restore();
}
export function drawEmptyLot(c: CanvasRenderingContext2D) {
  c.fillStyle = '#a07848'; c.beginPath(); c.ellipse(0, -4, 62, 17, 0, 0, 7); c.fill();
  c.fillStyle = '#b98a58'; c.beginPath(); c.ellipse(0, -6, 52, 12, 0, 0, 7); c.fill();
  c.strokeStyle = '#6a4a2a'; c.lineWidth = 2; for (const x of [-48, 48]) { c.beginPath(); c.moveTo(x, -4); c.lineTo(x, -22); c.stroke(); c.fillStyle = '#f2c230'; c.fillRect(x - 3, -26, 6, 6); }
}
export function drawStars(c: CanvasRenderingContext2D, n: number) {
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 17; c.save(); c.translate(x, 0); c.beginPath();
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 3.4 : 8, a = -Math.PI / 2 + k * Math.PI / 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath(); c.fillStyle = '#f7c928'; c.fill(); c.strokeStyle = '#7a5a08'; c.lineWidth = 1.3; c.stroke(); c.restore();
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

// ---- fondo del paisaje (se pinta una vez) ----
function rng(seed: number) { let s = seed; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export const ROW_Y = [190, 400, 610];
export const roadY = (row: number, x: number) => ROW_Y[row] + 48 + Math.sin(x / 150 + row * 1.7) * 14;

export function paintBackground(c: CanvasRenderingContext2D, lotRects: { x: number; y: number }[]) {
  const R = rng(7);
  c.fillStyle = '#74a346'; c.fillRect(-MARGIN, 0, EXT_W, WORLD_H);
  for (let i = 0; i < 2600; i++) { const g = R(); c.fillStyle = g < 0.5 ? 'rgba(96,140,52,.5)' : g < 0.8 ? 'rgba(140,170,70,.45)' : 'rgba(190,130,60,.35)'; c.beginPath(); c.ellipse(R() * EXT_W - MARGIN, R() * WORLD_H, 2 + R() * 7, 1 + R() * 3, 0, 0, 7); c.fill(); }
  // caminos
  for (let row = 0; row < 3; row++) {
    const path = () => { c.beginPath(); for (let x = -MARGIN; x <= WORLD_W + MARGIN; x += 16) { const y = roadY(row, x); x === -MARGIN ? c.moveTo(x, y) : c.lineTo(x, y); } };
    c.lineCap = 'round'; c.lineJoin = 'round';
    path(); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 50; c.translate(0, 3); c.stroke(); c.translate(0, -3);
    path(); c.strokeStyle = '#9b9ba0'; c.lineWidth = 48; c.stroke();
    path(); c.strokeStyle = '#4e4e55'; c.lineWidth = 40; c.stroke();
    path(); c.strokeStyle = '#e8c23a'; c.lineWidth = 2.5; c.setLineDash([16, 12]); c.stroke(); c.setLineDash([]);
  }
  // árboles en huecos
  const blocked = (x: number, y: number) => {
    for (let row = 0; row < 3; row++) if (Math.abs(y - roadY(row, x)) < 34) return true;
    return lotRects.some(r => Math.abs(x - r.x) < 92 && y > r.y - 120 && y < r.y + 26);
  };
  const trees: { x: number; y: number; k: number }[] = [];
  for (let i = 0; i < 1500 && trees.length < 320; i++) {
    const x = R() * EXT_W - MARGIN, y = 20 + R() * (WORLD_H - 10); if (!blocked(x, y)) trees.push({ x, y, k: Math.floor(R() * 4) });
  }
  trees.sort((a, b) => a.y - b.y);
  for (const t of trees) {
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(t.x + 4, t.y + 2, 12, 5, 0, 0, 7); c.fill();
    if (t.k < 2) { // pino
      c.fillStyle = '#5a3a1e'; c.fillRect(t.x - 2, t.y - 8, 4, 10);
      for (let i = 0; i < 3; i++) { const yy = t.y - 6 - i * 11, ww = 15 - i * 3.5; poly(c, [[t.x - ww, yy], [t.x + ww, yy], [t.x, yy - 20]], i % 2 ? '#2f6a3a' : '#256030', 'rgba(0,0,0,.35)', 1); }
    } else { // frondoso
      c.fillStyle = '#5a3a1e'; c.fillRect(t.x - 2, t.y - 12, 4, 14);
      const col = t.k === 2 ? ['#d9822b', '#c4601f'] : ['#4f9a3a', '#3b7f2c'];
      c.fillStyle = col[1]; c.beginPath(); c.arc(t.x + 2, t.y - 20, 14, 0, 7); c.fill();
      c.fillStyle = col[0]; c.beginPath(); c.arc(t.x - 3, t.y - 24, 12, 0, 7); c.fill();
    }
  }
  // arbustos
  for (let i = 0; i < 260; i++) { const x = R() * EXT_W - MARGIN, y = R() * WORLD_H; if (blocked(x, y)) continue; c.fillStyle = R() < 0.5 ? '#3f8a34' : '#b8782a'; c.beginPath(); c.ellipse(x, y, 7, 5, 0, 0, 7); c.fill(); }
}
