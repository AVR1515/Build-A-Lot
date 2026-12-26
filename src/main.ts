// Construye tu Pueblo — vista 3/4, solares en hileras a lo largo de caminos
import { Kind, isHouse, MARGIN, WORLD_W, WORLD_H, ROW_Y, paintBackground, drawBuilding, drawSite, drawForSale, drawEmptyLot, drawStars, drawCoin } from './art';

type LotState = 'venta' | 'propio' | 'obra' | 'edif';
interface Lot {
  id: number; cx: number; by: number; state: LotState; kind: Kind | null; stars: number; invested: number;
  job: null | { type: 'build' | 'upgrade'; t: number; total: number }; coin: number;
}
interface Game {
  money: number; earned: number; materials: number; workers: number; blueprints: Kind[];
  elapsed: number; status: 'play' | 'won' | 'lost'; lots: Lot[];
}

const SAVE_KEY = 'construye-tu-pueblo-v2';
const DEADLINE = 720, RENT_EVERY = 12, TAX_EVERY = 60, LAND = 4000, RENT_GOAL = 9000;
const KINDS: Record<Kind, { name: string; cost: number; mat: number; time: number; bp: number }> = {
  cabana:     { name: 'Cabaña',      cost: 8000,  mat: 30,  time: 8,  bp: 0 },
  rancho:     { name: 'Casa Rancho', cost: 14000, mat: 50,  time: 10, bp: 0 },
  colonial:   { name: 'Colonial',    cost: 22000, mat: 80,  time: 12, bp: 12000 },
  tudor:      { name: 'Tudor',       cost: 30000, mat: 110, time: 14, bp: 20000 },
  mansion:    { name: 'Mansión',     cost: 45000, mat: 160, time: 18, bp: 35000 },
  taller:     { name: 'Taller',      cost: 25000, mat: 100, time: 14, bp: 0 },
  aserradero: { name: 'Aserradero',  cost: 20000, mat: 80,  time: 12, bp: 8000 },
  banco:      { name: 'Banco',       cost: 40000, mat: 120, time: 16, bp: 15000 },
};
const ALL_KINDS = Object.keys(KINDS) as Kind[];
const fmt = (n: number) => '$' + Math.round(n).toLocaleString('es-ES');

function newGame(): Game {
  const lots: Lot[] = [];
  const layout: ([Kind, number] | 'p' | 'v')[] = [
    ['colonial', 1], 'p', ['cabana', 0], 'v',
    'p', ['rancho', 2], ['tudor', 0], 'v',
    'v', ['rancho', 1], 'p', 'v',
  ];
  layout.forEach((k, i) => {
    const row = Math.floor(i / 4), col = i % 4;
    const l: Lot = { id: i, cx: 135 + col * 250 + (row % 2) * 20, by: ROW_Y[row] + (col % 2) * 4, state: 'venta', kind: null, stars: 0, invested: 0, job: null, coin: 0 };
    if (k === 'p') { l.state = 'propio'; l.invested = LAND; }
    else if (k !== 'v') { l.state = 'edif'; l.kind = k[0]; l.stars = k[1]; l.invested = LAND + KINDS[k[0]].cost * (1 + 0.4 * k[1]); }
    lots.push(l);
  });
  return { money: 30000, earned: 0, materials: 250, workers: 2, blueprints: ['cabana', 'rancho', 'taller'], elapsed: 0, status: 'play', lots };
}
let g: Game = (() => { try { const s = localStorage.getItem(SAVE_KEY); if (s) return JSON.parse(s) as Game; } catch { /* nuevo */ } return newGame(); })();

