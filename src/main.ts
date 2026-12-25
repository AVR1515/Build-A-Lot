// Construye tu Pueblo — prototipo Fase 1-3 (mapa isométrico, economía, construcción)
type LotState = 'venta' | 'propio' | 'obra' | 'casa';
interface Lot {
  id: number; tx: number; ty: number;
  state: LotState; level: number; // 0..4 mejoras
  invested: number; rent: boolean;
  job: null | { kind: 'build' | 'upgrade'; t: number; total: number };
  hue: number;
}
interface Game {
  money: number; materials: number; workers: number;
  rentEarned: number; time: number; permits: number; won: boolean;
  lots: Lot[];
}

const TW = 64, TH = 32;        // tamaño del rombo
const GRID = 13;               // 13x13 tiles
const LOT_SIZE = 3;
const SAVE_KEY = 'construye-tu-pueblo-v1';
const GOAL_RENT = 1500;

const COST = {
  buy: 400, build: { money: 600, mat: 40, time: 8 },
  upgrade: (lv: number) => ({ money: 250 * (lv + 1), mat: 20 * (lv + 1), time: 6 + 3 * lv }),
  permit: 400, matPack: { money: 150, mat: 50 }, hire: 300, maxWorkers: 5,
  tax: 12, taxEvery: 30, rentEvery: 5,
};
const fmt = (n: number) => '$' + Math.round(n).toLocaleString('es-ES');

function newGame(): Game {
  const lots: Lot[] = [];
  let id = 0;
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    lots.push({ id: id++, tx: 1 + i * 4, ty: 1 + j * 4, state: 'venta', level: 0, invested: 0, rent: false, job: null, hue: 0 });
  }
  return { money: 1500, materials: 100, workers: 2, rentEarned: 0, time: 0, permits: 0, won: false, lots };
}
let g: Game = (() => {
  try { const s = localStorage.getItem(SAVE_KEY); if (s) return JSON.parse(s) as Game; } catch { /* nuevo */ }
  return newGame();
})();

// ---------- DOM ----------
const $ = (id: string) => document.getElementById(id)!;
const canvas = $('c') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const hud = $('hud'), panel = $('panel'), goalEl = $('goal'), toastEl = $('toast');
let speed = 1, selected: Lot | null = null;

function toast(msg: string, ms = 2200) {
  toastEl.textContent = msg; toastEl.style.display = 'block';
  setTimeout(() => (toastEl.style.display = 'none'), ms);
}

// ---------- cámara ----------
const cam = { x: 0, y: 0, z: 1 };
let W = 0, H = 0, dpr = 1;
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  fitCamera();
}
function fitCamera() {
  const mapW = GRID * TW, mapH = GRID * TH + 120;
  cam.z = Math.min(W / (mapW * 1.05), (H - 160) / mapH, 1.6);
  cam.x = W / 2; cam.y = Math.max(120, (H - GRID * TH * cam.z) / 2 + 30);
}
const toScreen = (tx: number, ty: number) => ({
  x: cam.x + (tx - ty) * (TW / 2) * cam.z,
  y: cam.y + (tx + ty) * (TH / 2) * cam.z,
});
function toTile(sx: number, sy: number) {
  const a = (sx - cam.x) / ((TW / 2) * cam.z), b = (sy - cam.y) / ((TH / 2) * cam.z);
  return { tx: (a + b) / 2, ty: (b - a) / 2 };
}

// ---------- dibujo ----------
function poly(pts: [number, number][], fill: string, stroke = '#0003') {
  ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke();
}
function tile(tx: number, ty: number, fill: string) {
  const p = toScreen(tx, ty), w = (TW / 2) * cam.z, h = (TH / 2) * cam.z;
  poly([[p.x, p.y], [p.x + w, p.y + h], [p.x, p.y + 2 * h], [p.x - w, p.y + h]], fill, '#0001');
}
function box(cx: number, cy: number, sz: number, h: number, left: string, right: string, top: string) {
  // cx,cy: posición en tiles (centro); sz: lado en tiles; h: alto en px de mundo
  const a = toScreen(cx - sz / 2, cy - sz / 2), b = toScreen(cx + sz / 2, cy - sz / 2);
  const c = toScreen(cx + sz / 2, cy + sz / 2), d = toScreen(cx - sz / 2, cy + sz / 2);
  const hh = h * cam.z;
  poly([[d.x, d.y], [c.x, c.y], [c.x, c.y - hh], [d.x, d.y - hh]], left);
  poly([[c.x, c.y], [b.x, b.y], [b.x, b.y - hh], [c.x, c.y - hh]], right);
  poly([[a.x, a.y - hh], [b.x, b.y - hh], [c.x, c.y - hh], [d.x, d.y - hh]], top);
  return { a, b, c, d, hh };
}
const WALLS = ['#f3e3b5', '#cfe6f4', '#f4c9c9', '#d9ecc0'];
const ROOFS = ['#b5533c', '#4d6fa8', '#8c4a8f', '#3f8a5a'];