// ---------- reglas ----------
const has = (k: Kind) => g.lots.some(l => l.state === 'edif' && l.kind === k);
const free = () => g.workers - g.lots.filter(l => l.job).length;
const matPrice = () => (has('aserradero') ? 500 : 1000); // por 50 unidades
const hireCost = (n: number) => Math.round([0, 3000, 5500, 8000][n] * (has('taller') ? 0.8 : 1));
const buildTime = (t: number) => t * (has('taller') ? 0.6 : 1);
const permitFee = () => (has('aserradero') ? 3000 : 6000);
const upCost = (l: Lot) => {
  const b = KINDS[l.kind!];
  return { money: Math.round(b.cost * 0.4 * (l.stars + 1) / 100) * 100 + (l.stars === 3 ? permitFee() : 0), mat: Math.round(b.mat * 0.3 * (l.stars + 1)), time: buildTime(b.time * 0.7 + l.stars * 2) };
};
const rentOf = (l: Lot) => (l.state === 'edif' && l.kind && isHouse(l.kind) ? Math.round(l.invested * 0.04 * (1 + 0.15 * l.stars) * (has('banco') ? 1.1 : 1)) : 0);
const rentTotal = () => g.lots.reduce((a, l) => a + rentOf(l), 0);
const sellPrice = (l: Lot) => Math.round(l.invested * (1 + 0.1 * l.stars));
const goals = () => [
  { t: '2 casas de 2 estrellas', ok: g.lots.filter(l => l.state === 'edif' && l.kind && isHouse(l.kind) && l.stars >= 2).length >= 2 },
  { t: '1 taller', ok: has('taller') },
  { t: 'Sin solares vacíos', ok: g.lots.every(l => l.state === 'edif' || l.state === 'obra') },
  { t: `Renta: ${fmt(RENT_GOAL)}`, ok: rentTotal() >= RENT_GOAL },
];

// ---------- DOM ----------
const $ = (id: string) => document.getElementById(id)!;
const canvas = $('c') as HTMLCanvasElement, ctx = canvas.getContext('2d')!;
const top = $('top'), bottom = $('bottom'), overlay = $('overlay');
type Tab = 'money' | 'workers' | 'mats' | 'plans';
let tab: Tab = 'money';
let selected: Lot | null = null;
let selPlanKind: Kind | null = null;
const floats: { x: number; y: number; txt: string; t: number }[] = [];
let toastH: number | undefined;
function say(msg: string) {
  const t = $('toast'); t.textContent = msg; t.style.display = 'block';
  clearTimeout(toastH); toastH = window.setTimeout(() => (t.style.display = 'none'), 2000);
}

// ---------- cámara ----------
const bg = document.createElement('canvas'); bg.width = (WORLD_W + 2 * MARGIN) * 2; bg.height = WORLD_H * 2;
const view = { s: 1, ox: 0, oy: 0, fit: 1, x: 0, y: 0, w: 0, h: 0 };
let W = 0, H = 0, dpr = 1;
function layoutView() {
  dpr = Math.min(window.devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  view.x = 0; view.y = top.offsetHeight; view.w = W; view.h = H - top.offsetHeight - bottom.offsetHeight;
  view.fit = Math.min(view.w / WORLD_W, view.h / WORLD_H);
  if (!view.s || view.s < view.fit) view.s = view.fit;
  clampCam();
}
function clampCam() {
  const ww = (WORLD_W + 2 * MARGIN) * view.s, wh = WORLD_H * view.s, m = MARGIN * view.s;
  view.ox = ww <= view.w ? view.x + m + (view.w - ww) / 2 : Math.min(view.x + m, Math.max(view.x + view.w - ww + m, view.ox));
  view.oy = wh <= view.h ? view.y + (view.h - wh) / 2 : Math.min(view.y, Math.max(view.y + view.h - wh, view.oy));
}
const toWorld = (sx: number, sy: number) => ({ x: (sx - view.ox) / view.s, y: (sy - view.oy) / view.s });

// ---------- bucle ----------
let rentT = 0, taxT = 0, saveT = 0, last = performance.now();
function tick(dt: number) {
  if (g.status !== 'play') return;
  g.elapsed += dt;
  for (const l of g.lots) if (l.job) { l.job.t -= dt; if (l.job.t <= 0) { if (l.job.type === 'upgrade') l.stars++; l.job = null; l.state = 'edif'; } }
  rentT += dt; taxT += dt;
  if (rentT >= RENT_EVERY) { rentT = 0; for (const l of g.lots) { const r = rentOf(l); if (r && l.coin < r * 3) l.coin += r; } }
  if (taxT >= TAX_EVERY) { taxT = 0; g.money -= 150 * g.lots.filter(l => l.state !== 'venta').length; }
  if (goals().every(x => x.ok)) { g.status = 'won'; showEnd(true); }
  else if (g.elapsed >= DEADLINE) { g.status = 'lost'; showEnd(false); }
}
function showEnd(win: boolean) {
  overlay.style.display = 'flex';
  overlay.innerHTML = `<div class="card"><h2>${win ? '¡Nivel completado!' : 'Se acabó el tiempo'}</h2><p>${win ? `Ganancias: ${fmt(g.earned)}` : 'No lograste las metas a tiempo.'}</p>${win ? '<button data-x="cont">Seguir jugando</button> ' : ''}<button class="alt" data-x="retry">Reiniciar nivel</button></div>`;
}
overlay.addEventListener('click', e => {
  const x = (e.target as HTMLElement).dataset.x; if (!x) return;
  if (x === 'retry') { g = newGame(); selected = null; } else { g.status = 'play'; g.elapsed = -1e9; }
  overlay.style.display = 'none'; uiKey = '';
});

function render(now: number) {
  const t = now / 1000;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#4a7a36'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.beginPath(); ctx.rect(view.x, view.y, view.w, view.h); ctx.clip();
  ctx.translate(view.ox, view.oy); ctx.scale(view.s, view.s);
  ctx.drawImage(bg, -MARGIN, 0, WORLD_W + 2 * MARGIN, WORLD_H);
  const sorted = [...g.lots].sort((a, b) => a.by - b.by);
  for (const l of sorted) {
    ctx.save(); ctx.translate(l.cx, l.by);
    if (l === selected) { ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 3; ctx.setLineDash([8, 5]); ctx.lineDashOffset = -t * 20; ctx.beginPath(); ctx.ellipse(0, -4, 84, 24, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    if (l.state === 'venta') drawForSale(ctx, fmt(LAND));
    else if (l.state === 'propio') drawEmptyLot(ctx);
    else if (l.state === 'obra' && l.job && l.kind) drawSite(ctx, l.kind, l.stars, 1 - l.job.t / l.job.total, l.job.type === 'upgrade', t);
    else if (l.kind) { drawBuilding(ctx, l.kind, l.stars, t); ctx.save(); ctx.translate(0, 18); drawStars(ctx, l.stars); ctx.restore(); }
    if (l.state === 'obra' && l.job) { const p = 1 - l.job.t / l.job.total; ctx.fillStyle = '#000a'; ctx.fillRect(-32, -150, 64, 9); ctx.fillStyle = '#8fd16b'; ctx.fillRect(-30, -148, 60 * p, 5); }
    if (l.coin > 0) { ctx.save(); ctx.translate(82, -20 + Math.sin(t * 4 + l.id) * 3); drawCoin(ctx, t); ctx.restore(); }
    ctx.restore();
  }
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i]; f.t -= 1 / 60; f.y -= 0.7; if (f.t <= 0) { floats.splice(i, 1); continue; }
    ctx.globalAlpha = Math.min(1, f.t * 2); ctx.font = 'bold 18px system-ui'; ctx.textAlign = 'center';
    ctx.strokeStyle = '#0008'; ctx.lineWidth = 4; ctx.strokeText(f.txt, f.x, f.y); ctx.fillStyle = '#ffe27a'; ctx.fillText(f.txt, f.x, f.y); ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// ---------- acciones ----------
function spend(m: number, mat = 0) {
  if (g.money < m) { say('No tienes suficiente dinero'); return false; }
  if (g.materials < mat) { say('Faltan materiales'); return false; }
  g.money -= m; g.materials -= mat; return true;
}
const act = {
  buy(l: Lot) { if (spend(LAND)) { l.state = 'propio'; l.invested = LAND; } },
  build(l: Lot, k: Kind) {
    if (!g.blueprints.includes(k)) return say('No tienes ese plano');
    if (free() <= 0) return say('Todos los trabajadores están ocupados');
    const c = KINDS[k]; if (!spend(c.cost, c.mat)) return;
    const tm = buildTime(c.time);
    l.kind = k; l.stars = 0; l.invested += c.cost; l.state = 'obra'; l.job = { type: 'build', t: tm, total: tm };
  },
  upgrade(l: Lot) {
    if (free() <= 0) return say('Todos los trabajadores están ocupados');
    const c = upCost(l); if (!spend(c.money, c.mat)) return;
    l.invested += c.money; l.state = 'obra'; l.job = { type: 'upgrade', t: c.time, total: c.time };
  },
  sell(l: Lot) {
    const p = sellPrice(l); g.money += p; floats.push({ x: l.cx, y: l.by - 80, txt: '+' + fmt(p), t: 1.6 });
    Object.assign(l, { state: 'venta', kind: null, stars: 0, invested: 0, job: null, coin: 0 }); selected = null;
  },
};

// ---------- panel inferior ----------
let uiKey = '';
const TABS: [Tab, string, string][] = [['money', 'Dinero y Metas', 'g'], ['workers', 'Trabajadores', 'y'], ['mats', 'Materiales', 'r'], ['plans', 'Planos', 'b']];
const fmtTime = (s: number) => { s = Math.max(0, s); return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };
function ui() {
  const left = DEADLINE - g.elapsed, pct = Math.max(0, Math.min(1, left / DEADLINE));
  const gl = goals();
  top.innerHTML = `<div class="clock"><span>⏱ ${fmtTime(left)}</span><div class="bar"><i style="width:${pct * 100}%;background:${pct < 0.2 ? '#e4452f' : '#6fd04a'}"></i></div></div>
    <div class="earn"><small>GANANCIAS</small><b>${fmt(g.earned)}</b></div>
    <div class="goals"><small>Metas:</small> ${gl.map(x => `<span class="${x.ok ? 'ok' : ''}">${x.ok ? '☑' : '☐'} ${x.t}</span>`).join(' ')}<span class="rent">Renta: ${fmt(rentTotal())}</span></div>`;
  const key = JSON.stringify([Math.round(g.money), g.materials, g.workers, free(), tab, selected?.id, selected?.state, selected?.stars, selected?.kind, selPlanKind, g.blueprints.length, rentTotal(), gl.map(x => x.ok), g.earned]);
  if (key === uiKey) return; uiKey = key;
  const tabs = TABS.map(([id, label, c]) => `<button class="tab ${c} ${id === tab && !selected ? 'on' : ''}" data-tab="${id}">${label}<small>${id === 'money' ? fmt(g.money) : id === 'workers' ? `${g.workers} (${free()} libres)` : id === 'mats' ? g.materials : g.blueprints.length + ' propios'}</small></button>`).join('');
  let body = '';
  if (selected) body = lotBody(selected);
  else if (tab === 'money') body = `<div class="info"><h3>Dinero y Metas</h3><p>Dinero: <b>${fmt(g.money)}</b> · Renta por ciclo: <b>${fmt(rentTotal())}</b></p><p>${gl.map(x => `${x.ok ? '✅' : '⬜'} ${x.t}`).join('<br>')}</p><p class="hint">Toca las monedas junto a cada casa para cobrar la renta.</p></div>`;
  else if (tab === 'workers') body = `<div class="info"><h3>Trabajadores</h3><p>Construyen y mejoran. Tienes ${g.workers} (${free()} libres). ${has('taller') ? 'Descuento por tener Taller.' : 'Un Taller abarata y acelera todo.'}</p><div class="btns">${[1, 2, 3].map(n => `<button data-hire="${n}">+${n} 👷<br><small>${fmt(hireCost(n))}</small></button>`).join('')}</div></div>`;
  else if (tab === 'mats') body = `<div class="info"><h3>Materiales</h3><p>Tienes <b>${g.materials}</b>. ${has('aserradero') ? 'Precio reducido por el Aserradero.' : 'Un Aserradero reduce el precio a la mitad.'}</p><div class="btns">${[1, 2, 4].map(n => `<button data-mat="${n}">+${n * 50} 🪵<br><small>${fmt(n * matPrice())}</small></button>`).join('')}</div></div>`;
  else body = `<div class="info"><h3>Planos</h3><div class="plans">${ALL_KINDS.map(k => { const own = g.blueprints.includes(k); return `<button data-bp="${k}" class="${own ? 'alt' : ''}">${KINDS[k].name}<br><small>${own ? 'Tuyo' : fmt(KINDS[k].bp)}</small></button>`; }).join('')}</div></div>`;
  bottom.innerHTML = `<div class="tabs">${tabs}</div><div class="body"><canvas id="thumb" width="140" height="120"></canvas>${body}</div>`;
  drawThumb();
}
function lotBody(l: Lot): string {
  const close = `<button class="x" data-close="1">✕</button>`;
  if (l.state === 'venta') return `<div class="info">${close}<h3>Solar en venta</h3><p>Compra este solar para construir en él.</p><div class="btns"><button data-do="buy">Comprar ${fmt(LAND)}</button></div></div>`;
  if (l.state === 'propio') return `<div class="info">${close}<h3>Solar vacío</h3><p>Elige qué construir (necesita un trabajador libre y materiales):</p><div class="plans">${g.blueprints.map(k => `<button data-do="build:${k}">${KINDS[k].name}<br><small>${fmt(KINDS[k].cost)} · ${KINDS[k].mat}🪵</small></button>`).join('')}</div></div>`;
  if (l.state === 'obra') return `<div class="info">${close}<h3>${l.job?.type === 'upgrade' ? 'Mejorando' : 'Construyendo'} ${KINDS[l.kind!].name}…</h3><div class="pb"><i id="pbar"></i></div></div>`;
  const k = KINDS[l.kind!], house = isHouse(l.kind!);
  let h = `<div class="info">${close}<h3>${k.name} ${house ? '★'.repeat(l.stars) + '☆'.repeat(4 - l.stars) : ''}</h3>`;
  if (house) h += `<p>Renta: <b>${fmt(rentOf(l))}</b>/ciclo · Valor: <b>${fmt(sellPrice(l))}</b></p>`;
  else h += `<p>${l.kind === 'taller' ? 'Acelera obras y abarata trabajadores.' : l.kind === 'aserradero' ? 'Materiales y permisos a mitad de precio.' : 'Aumenta 10% las rentas.'}</p>`;
  h += '<div class="btns">';
  if (house && l.stars < 4) { const c = upCost(l); h += `<button data-do="upgrade">Mejorar<br><small>${fmt(c.money)} · ${c.mat}🪵${l.stars === 3 ? ' (con permiso)' : ''}</small></button>`; }
  return h + `<button class="bad" data-do="sell">Vender<br><small>${fmt(sellPrice(l))}</small></button></div></div>`;
}
function drawThumb() {
  const t = document.getElementById('thumb') as HTMLCanvasElement | null; if (!t) return;
  const c = t.getContext('2d')!; c.fillStyle = '#9fc7e6'; c.fillRect(0, 0, 140, 120); c.fillStyle = '#74a346'; c.fillRect(0, 88, 140, 32);
  const l = selected, kind = l?.kind ?? selPlanKind ?? 'cabana';
  c.save(); c.translate(62, 100); c.scale(0.62, 0.62);
  if (l?.state === 'venta') drawForSale(c, fmt(LAND)); else if (l?.state === 'propio') drawEmptyLot(c); else drawBuilding(c, kind, l?.stars ?? 0, 0);
  c.restore();
}
bottom.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.tab) { tab = d.tab as Tab; selected = null; }
  else if (d.close) selected = null;
  else if (d.hire) { const n = +d.hire; if (g.workers + n > 8) say('Máximo 8 trabajadores'); else if (spend(hireCost(n))) g.workers += n; }
  else if (d.mat) { const n = +d.mat; if (spend(n * matPrice())) g.materials += n * 50; }
  else if (d.bp) { const k = d.bp as Kind; if (!g.blueprints.includes(k) && spend(KINDS[k].bp)) g.blueprints.push(k); }
  else if (d.do && selected) {
    const [a, k] = d.do.split(':');
    if (a === 'buy') act.buy(selected); else if (a === 'build') act.build(selected, k as Kind);
    else if (a === 'upgrade') act.upgrade(selected); else if (a === 'sell') act.sell(selected);
  }
  uiKey = '';
});