function drawHouse(l: Lot, now: number) {
  const cx = l.tx + LOT_SIZE / 2, cy = l.ty + LOT_SIZE / 2;
  const style = l.hue % 4;
  const lv = l.level;
  const building = l.state === 'obra';
  const sz = 1.7 + lv * 0.18;
  const wallH = 26 + lv * 8;
  const prog = l.job ? 1 - l.job.t / l.job.total : 1;
  const hNow = building && l.job?.kind === 'build' ? wallH * prog : wallH;
  const b = box(cx, cy, sz, Math.max(hNow, 2), shade(WALLS[style], -20), WALLS[style], WALLS[style]);
  if (!building || prog > 0.8 || l.job?.kind === 'upgrade') {
    // tejado piramidal
    const top = toScreen(cx, cy), rh = (16 + lv * 4) * cam.z;
    ctx.save();
    poly([[b.d.x, b.d.y - b.hh], [b.c.x, b.c.y - b.hh], [top.x, top.y - b.hh - rh]], shade(ROOFS[style], -25));
    poly([[b.c.x, b.c.y - b.hh], [b.b.x, b.b.y - b.hh], [top.x, top.y - b.hh - rh]], ROOFS[style]);
    ctx.restore();
    // puerta y ventana
    const dx = (b.d.x + b.c.x) / 2, dy = (b.d.y + b.c.y) / 2;
    ctx.fillStyle = '#6b4423'; ctx.fillRect(dx - 4 * cam.z, dy - 14 * cam.z, 8 * cam.z, 14 * cam.z);
    ctx.fillStyle = '#7fc8ee'; ctx.fillRect(dx + 10 * cam.z, dy - 18 * cam.z, 8 * cam.z, 8 * cam.z);
    for (let i = 0; i < lv; i++) { // estrellas
      ctx.fillStyle = '#f2b632'; ctx.font = `${14 * cam.z}px sans-serif`;
      ctx.fillText('★', top.x - 18 * cam.z + i * 11 * cam.z, top.y - b.hh - rh - 6 * cam.z);
    }
  }
  if (building && l.job) { // barra de progreso
    const p = toScreen(cx, cy), w = 50 * cam.z;
    ctx.fillStyle = '#0006'; ctx.fillRect(p.x - w / 2, p.y - 60 * cam.z, w, 7 * cam.z);
    ctx.fillStyle = '#8fd16b'; ctx.fillRect(p.x - w / 2, p.y - 60 * cam.z, w * prog, 7 * cam.z);
    ctx.fillStyle = '#fff'; ctx.font = `${16 * cam.z}px sans-serif`;
    ctx.fillText('🔨', p.x - 8 * cam.z + Math.sin(now / 120) * 4, p.y - 66 * cam.z);
  }
  if (l.rent && l.state === 'casa') {
    const p = toScreen(cx, cy); ctx.font = `${16 * cam.z}px sans-serif`; ctx.fillText('🔑', p.x - 8 * cam.z, p.y - 70 * cam.z);
  }
}
function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, v + amt));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

function render(now: number) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#6fa84a'; ctx.fillRect(0, 0, W, H);
  // terreno
  const lotAt = (x: number, y: number) => g.lots.find(l => x >= l.tx && x < l.tx + LOT_SIZE && y >= l.ty && y < l.ty + LOT_SIZE);
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
    const l = lotAt(x, y);
    if (l) tile(x, y, l === selected ? '#d6f2a3' : l.state === 'venta' ? '#b9d98a' : '#9fcf6e');
    else tile(x, y, '#8c8c8c'); // calle
  }
  // marcadores de venta y construcciones, orden de fondo a frente
  const sorted = [...g.lots].sort((a, b) => (a.tx + a.ty) - (b.tx + b.ty));
  for (const l of sorted) {
    if (l.state === 'venta') {
      const p = toScreen(l.tx + 1.5, l.ty + 1.5);
      ctx.fillStyle = '#7a5528'; ctx.fillRect(p.x - 2 * cam.z, p.y - 30 * cam.z, 4 * cam.z, 30 * cam.z);
      ctx.fillStyle = '#e4695a'; ctx.fillRect(p.x - 22 * cam.z, p.y - 44 * cam.z, 44 * cam.z, 18 * cam.z);
      ctx.fillStyle = '#fff'; ctx.font = `bold ${11 * cam.z}px sans-serif`; ctx.textAlign = 'center';
      ctx.fillText('SE VENDE', p.x, p.y - 31 * cam.z); ctx.textAlign = 'left';
    } else if (l.state === 'propio') {
      const p = toScreen(l.tx + 1.5, l.ty + 1.5);
      ctx.fillStyle = '#3a2410'; ctx.font = `bold ${12 * cam.z}px sans-serif`; ctx.textAlign = 'center';
      ctx.fillText('Solar propio', p.x, p.y + 4 * cam.z); ctx.textAlign = 'left';
    } else drawHouse(l, now);
  }
}