// ---------- entrada ----------
const ptrs = new Map<number, { x: number; y: number }>();
let moved = 0, pinchD = 0;
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0;
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinchD = Math.hypot(a.x - b.x, a.y - b.y); }
});
canvas.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
  if (ptrs.size === 1) { view.ox += dx; view.oy += dy; clampCam(); }
  else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y); zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / pinchD); pinchD = d; }
});
canvas.addEventListener('pointerup', e => { if (ptrs.size === 1 && moved < 10) tap(e.clientX, e.clientY); ptrs.delete(e.pointerId); });
canvas.addEventListener('pointercancel', e => ptrs.delete(e.pointerId));
canvas.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.12 : 0.89); }, { passive: false });
function zoomAt(sx: number, sy: number, f: number) {
  const ns = Math.max(view.fit, Math.min(view.fit * 3.5, view.s * f)), r = ns / view.s;
  view.ox = sx - (sx - view.ox) * r; view.oy = sy - (sy - view.oy) * r; view.s = ns; clampCam();
}
function tap(sx: number, sy: number) {
  if (sy < view.y || sy > view.y + view.h) return;
  const p = toWorld(sx, sy);
  for (const l of g.lots) if (l.coin > 0 && Math.hypot(p.x - (l.cx + 82), p.y - (l.by - 20)) < 26) {
    g.money += l.coin; g.earned += l.coin; floats.push({ x: l.cx + 82, y: l.by - 40, txt: '+' + fmt(l.coin), t: 1.2 }); l.coin = 0; uiKey = ''; return;
  }
  const hit = [...g.lots].sort((a, b) => b.by - a.by).find(l => Math.abs(p.x - l.cx) < 78 && p.y > l.by - 135 && p.y < l.by + 26);
  selected = hit ?? null; selPlanKind = null; uiKey = '';
}