// ---------- reglas ----------
const freeWorkers = () => g.workers - g.lots.filter(l => l.job).length;
const needPermit = (l: Lot) => l.level === 3; // la 4.ª mejora requiere permiso
function sellPrice(l: Lot) { return Math.round(l.invested * (1 + 0.12 * l.level)); }
function rentPerTick(l: Lot) { return Math.round(l.invested * 0.025 * (1 + 0.1 * l.level)); }

function spend(m: number, mat = 0): boolean {
  if (g.money < m) { toast('No tienes suficiente dinero'); return false; }
  if (g.materials < mat) { toast('No tienes suficientes materiales'); return false; }
  g.money -= m; g.materials -= mat; return true;
}
const act = {
  buy(l: Lot) { if (spend(COST.buy)) { l.state = 'propio'; l.invested = COST.buy; l.hue = Math.floor(Math.random() * 4); } },
  build(l: Lot) {
    if (freeWorkers() <= 0) return void toast('Todos los trabajadores están ocupados');
    const c = COST.build; if (!spend(c.money, c.mat)) return;
    l.invested += c.money; l.state = 'obra'; l.job = { kind: 'build', t: c.time, total: c.time };
  },
  upgrade(l: Lot) {
    if (freeWorkers() <= 0) return void toast('Todos los trabajadores están ocupados');
    if (l.level >= 4) return;
    if (needPermit(l) && g.permits <= 0) return void toast('Necesitas un permiso para la 4.ª mejora');
    const c = COST.upgrade(l.level); if (!spend(c.money, c.mat)) return;
    if (needPermit(l)) g.permits--;
    l.invested += c.money; l.state = 'obra'; l.job = { kind: 'upgrade', t: c.time, total: c.time };
  },
  sell(l: Lot) {
    g.money += sellPrice(l);
    toast(`Vendida por ${fmt(sellPrice(l))}`);
    Object.assign(l, { state: 'venta', level: 0, invested: 0, rent: false, job: null }); selected = null;
  },
  rent(l: Lot) { l.rent = !l.rent; },
  permit() { if (spend(COST.permit)) g.permits++; },
  mats() { spend(COST.matPack.money) && (g.materials += COST.matPack.mat); },
  hire() { if (g.workers >= COST.maxWorkers) return void toast('Máximo de trabajadores'); spend(COST.hire) && g.workers++; },
};

function checkWin() {
  if (!g.won && g.rentEarned >= GOAL_RENT) {
    g.won = true; toast('¡Nivel 1 completado! Puedes seguir jugando.', 4500);
  }
}

// ---------- bucle ----------
let last = performance.now(), rentT = 0, taxT = 0, saveT = 0;
function tick(dt: number) {
  g.time += dt;
  for (const l of g.lots) if (l.job) {
    l.job.t -= dt;
    if (l.job.t <= 0) {
      if (l.job.kind === 'upgrade') l.level++;
      l.job = null; l.state = 'casa';
    }
  }
  rentT += dt; taxT += dt;
  if (rentT >= COST.rentEvery) {
    rentT = 0;
    for (const l of g.lots) if (l.state === 'casa' && l.rent) { const r = rentPerTick(l); g.money += r; g.rentEarned += r; }
    checkWin();
  }
  if (taxT >= COST.taxEvery) {
    taxT = 0;
    const n = g.lots.filter(l => l.state !== 'venta').length;
    if (n) g.money -= n * COST.tax;
  }
}
function frame(now: number) {
  const dt = Math.min((now - last) / 1000, 0.25) * speed; last = now;
  if (speed > 0) tick(dt);
  render(now);
  saveT += dt;
  if (saveT > 5) { saveT = 0; localStorage.setItem(SAVE_KEY, JSON.stringify(g)); }
  updateUI();
  requestAnimationFrame(frame);
}

// ---------- UI ----------
let uiKey = '';
function updateUI() {
  const key = JSON.stringify([Math.round(g.money), g.materials, g.workers, freeWorkers(), g.permits, speed, g.rentEarned, selected?.id, selected?.state, selected?.level, selected?.rent, !!selected?.job]);
  if (key === uiKey) return; uiKey = key;
  hud.innerHTML = `
    <span class="stat">💰 ${fmt(g.money)}</span>
    <span class="stat">🪵 ${g.materials}</span>
    <span class="stat">👷 ${freeWorkers()}/${g.workers}</span>
    <span class="stat">📜 ${g.permits}</span>
    <span class="sp"></span>
    <button data-a="mats">+50 🪵 ${fmt(COST.matPack.money)}</button>
    <button data-a="hire">Contratar ${fmt(COST.hire)}</button>
    <button data-a="permit">Permiso ${fmt(COST.permit)}</button>
    <button data-s="0">II</button><button data-s="1">▶</button><button data-s="2">⏩</button>`;
  hud.querySelectorAll('button').forEach(b => {
    const s = (b as HTMLElement).dataset.s;
    if (s !== undefined) { if (+s === speed) b.classList.add('alt'); }
  });
  goalEl.style.top = hud.offsetHeight + 8 + 'px';
  goalEl.innerHTML = `<b>Nivel 1 · Valle Verde</b><br>Cobra ${fmt(GOAL_RENT)} en rentas: ${fmt(Math.min(g.rentEarned, GOAL_RENT))} ${g.won ? '✅' : ''}`;
  const l = selected;
  if (!l) { panel.style.display = 'none'; return; }
  panel.style.display = 'flex';
  let h = '';
  if (l.state === 'venta') h = `<div class="t">Solar en venta</div><button data-l="buy">Comprar ${fmt(COST.buy)}</button>`;
  else if (l.state === 'propio') { const c = COST.build; h = `<div class="t">Solar propio</div><button data-l="build">Construir casa ${fmt(c.money)} + ${c.mat}🪵</button>`; }
  else if (l.state === 'obra') h = `<div class="t">En obra… ${l.job ? Math.ceil(l.job.t) + 's' : ''}</div>`;
  else {
    const stars = '★'.repeat(l.level) + '☆'.repeat(4 - l.level);
    h = `<div class="t">Casa ${stars} · Renta ${fmt(rentPerTick(l))}/${COST.rentEvery}s · Venta ${fmt(sellPrice(l))}</div>`;
    if (l.level < 4) { const c = COST.upgrade(l.level); h += `<button data-l="upgrade">Mejorar ${fmt(c.money)} + ${c.mat}🪵${needPermit(l) ? ' +📜' : ''}</button>`; }
    h += `<button class="alt" data-l="rent">${l.rent ? 'Dejar de alquilar' : 'Alquilar'}</button><button class="bad" data-l="sell">Vender</button>`;
  }
  panel.innerHTML = h;
}
hud.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button'); if (!b) return;
  if (b.dataset.s !== undefined) speed = +b.dataset.s;
  else if (b.dataset.a) (act as any)[b.dataset.a]();
  uiKey = '';
});
panel.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button'); if (!b || !selected) return;
  (act as any)[b.dataset.l!](selected); uiKey = '';
});

// ---------- entrada: arrastrar, zoom con rueda/pellizco, tocar ----------
const ptrs = new Map<number, { x: number; y: number }>();
let moved = 0, pinchD = 0;
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0;
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinchD = Math.hypot(a.x - b.x, a.y - b.y); }
});
canvas.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
  if (ptrs.size === 1) { cam.x += dx; cam.y += dy; }
  else if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
    zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / pinchD); pinchD = d;
  }
});
canvas.addEventListener('pointerup', e => {
  if (ptrs.size === 1 && moved < 10) pick(e.clientX, e.clientY);
  ptrs.delete(e.pointerId);
});
canvas.addEventListener('pointercancel', e => ptrs.delete(e.pointerId));
canvas.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.1 : 0.9); }, { passive: false });
function zoomAt(sx: number, sy: number, f: number) {
  const nz = Math.max(0.4, Math.min(2.5, cam.z * f)), r = nz / cam.z;
  cam.x = sx - (sx - cam.x) * r; cam.y = sy - (sy - cam.y) * r; cam.z = nz;
}
function pick(sx: number, sy: number) {
  const t = toTile(sx, sy), x = Math.floor(t.tx), y = Math.floor(t.ty);
  // las casas son altas: probar también el tile bajo la casa
  const hit = g.lots.find(l => x >= l.tx && x < l.tx + LOT_SIZE && y >= l.ty && y < l.ty + LOT_SIZE);
  selected = hit ?? null; uiKey = '';
}

window.addEventListener('resize', resize);
resize();
requestAnimationFrame(frame);
(window as any).__game = { get: () => g };