function frame(now: number) {
  const dt = Math.min((now - last) / 1000, 0.25); last = now;
  tick(dt); render(now); ui();
  const pb = document.getElementById('pbar'); if (pb && selected?.job) pb.style.width = (100 * (1 - selected.job.t / selected.job.total)) + '%';
  if ((saveT += dt) > 5) { saveT = 0; localStorage.setItem(SAVE_KEY, JSON.stringify(g)); }
  requestAnimationFrame(frame);
}

// ---------- arranque ----------
const bgc = bg.getContext('2d')!; bgc.scale(2, 2); bgc.translate(MARGIN, 0);
paintBackground(bgc, g.lots.map(l => ({ x: l.cx, y: l.by })));
addEventListener('resize', () => { uiKey = ''; layoutView(); });
ui(); layoutView();
view.s = view.fit * (view.w < 900 || view.h < 380 ? 1.8 : 1);
view.ox = view.x + view.w / 2 - (WORLD_W / 2) * view.s; view.oy = view.y + view.h / 2 - (WORLD_H / 2) * view.s; clampCam();
requestAnimationFrame(frame);
(window as any).__game = { get: () => g, view, select: (i: number | null) => { selected = i === null ? null : g.lots[i]; uiKey = ''; }, setTab: (t: Tab) => { tab = t; selected = null; uiKey = ''; } };
