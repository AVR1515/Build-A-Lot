// Build a Town — juego de gestión inmobiliaria (original)
import { Theme, setNight, drawAmbient, Kind, isHouse, MARGIN, WORLD_W, WORLD_H, roadY, setTheme, paintBackground, drawBuilding, drawSite, drawForSale, drawEmptyLot, drawStars, drawFace, drawCoin, drawWorker, drawBubble } from './art';
import { tree } from './art';
import { startIconize, iconImg } from './icons';
import { Goal, HOODS, TOTAL_LEVELS, hoodOf, hoodStart, isHoodLast, HOOD_SIZES, makeLevel, makeChallenge, makeExpert, makeCreative, editorLevel, defaultEditor, EditorData, Level } from './levels';
import { suspendAudio, sfx, unlock, startMusic, setMusic, setVolume, settings, analyze } from './audio';

type LotState = 'venta' | 'propio' | 'obra' | 'edif';
type IssueKind = 'electrico' | 'tuberia' | 'techo' | 'incendio';
interface Lot {
  id: number; cx: number; by: number; v: number; state: LotState; kind: Kind | null; stars: number; invested: number;
  job: null | { type: 'build' | 'upgrade' | 'repair'; t: number; total: number; age?: number; w?: number }; coin: number;
  issue: null | { kind: IssueKind; cost: number }; donate?: boolean; insp?: boolean; paint?: boolean; garden?: boolean; selling?: { t: number; total: number };
  premier?: boolean; fsale?: { kind: Kind; stars: number; issue?: boolean }; offerT?: number; forest?: boolean; zone?: boolean; dirty?: boolean; help?: boolean; helpT?: number; appr?: boolean; staged?: boolean;
}
interface Game {
  trained?: boolean;
  delivery?: { n: number; t: number; total: number };
  custom?: EditorData;
  mode?: 'challenge' | 'creative' | 'custom' | 'editor'; round?: number; theme?: Theme;
  levelId: number; casual: boolean; money: number; earned: number; materials: number; workers: number; blueprints: Kind[];
  elapsed: number; status: 'play' | 'won' | 'lost'; lots: Lot[]; issueT: number; eventT: number; boostUntil: number;
  expert?: boolean; dirtT?: number; pwr?: boolean; famineUntil?: number; droughtUntil?: number; mailT?: number; helpT?: number; wxT?: number; weather?: { k: 'rain' | 'snow'; until: number }; sickUntil?: number; sick?: boolean;
  tut: { buy: number; build: number; coin: number; upgrade: number; done: boolean; tabM?: number; tabW?: number; tabP?: number; mats?: number; sold?: number };
  sold?: number; nBuy?: number; nBuilt?: number; nRepair?: number; nDemo?: number; nInsp?: number; permits?: number;
}
interface Stats { coins: number; built: number; upgrades: number; repairs: number; sold: number; castles: number; earned: number }
interface Progress { gifts: string[]; best: number; unlocked: number; stars: number[]; music: boolean; sfx: boolean; vol: number; calm: boolean; stats: Stats; ach: string[]; rec: Record<string, { t: number; w: number }>; ribbons: number[]; estars: number[] }

const SAVE_KEY = 'construye-tu-pueblo-game-v5', PROG_KEY = 'construye-tu-pueblo-progress-v2';
const RENT_EVERY = 15, TAX_EVERY = 60;
/** mat = materiales, crew = obreros, value = valor de venta, rent = renta por ciclo (sólo casas), bp = precio del plano (datos del juego original). */
const BASE: Record<Kind, { name: string; mat: number; time: number; bp: number; crew: number; value: number; rent: number }> = {
  rancho:     { name: 'Rancho',      mat: 75,   time: 10, bp: 0,      crew: 1, value: 50000,   rent: 750 },
  colonial:   { name: 'Colonial',    mat: 150,  time: 14, bp: 30000,  crew: 2, value: 75000,   rent: 1500 },
  tudor:      { name: 'Tudor',       mat: 300,  time: 18, bp: 60000,  crew: 3, value: 150000,  rent: 3000 },
  finca:      { name: 'Finca',       mat: 600,  time: 24, bp: 120000, crew: 5, value: 300000,  rent: 6000 },
  mansion:    { name: 'Mansión',     mat: 1200, time: 30, bp: 240000, crew: 7, value: 600000,  rent: 12000 },
  castillo:   { name: 'Castillo',    mat: 2500, time: 40, bp: 500000, crew: 9, value: 1200000, rent: 25000 },
  correos:    { name: 'Correos',     mat: 350,  time: 14, bp: 25000,  crew: 4, value: 60000,   rent: 0 },
  biblioteca: { name: 'Biblioteca',  mat: 1500, time: 20, bp: 50000,  crew: 5, value: 150000,  rent: 0 },
  taller:     { name: 'Taller',      mat: 900,  time: 18, bp: 75000,  crew: 3, value: 100000,  rent: 0 },
  aserradero: { name: 'Aserradero',  mat: 900,  time: 18, bp: 75000,  crew: 3, value: 100000,  rent: 0 },
  banco:      { name: 'Banco',       mat: 900,  time: 18, bp: 75000,  crew: 3, value: 120000,  rent: 0 },
  bomberos:   { name: 'Bomberos',    mat: 1500, time: 24, bp: 75000,  crew: 9, value: 200000,  rent: 0 },
  museo:      { name: 'Museo',       mat: 2500, time: 28, bp: 100000, crew: 6, value: 250000,  rent: 0 },
  pista:      { name: 'Pista de hielo', mat: 1500, time: 22, bp: 100000, crew: 5, value: 150000, rent: 0 },
  surf:       { name: 'Tienda de surf', mat: 600, time: 16, bp: 125000, crew: 4, value: 100000, rent: 0 },
  cine:       { name: 'Cine',        mat: 2000, time: 26, bp: 150000, crew: 6, value: 200000,  rent: 0 },
  puerto:     { name: 'Puerto deportivo', mat: 2000, time: 26, bp: 150000, crew: 6, value: 200000, rent: 0 },
  parque:     { name: 'Parque',      mat: 200,  time: 10, bp: 20000,  crew: 2, value: 40000,   rent: 0 },
  fuente:     { name: 'Fuente',      mat: 150,  time: 8,  bp: 15000,  crew: 1, value: 30000,   rent: 0 },
  policia:    { name: 'Policía',     mat: 1200, time: 22, bp: 90000,  crew: 5, value: 180000,  rent: 0 },
  hospital:   { name: 'Hospital',    mat: 2200, time: 28, bp: 140000, crew: 7, value: 300000,  rent: 0 },
  tienda:     { name: 'Tienda',      mat: 500,  time: 14, bp: 60000,  crew: 3, value: 90000,   rent: 0 },
  inmobiliaria: { name: 'Inmobiliaria', mat: 700, time: 16, bp: 80000, crew: 3, value: 100000, rent: 0 },
  negocios:   { name: 'Centro de negocios', mat: 1500, time: 22, bp: 110000, crew: 5, value: 160000, rent: 0 },
  jardineria: { name: 'Centro de jardinería', mat: 800, time: 16, bp: 70000, crew: 3, value: 90000, rent: 0 },
  reciclaje:  { name: 'Taller de reciclaje', mat: 1000, time: 18, bp: 90000, crew: 4, value: 110000, rent: 0 },
  fabrica:    { name: 'Fábrica',     mat: 1400, time: 22, bp: 100000, crew: 5, value: 150000, rent: 0 },
  monumento:  { name: 'Monumento',   mat: 3000, time: 30, bp: 200000, crew: 7, value: 400000, rent: 0 },
  energia:    { name: 'Central solar', mat: 1300, time: 20, bp: 120000, crew: 4, value: 160000, rent: 0 },
  costmart:   { name: 'Megatienda', mat: 1500, time: 24, bp: 250000, crew: 5, value: 300000,  rent: 0 },
};
/** Sólo pueden levantarse en solares «premier» (si el nivel los tiene). */
const PREMIER_ONLY: Kind[] = ['museo', 'pista', 'surf', 'cine', 'puerto'];
const LAND = 25000, LAND_PREMIER = 60000, PREMIER_MULT = 1.25;
const ALL_KINDS = (Object.keys(BASE) as Kind[]).filter(k => k !== 'costmart');
const ISSUES: Record<IssueKind, { icon: string; text: string; base: number }> = {
  electrico: { icon: '⚡', text: 'Problema eléctrico', base: 0.03 },
  tuberia: { icon: '🚿', text: 'Tubería rota', base: 0.04 },
  techo: { icon: '🏠', text: 'Gotera en el techo', base: 0.05 },
  incendio: { icon: '🔥', text: 'Incendio', base: 0.08 },
};
const fmt = (n: number) => '$' + Math.round(n).toLocaleString('es-ES');

// ---------- estado ----------
const freshProgress = (): Progress => ({ gifts: [], best: 0, unlocked: 0, stars: [], music: true, sfx: true, vol: 0.8, calm: false, ach: [], rec: {}, ribbons: [], estars: [], stats: { coins: 0, built: 0, upgrades: 0, repairs: 0, sold: 0, castles: 0, earned: 0 } });
let progress: Progress = (() => { try { const s = localStorage.getItem(PROG_KEY); if (s) { const p = JSON.parse(s), f = freshProgress(); return { ...f, ...p, stats: { ...f.stats, ...(p.stats ?? {}) } }; } } catch { /* */ } return freshProgress(); })();
settings.music = progress.music; settings.sfx = progress.sfx; setVolume(progress.vol);
const saveProgress = () => { localStorage.setItem(PROG_KEY, JSON.stringify(progress)); document.body?.classList.toggle('calm', !!progress.calm); };

let lv: Level = makeLevel(0);
function newGame(levelId: number, casual: boolean, level?: Level, extra: Partial<Game> = {}): Game {
  lv = level ?? makeLevel(levelId);
  const P = (n: number) => n;
  const lots: Lot[] = lv.lots.map((s, i) => {
    const l: Lot = { id: i, cx: s.cx, by: s.by, v: s.v, state: s.state, kind: null, stars: 0, invested: 0, job: null, coin: 0, issue: null };
    if (s.premier) l.premier = true;
    if (s.state === 'propio') l.invested = LAND;
    if (s.state === 'venta' && s.kind) l.fsale = { kind: s.kind, stars: s.stars ?? 0, issue: s.issue };
    if (s.state === 'edif') { l.kind = s.kind!; l.stars = s.stars ?? 0; l.invested = LAND; if (s.issue) l.issue = { kind: 'techo', cost: Math.round(BASE[l.kind].value * 0.05 / 100) * 100 }; }
    return l;
  });
  if (levelId >= 8 && !extra?.mode) { // casas en ruinas (a mitad de precio, sin renta hasta restaurarlas)
    const cand = lots.filter(l => l.state === 'venta' && !l.fsale && !l.premier);
    if (cand.length > 2) { const l = cand[(levelId * 7) % cand.length]; l.fsale = { kind: levelId < 16 ? 'colonial' : levelId < 24 ? 'tudor' : 'finca', stars: 0, issue: true }; }
  }
  if (levelId >= 18 && !extra?.mode) { const cz = lots.filter(l => l.state === 'venta' && !l.fsale && !l.premier); for (let i = 0; i < Math.min(2, cz.length - 3); i++) cz[(levelId * 3 + i * 4 + 1) % cz.length].zone = true; }
  if (levelId >= 12 && !extra?.mode) { const cf = lots.filter(l => l.state === 'venta' && !l.fsale && !l.premier); for (let i = 0; i < Math.min(2, cf.length - 2); i++) cf[(levelId * 5 + i * 3) % cf.length].forest = true; }
  return { levelId, casual, money: lv.money, earned: 0, materials: lv.materials, workers: lv.workers, blueprints: [...lv.blueprints], elapsed: 0, status: 'play', lots, issueT: 50, eventT: 100, boostUntil: 0, tut: { buy: 0, build: 0, coin: 0, upgrade: 0, done: false }, ...extra };
}
let g: Game = newGame(0, false);
const hasSave = () => !!localStorage.getItem(SAVE_KEY);
let screen: 'menu' | 'levels' | 'help' | 'options' | 'pause' | 'game' | 'ach' | 'creative' | 'editor' = 'menu';
let mode: 'campaign' | 'casual' | 'expert' = 'campaign';

// ---------- reglas ----------
const P = (n: number) => Math.round(n * lv.mult / 100) * 100;
/** Paleta coherente: depende del barrio y de la clase de edificio, no del solar. */
const palOf = (k: Kind) => (lv.hood * 3 + (Object.keys(BASE) as string[]).indexOf(k)) % 4;
const landOf = (l?: Lot | null) => (l?.premier ? LAND_PREMIER : LAND);
const land = () => LAND;
const cost = (_k: Kind) => 0;
const bpCost = (k: Kind) => BASE[k].bp;
const has = (k: Kind) => g.lots.some(l => l.state === 'edif' && l.kind === k);
const crew = (k: Kind) => BASE[k].crew;
const free = () => g.workers - ((g.sickUntil ?? 0) > g.elapsed && g.workers > 1 ? 1 : 0) - g.lots.reduce((a, l) => a + (l.job ? l.job.w ?? 1 : 0), 0);
/** Paquetes de materiales: [unidades, precio]. El Aserradero reduce el precio a la mitad. */
const MAT_PACKS: [number, number][] = [[100, 10000], [250, 22500], [500, 40000], [1000, 75000], [2500, 150000], [5000, 250000]];
const matCost = (i: number) => Math.round(MAT_PACKS[i][1] * (has('aserradero') ? 0.5 : 1));
const matPrice = () => 1;
const MAX_WORKERS = 40;
const costOk = () => !g.casual && !g.mode && g.levelId >= 0 && Array.from({ length: TOTAL_LEVELS }, (_, i) => progress.stars[i] ?? 0).every(s => s >= 3);
const kindsAvail = (): Kind[] => (costOk() ? [...ALL_KINDS, 'costmart'] : ALL_KINDS);
const HIRE: Record<number, number> = { 1: 50000, 2: 90000, 3: 120000 };
const ENERGY_ON = () => !g.mode && g.levelId >= 26 || !!g.expert && g.levelId >= 26;
const powerDemand = () => g.lots.filter(o => o.state === 'edif' && o.kind && isHouse(o.kind)).length;
const powerSupply = () => 10 + 8 * g.lots.filter(o => o.state === 'edif' && o.kind === 'energia').length;
const blackout = () => ENERGY_ON() && powerDemand() > powerSupply();
const famine = () => (g.famineUntil ?? 0) > g.elapsed, drought = () => (g.droughtUntil ?? 0) > g.elapsed;
const hireCost = (n: number) => Math.round(HIRE[n] * (has('taller') ? 0.5 : 1) * (famine() ? 2 : 1));
const buildTime = (t: number) => t * (has('taller') ? 0.6 : 1) * (g.trained ? 0.8 : 1) * ((g.weather?.until ?? 0) > g.elapsed ? 1.25 : 1);
const canPermit = () => has('aserradero');
const valueMult = (l: Lot) => (l.premier ? PREMIER_MULT : 1);
/** Mejoras (como en el original): materiales = 20/40/60/80 % de la obra; la 4.ª exige permiso (se compra con Aserradero). */
const permitFee = (l: Lot) => Math.round(BASE[l.kind!].value * 0.1 / 100) * 100;
const upCost = (l: Lot) => {
  const b = BASE[l.kind!];
  return { money: l.stars === 3 ? permitFee(l) : 0, mat: Math.round(b.mat * 0.2 * (l.stars + 1)), time: buildTime(b.time * 0.5 + l.stars * 2), w: Math.min(b.crew, l.stars === 3 ? 2 : 1) };
};
const boosted = () => g.elapsed < (g.boostUntil ?? 0);
const APPEAL_ON = () => g.mode === 'creative' || (!g.mode && g.levelId >= 6);
/** Atractivo (sólo Modo Creativo): pintar/ajardinar y vecinos recreativos. */
const AP_SRC: Record<string, number> = { parque: 10, fuente: 10, monumento: 15, jardineria: 5, reciclaje: 2, fabrica: -8, energia: -2, pista: 10, puerto: 10, surf: 5, correos: 5, biblioteca: 5, museo: 5, cine: 5, taller: -5, costmart: -5 };
const neighbors = (l: Lot) => g.lots.filter(o => o !== l && Math.abs(o.by - l.by) < 90 && Math.abs(o.cx - l.cx) < 270);
const appealOf = (l: Lot): number => {
  if (!APPEAL_ON() || l.state === 'venta' || l.state === 'propio' || !l.kind || !isHouse(l.kind)) return 0;
  const dr = drought();
  let a = (l.paint ? 5 : 0) + (l.garden && !dr ? 5 : 0);
  for (const o of neighbors(l)) { if (o.state === 'edif' && o.kind) a += (dr || o.dirty) && (o.kind === 'parque' || o.kind === 'fuente') ? 0 : o.kind === 'fabrica' && o.zone ? -2 : AP_SRC[o.kind] ?? 0; if (o.forest && o.state === 'propio' && !dr) a += 3; if (o.issue && o.state === 'edif') a -= 3; }
  return Math.max(-10, Math.min(30, a));
};
const totalAppeal = () => g.lots.reduce((a, l) => a + appealOf(l), 0);
/** Renta: 750 → +20 %, +40 %, +60 %, +80 % de la base con cada estrella (rambler: 900, 1200, 1650, 2250). */
const rentBase = (l: Lot) => BASE[l.kind!].rent * (1 + 0.1 * l.stars * (l.stars + 1)) * valueMult(l);
const rentOf = (l: Lot) => (l.state === 'edif' && !l.issue && !l.selling && l.kind && isHouse(l.kind) ? Math.round(rentBase(l) * (1 + 0.02 * appealOf(l)) * (boosted() ? 2 : 1) * (famine() ? 0.7 : 1) * (blackout() ? 0.9 : 1) / 10) * 10 : 0);
const rentTotal = () => g.lots.reduce((a, l) => a + rentOf(l), 0);
const valueOf = (l: Lot) => Math.round(BASE[l.kind!].value * (1 + 0.1 * l.stars) * valueMult(l) * (1 + 0.01 * appealOf(l)) * (l.appr ? 1.06 : 1) / 100) * 100;
const sellPrice = (l: Lot) => Math.round(valueOf(l) * (l.staged ? 1.05 : 1) / 100) * 100;
/** Precio de una casa ya construida en venta. */
const fsalePrice = (l: Lot) => Math.round(BASE[l.fsale!.kind].value * (1 + 0.1 * l.fsale!.stars) * (l.fsale!.issue ? 0.5 : 0.6) / 1000) * 1000;
const offerChance = (l: Lot) => Math.min(0.85, 0.35 + 0.1 * g.lots.filter(o => o !== l && o.state === 'venta').length);
const repairCost = (l: Lot) => Math.round(l.issue!.cost * (has('taller') ? 0.75 : 1) / 100) * 100;
const deadline = () => (g.casual ? Infinity : lv.deadline);

function goalText(x: Goal) {
  switch (x.t) {
    case 'stars': return `${x.n} ${x.kind ? BASE[x.kind].name + (x.n > 1 ? (x.kind === 'mansion' ? 'es' : 's') : '') : 'casa' + (x.n > 1 ? 's' : '')} de ${x.stars}★`;
    case 'count': return `${!isHouse(x.kind) ? 'Construir ' : ''}${x.n} ${BASE[x.kind].name}${x.n > 1 && isHouse(x.kind) ? (x.kind === 'mansion' ? 'es' : 's') : ''}${x.premier ? ' en solar premier' : ''}`;
    case 'noEmpty': return 'Sin solares vacíos';
    case 'appeal': return `Atractivo total ${x.n} 🙂`;
    case 'rent': return `Renta: ${fmt(x.n)}`;
    case 'sell': return `Vender ${x.n} casa${x.n > 1 ? 's' : ''}`;
    case 'buy': return `Comprar ${x.n} casa${x.n > 1 ? 's' : ''} en venta`;
    case 'demolish': return `Demoler ${x.n} casa${x.n > 1 ? 's' : ''}`;
    case 'inspect': return `Inspeccionar ${x.n} casa${x.n > 1 ? 's' : ''}`;
    case 'workers': return `Tener ${x.n} trabajadores`;
    case 'donate': return 'Banco donando a la caridad';
    case 'permits': return `Comprar ${x.n} permisos de mejora`;
    case 'premier': return `${x.n} solares premier`;
    case 'build': return `Construir ${x.n} casas`;
    case 'repair': return `Reparar ${x.n} casas`;
    case 'cash': return `Efectivo: ${fmt(x.n)}`;
    case 'blueprint': return `Plano de ${BASE[x.kind].name}`;
  }
}
function goalOk(x: Goal) {
  switch (x.t) {
    case 'stars': return g.lots.filter(l => l.state === 'edif' && l.kind && (x.kind ? l.kind === x.kind : isHouse(l.kind)) && l.stars >= x.stars).length >= x.n;
    case 'count': return g.lots.filter(l => l.state === 'edif' && l.kind === x.kind && (!x.premier || l.premier)).length >= x.n;
    case 'noEmpty': return g.lots.every(l => l.state === 'edif' || l.state === 'obra');
    case 'appeal': return totalAppeal() >= x.n;
    case 'rent': return rentTotal() >= x.n;
    case 'sell': return (g.sold ?? 0) >= x.n;
    case 'buy': return (g.nBuy ?? 0) >= x.n;
    case 'demolish': return (g.nDemo ?? 0) >= x.n;
    case 'inspect': return (g.nInsp ?? 0) >= x.n;
    case 'workers': return g.workers >= x.n;
    case 'donate': return g.lots.some(l => l.state === 'edif' && l.kind === 'banco' && l.donate);
    case 'permits': return (g.permits ?? 0) >= x.n;
    case 'premier': return g.lots.filter(l => l.premier && l.state !== 'venta').length >= x.n;
    case 'build': return (g.nBuilt ?? 0) >= x.n;
    case 'repair': return (g.nRepair ?? 0) >= x.n;
    case 'cash': return g.money >= x.n;
    case 'blueprint': return g.blueprints.includes(x.kind);
  }
}

// ---------- logros ----------
const HOOD_GIFTS = ['Cartas del pueblo', 'Sellos raros del correo', 'Un libro antiguo', 'Llave dorada del banco', 'Cuadro del museo', 'Espuelas de plata', 'Medalla de oro de esquí', 'La corona de la isla'];
const ACH: { id: string; name: string; desc: string; ok: () => boolean }[] = [
  { id: 'primera', name: 'Primera casa', desc: 'Termina de construir una casa', ok: () => progress.stats.built >= 1 },
  { id: 'constructor', name: 'Constructor', desc: 'Termina 25 construcciones', ok: () => progress.stats.built >= 25 },
  { id: 'cobrador', name: 'Cobrador', desc: 'Cobra 50 monedas de renta', ok: () => progress.stats.coins >= 50 },
  { id: 'millonario', name: 'Millonario', desc: 'Cobra $1.000.000 en rentas', ok: () => progress.stats.earned >= 1_000_000 },
  { id: 'mejoras', name: 'Manos a la obra', desc: 'Completa 20 mejoras', ok: () => progress.stats.upgrades >= 20 },
  { id: 'cuatro', name: 'Cuatro estrellas', desc: 'Ten una casa de 4 estrellas', ok: () => screen === 'game' && g.lots.some(l => l.state === 'edif' && l.stars >= 4) },
  { id: 'castillo', name: 'Rey del pueblo', desc: 'Construye un castillo', ok: () => progress.stats.castles >= 1 },
  { id: 'reparador', name: 'Manitas', desc: 'Repara 10 problemas', ok: () => progress.stats.repairs >= 10 },
  { id: 'vendedor', name: 'Buen vendedor', desc: 'Vende 10 propiedades', ok: () => progress.stats.sold >= 10 },
  { id: 'cinco', name: 'Alcalde', desc: 'Gana 5 niveles', ok: () => progress.stars.filter(Boolean).length >= 5 },
  { id: 'tres', name: 'Perfeccionista', desc: 'Consigue 3 estrellas en un nivel', ok: () => progress.stars.some(s => s >= 3) },
  { id: 'campana', name: 'Magnate', desc: 'Gana toda la campaña', ok: () => progress.stars.filter(Boolean).length >= TOTAL_LEVELS },
];
function checkAch() {
  for (const a of ACH) if (!progress.ach.includes(a.id) && a.ok()) { progress.ach.push(a.id); saveProgress(); say(`🏆 Logro: ${a.name}`, false); sfx('star'); }
}

// ---------- compatibilidad iPad / Safari ----------
if (!(CanvasRenderingContext2D.prototype as any).roundRect) {
  (CanvasRenderingContext2D.prototype as any).roundRect = function (x: number, y: number, w: number, h: number, r: number) {
    r = Math.min(r, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
  };
}
for (const ev of ['gesturestart', 'gesturechange']) document.addEventListener(ev, e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault());
for (const ev of ['touchend', 'click', 'keydown']) addEventListener(ev, () => unlock(), { passive: true });

// ---------- DOM ----------
const $ = (id: string) => document.getElementById(id)!;
const canvas = $('c') as HTMLCanvasElement, ctx = canvas.getContext('2d')!;
const top = $('top'), bottom = $('bottom'), overlay = $('overlay'), screenEl = $('screen'), hintEl = $('hint');
type Tab = 'money' | 'workers' | 'mats' | 'plans';
let tab: Tab = 'money';
let selected: Lot | null = null;
let panelCollapsed = window.innerHeight < 520; // en pantallas bajas el panel arranca plegado para ver más mapa
let sellArm = -1, sellTimer: number | undefined, demoArm = -1, demoTimer: number | undefined;
let speed = 1;
const floats: { x: number; y: number; txt: string; t: number }[] = [];
let toastH: number | undefined;
// ---------- personajes: alcalde y capataz (originales) ----------
const MAYORS = [['Lucía Herrera', '#5a3a22'], ['Mateo Rivas', '#222'], ['Carmen Ortega', '#b5651d'], ['Andrés Salgado', '#6a6a72'], ['Elena Duarte', '#2a1a12'], ['Pablo Montes', '#8a5a2a'], ['Sofía Valdés', '#c9a227'], ['Ramón Ibarra', '#3a2a22']];
function avatarSVG(kind: 'mayor' | 'foreman', i = 0): string {
  const hair = MAYORS[i % MAYORS.length][1], skin = ['#f2c9a0', '#e8b88a', '#d9a577'][i % 3];
  const hat = kind === 'foreman' ? '<path d="M14 36c0-14 8-20 18-20s18 6 18 20z" fill="#f5c518" stroke="#a07a00" stroke-width="1.5"/><rect x="10" y="35" width="44" height="5" rx="2.5" fill="#e0a800" stroke="#a07a00" stroke-width="1.2"/>' : `<path d="M15 34c0-14 7-19 17-19s17 5 17 19c-4-8-10-10-17-10s-13 2-17 10z" fill="${hair}"/>`;
  const stache = kind === 'foreman' ? '<path d="M22 47c4-3 7-1 10 0 3-1 6-3 10 0-3 5-7 4-10 2-3 2-7 3-10-2z" fill="#4a3322"/>' : '<path d="M25 49q7 6 14 0" stroke="#a0463a" stroke-width="2" fill="none" stroke-linecap="round"/>';
  return `<svg viewBox="0 0 64 64" width="100%" height="100%"><defs><clipPath id="cp${kind}${i}"><circle cx="32" cy="32" r="28"/></clipPath></defs><circle cx="32" cy="32" r="30" fill="#e8b83a"/><circle cx="32" cy="32" r="28" fill="${kind === 'foreman' ? '#8fc4e8' : '#9fd0ee'}"/><g clip-path="url(#cp${kind}${i})"><path d="M6 66c2-14 12-18 26-18s24 4 26 18z" fill="${kind === 'foreman' ? '#e8761f' : '#2f4a7a'}"/>${kind === 'mayor' ? '<path d="M28 48l4 8 4-8z" fill="#fff"/><path d="M31 49h2l1 6-2 3-2-3z" fill="#c0392b"/>' : '<rect x="20" y="52" width="24" height="4" fill="#f5c518" opacity=".8"/>'}<ellipse cx="32" cy="38" rx="13" ry="15" fill="${skin}"/>${hat}<circle cx="26.5" cy="38" r="1.7" fill="#222"/><circle cx="37.5" cy="38" r="1.7" fill="#222"/><path d="M22 33q4-3 8 0M34 33q4-3 8 0" stroke="${kind === 'foreman' ? '#4a3322' : hair}" stroke-width="1.6" fill="none"/>${stache}</g><circle cx="32" cy="32" r="29" fill="none" stroke="#b8860b" stroke-width="2"/></svg>`;
}
let npcTemp: { who: 'mayor' | 'foreman'; text: string; until: number } | null = null, npcKey = '';
let introOpen = false;
const mayorIdx = () => (g.levelId >= 0 && !g.mode ? hoodOf(g.levelId) : 0);
function npcSay(who: 'mayor' | 'foreman', text: string, ms = 4200) { npcTemp = { who, text, until: performance.now() + ms }; }
function say(msg: string, bad = true, ms = 2200) {
  const t = $('toast'); t.textContent = msg; t.style.display = 'block'; if (bad) sfx('error');
  clearTimeout(toastH); toastH = window.setTimeout(() => (t.style.display = 'none'), ms);
}

// ---------- cámara ----------
const VM = 180; // margen vertical extra del fondo (se refleja) para que nunca se vean franjas vacías
const bg = document.createElement('canvas'); bg.width = (WORLD_W + 2 * MARGIN) * 2; bg.height = (WORLD_H + 2 * VM) * 2;
const bgc = bg.getContext('2d')!;
function paintLevelBg() {
  bgc.setTransform(1, 0, 0, 1, 0, 0); bgc.clearRect(0, 0, bg.width, bg.height); bgc.setTransform(2, 0, 0, 2, MARGIN * 2, VM * 2);
  setTheme(lv.theme); paintBackground(bgc, g.lots.map(l => ({ x: l.cx, y: l.by })), lv.theme);
  try { // color medio del borde para tintar el fondo de la página y la barra del navegador
    const px = bgc.getImageData(Math.round(bg.width * 0.2), Math.round((VM + WORLD_H - 30) * 2), Math.round(bg.width * 0.6), 4).data; let r = 0, gg = 0, b = 0, n = 0;
    for (let i = 0; i < px.length; i += 4) { r += px[i]; gg += px[i + 1]; b += px[i + 2]; n++; }
    const col = `rgb(${Math.round(r / n * 0.8)},${Math.round(gg / n * 0.8)},${Math.round(b / n * 0.8)})`;
    document.documentElement.style.background = col; document.body.style.background = col;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', '#' + [r, gg, b].map(v => Math.round(v / n * 0.8).toString(16).padStart(2, '0')).join(''));
  } catch { /* ignora */ }
  // refleja el borde superior e inferior hacia los márgenes verticales
  const w2 = bg.width, v2 = VM * 2, h2 = WORLD_H * 2;
  bgc.setTransform(1, 0, 0, 1, 0, 0);
  bgc.save(); bgc.translate(0, v2); bgc.scale(1, -1); bgc.drawImage(bg, 0, v2, w2, v2, 0, 0, w2, v2); bgc.restore();
  bgc.save(); bgc.translate(0, v2 + h2 + v2); bgc.scale(1, -1); bgc.drawImage(bg, 0, v2 + h2 - v2, w2, v2, 0, 0, w2, v2); bgc.restore();
}
const view = { s: 1, ox: 0, oy: 0, fit: 1, x: 0, y: 0, w: 0, h: 0 };
let W = 0, H = 0, dpr = 1;
const TIPS = ['Mejora las casas con pintura, suelo, baño y cortinas: cada mejora sube la renta.', 'Toca las monedas junto a cada casa para cobrar la renta.', 'Contrata más trabajadores para construir varias casas a la vez.', 'Los solares premier rentan un 25% más, pero cuestan más.', 'Un aserradero reduce el precio de los materiales a la mitad.', 'Vende una casa débil y construye una mejor en su lugar.'];
function measureGap() { const a = document.getElementById('probe')?.getBoundingClientRect().height ?? 0, b = document.getElementById('probe2')?.getBoundingClientRect().height ?? 0; const gap = Math.max(0, Math.min(120, Math.round(a - b))); document.documentElement.style.setProperty('--gap', gap + 'px'); }
function layoutView(reset = false) {
  measureGap();
  dpr = Math.min(window.devicePixelRatio || 1, 2); W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = W * dpr; canvas.height = H * dpr; }
  const inGame = screen === 'game' || screen === 'pause' || screen === 'editor';
  view.x = 0; view.y = inGame ? top.offsetHeight : 0; view.w = W; view.h = H - view.y - (inGame ? bottom.offsetHeight : 0);
  view.fit = Math.min(view.w / WORLD_W, view.h / WORLD_H);
  if (reset || !view.s || view.s < view.fit) {
    view.s = view.fit * (view.w < 900 || view.h < 380 ? 1.8 : 1);
    view.ox = view.x + view.w / 2 - (WORLD_W / 2) * view.s; view.oy = view.y + view.h / 2 - (WORLD_H / 2) * view.s;
  }
  clampCam();
}
// al seleccionar un solar (o cambiar la altura del panel) desplaza el mapa para que no quede tapado por el panel
let ensureKey = '';
function ensureSelectedVisible() {
  if (!selected) { ensureKey = ''; return; }
  const k = selected.id + ':' + Math.round(view.h); if (k === ensureKey) return; ensureKey = k;
  const sy = view.oy + (selected.by - 30) * view.s, top = view.y + 60, bot = view.y + view.h - 12;
  if (sy < top) view.oy += top - sy; else if (sy > bot) view.oy += bot - sy; else return;
  clampCam();
}
function clampCam() {
  const ww = (WORLD_W + 2 * MARGIN) * view.s, wh = (WORLD_H + 2 * VM) * view.s, m = MARGIN * view.s, vm = VM * view.s;
  view.ox = ww <= view.w ? view.x + m + (view.w - ww) / 2 : Math.min(view.x + m, Math.max(view.x + view.w - ww + m, view.ox));
  view.oy = wh <= view.h ? view.y + (view.h - wh) / 2 + vm : Math.min(view.y + vm, Math.max(view.y + view.h - wh + vm, view.oy));
}
const toWorld = (sx: number, sy: number) => ({ x: (sx - view.ox) / view.s, y: (sy - view.oy) / view.s });

// ---------- flujo de pantallas ----------
function begin() { selected = null; tab = 'money'; speed = 1; paintLevelBg(); go('game'); layoutView(true); uiKey = ''; startMusic(); }
function startLevel(id: number, casual: boolean, expert = false) { g = expert ? newGame(id, false, makeExpert(id), { expert: true }) : newGame(id, casual); begin(); if (!casual && !navigator.webdriver) showIntro(); }
function startChallenge(n: number) { g = newGame(1000 + n, false, makeChallenge(n), { mode: 'challenge', round: n }); begin(); }
function startCreative(theme: Theme) { g = newGame(-1, true, makeCreative(theme), { mode: 'creative', theme }); begin(); }
// ---------- editor de niveles ----------
let ed: EditorData = defaultEditor(), edKey = '';
const CYCLE: ('venta' | 'propio' | Kind)[] = ['venta', 'propio', 'rancho', 'colonial', 'tudor', 'finca', 'mansion', 'castillo', 'taller', 'aserradero', 'banco', 'parque', 'fuente'];
function rebuildEditor(repaint: boolean) {
  g = newGame(-2, true, editorLevel(ed), { mode: 'editor' }); g.workers = 0; selected = null; edKey = ''; if (repaint) paintLevelBg();
}
function openEditor() { ed = defaultEditor(); rebuildEditor(true); go('editor'); startMusic(); }
function startCustom(d: EditorData) { g = newGame(-2, false, editorLevel(d), { mode: 'custom', custom: JSON.parse(JSON.stringify(d)) }); begin(); }
const EKINDS = ['verano', 'lago', 'otono', 'nieve', 'desierto', 'costa'] as Theme[];
function editorUI() {
  const key = JSON.stringify(ed); if (key === edKey) return; edKey = key;
  const st = (label: string, a: string, val: string) => `<span class="edrow"><b>${label}</b><button data-ed="${a}-">−</button><span>${val}</span><button data-ed="${a}+">+</button></span>`;
  bottom.innerHTML = `<div class="body ed"><div class="info"><h3>Editor de niveles</h3><p>Toca un solar para cambiar su contenido (en venta → vacío → cada edificio).</p>
    <div class="btns">${EKINDS.map(t => `<button data-ed="theme:${t}" class="${ed.theme === t ? 'alt' : ''}">${({ verano: '🌳', lago: '🏞️', otono: '🍂', nieve: '❄️', desierto: '🌵', costa: '🌴' } as Record<string, string>)[t]}</button>`).join('')}</div>
    <div class="edgrid">${st('Renta', 'rent', fmt(ed.rent))}${st('Casas', 'ns', String(ed.nStars))}${st('Estrellas', 'st', String(ed.stars))}${st('Tiempo', 't', fmtTime(ed.deadline))}${st('Dinero', 'm', fmt(ed.money))}<span class="edrow"><button data-ed="vac" class="${ed.noEmpty ? 'alt' : ''}">${ed.noEmpty ? '☑' : '☐'} Sin solares vacíos</button></span></div>
    <div class="btns"><button class="alt" data-ed="play">▶ Jugar</button><button data-ed="code">📋 Copiar código</button><button data-ed="load">📥 Cargar código</button><button class="bad" data-ed="exit">Salir</button></div></div></div>`;
}
function editorAct(a: string) {
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  if (a.startsWith('theme:')) { ed.theme = a.slice(6) as Theme; rebuildEditor(true); return; }
  switch (a) {
    case 'rent-': ed.rent = clamp(ed.rent - 2500, 2500, 500000); break; case 'rent+': ed.rent = clamp(ed.rent + 2500, 2500, 500000); break;
    case 'ns-': ed.nStars = clamp(ed.nStars - 1, 1, 15); break; case 'ns+': ed.nStars = clamp(ed.nStars + 1, 1, 15); break;
    case 'st-': ed.stars = clamp(ed.stars - 1, 1, 4); break; case 'st+': ed.stars = clamp(ed.stars + 1, 1, 4); break;
    case 't-': ed.deadline = clamp(ed.deadline - 60, 120, 1800); break; case 't+': ed.deadline = clamp(ed.deadline + 60, 120, 1800); break;
    case 'm-': ed.money = clamp(ed.money - 10000, 0, 5_000_000); break; case 'm+': ed.money = clamp(ed.money + 10000, 0, 5_000_000); break;
    case 'vac': ed.noEmpty = !ed.noEmpty; break;
    case 'play': startCustom(ed); return;
    case 'code': { const code = btoa(unescape(encodeURIComponent(JSON.stringify(ed)))); navigator.clipboard?.writeText(code).then(() => say('Código del nivel copiado', false)).catch(() => window.prompt('Copia el código:', code)); if (!navigator.clipboard) window.prompt('Copia el código:', code); return; }
    case 'load': { const code = window.prompt('Pega el código del nivel:'); if (!code) return; try { const d = JSON.parse(decodeURIComponent(escape(atob(code.trim())))) as EditorData; if (!Array.isArray(d.lots) || !d.theme) throw new Error('x'); ed = { ...defaultEditor(), ...d }; rebuildEditor(true); } catch { say('Código no válido'); } return; }
    case 'exit': go('menu'); return;
  }
  edKey = '';
}
function restartCurrent() { if (g.mode === 'custom') startCustom(g.custom!); else if (g.mode === 'challenge') startChallenge(g.round ?? 0); else if (g.mode === 'creative') startCreative(g.theme ?? 'verano'); else startLevel(g.levelId, g.casual); }
function resume() {
  try { g = JSON.parse(localStorage.getItem(SAVE_KEY)!) as Game; lv = g.mode === 'custom' ? editorLevel(g.custom!) : g.mode === 'challenge' ? makeChallenge(g.round ?? 0) : g.mode === 'creative' ? makeCreative(g.theme ?? 'verano') : g.expert ? makeExpert(g.levelId) : makeLevel(g.levelId); } catch { return startLevel(0, false); }
  selected = null; paintLevelBg(); go('game'); layoutView(true); uiKey = ''; startMusic();
}
function exportSave() {
  const code = btoa(unescape(encodeURIComponent(JSON.stringify({ progress, game: localStorage.getItem(SAVE_KEY) }))));
  navigator.clipboard?.writeText(code).then(() => say('Código copiado al portapapeles', false)).catch(() => window.prompt('Copia tu código de guardado:', code));
  if (!navigator.clipboard) window.prompt('Copia tu código de guardado:', code);
}
function importSave() {
  const code = window.prompt('Pega tu código de guardado:'); if (!code) return;
  try {
    const d = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
    if (!d.progress || typeof d.progress.unlocked !== 'number') throw new Error('formato');
    localStorage.setItem(PROG_KEY, JSON.stringify(d.progress)); if (d.game) localStorage.setItem(SAVE_KEY, d.game); location.reload();
  } catch { say('Código no válido'); }
}
function saveNow() { if (g && g.status === 'play' && (screen === 'game' || screen === 'pause')) localStorage.setItem(SAVE_KEY, JSON.stringify(g)); }
window.addEventListener('pagehide', saveNow);
// ---------- PWA: instalación, pantalla siempre activa y silencio al salir de la app ----------
let installEv: any = null, wake: any = null, wakeTry = 0;
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || (navigator as any).standalone === true;
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const canInstall = () => !isStandalone() && (!!installEv || isIOS());
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; if (screen === 'menu') renderScreen(); });
window.addEventListener('appinstalled', () => { installEv = null; if (screen === 'menu') renderScreen(); });
async function keepAwake() { try { if (document.visibilityState === 'visible' && screen === 'game' && !wake && 'wakeLock' in navigator && performance.now() - wakeTry > 5000) { wakeTry = performance.now(); wake = await (navigator as any).wakeLock.request('screen'); wake.addEventListener('release', () => (wake = null)); } } catch { wake = null; } }
function installApp() {
  if (installEv) { installEv.prompt(); installEv.userChoice?.finally?.(() => { installEv = null; renderScreen(); }); }
  else say('En Safari: toca Compartir ⬆️ y luego «Añadir a pantalla de inicio»', false, 6000);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { saveNow(); suspendAudio(true); } else { suspendAudio(false); keepAwake(); } });
function go(s: typeof screen) {
  saveNow();
  screen = s; document.body.dataset.screen = s; overlay.style.display = 'none';
  renderScreen(); requestAnimationFrame(() => layoutView(s === 'game' || s === 'editor'));
}
const sStars = (id: number) => progress.stars[id] ?? 0;
function renderScreen() {
  if (screen === 'game' || screen === 'editor') { screenEl.style.display = 'none'; return; }
  screenEl.style.display = 'flex';
  let h = '';
  if (screen === 'menu') {
    const totStars = progress.stars.reduce((a, b) => a + (b || 0), 0), done = progress.stars.filter(Boolean).length;
    const ring = (pct: number, col: string, big: string, small: string) => { const r = 44, C = 2 * Math.PI * r; return `<div class="rcard"><svg viewBox="0 0 110 110"><circle cx="55" cy="55" r="${r}" class="rbg"/><circle cx="55" cy="55" r="${r}" class="rfg" stroke="${col}" stroke-dasharray="${(C * Math.min(1, pct)).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 55 55)"/><text x="55" y="62" text-anchor="middle">${big}</text></svg><small>${small}</small></div>`; };
    const nextId = Math.min(progress.unlocked, TOTAL_LEVELS - 1), nl = makeLevel(nextId);
    const dk = (m: string, ico: string, label: string, sub: string, cls = '') => `<button class="dk ${cls}" data-m="${m}"><i>${ico}</i><b>${label}</b><small>${sub}</small></button>`;
    h = `<div class="hub">
      <section class="hl">
        <div class="paper mission"><span class="pin"></span><small>MISIÓN ACTUAL</small><h3>${HOODS[hoodOf(nextId)].name}<em>Nivel ${nextId + 1}</em></h3>
          <ul class="mg">${nl.goals.slice(0, 4).map(x => '<li>' + goalText(x) + '</li>').join('')}</ul></div>
        <div class="paper tip"><span class="pin"></span><small>💡 CONSEJO</small><p>${TIPS[(done + totStars) % TIPS.length]}</p></div>
      </section>
      <section class="hc">
        <div class="sign"><div class="rope l"></div><div class="rope r"></div><h1><span>BUILD</span><i>a</i><span>TOWN</span></h1><p>Compra solares · construye · cobra rentas</p></div>
        <button class="bigplay" data-m="${hasSave() ? 'continue' : 'campaign'}"><i>▶</i><span><b>${hasSave() ? 'CONTINUAR' : 'JUGAR'}</b><small>${HOODS[hoodOf(nextId)].name} · Nivel ${nextId + 1}</small></span></button>
      </section>
      <section class="hr">
        <div class="paper prog"><span class="pin"></span><small>TU PROGRESO</small><div class="rings">${ring(done / TOTAL_LEVELS, '#3aa24a', done + '/' + TOTAL_LEVELS, 'NIVELES')}${ring(totStars / (TOTAL_LEVELS * 3), '#e8a313', totStars + '', 'ESTRELLAS')}${ring(progress.ach.length / ACH.length, '#3a82d6', progress.ach.length + '/' + ACH.length, 'LOGROS')}</div></div>
      </section>
      <nav class="dock">${dk('campaign', '🏘️', 'Campaña', '35 niveles', 'g')}${dk('casual', '☀️', 'Casual', 'Sin tiempo', 'b')}${dk('expert', '🔥', 'Experto', progress.estars.filter(Boolean).length + '/' + TOTAL_LEVELS, 'o')}${dk('challenge', '♾️', 'Desafío', progress.best ? 'Ronda ' + progress.best : 'Sin fin', 'r')}${dk('creative', '🎨', 'Creativo', 'Sin límites', 'p')}${dk('editor', '🛠️', 'Editor', 'Tus niveles', 'o')}
        <span class="dsep"></span>${dk('ach', '🏆', 'Logros', progress.ach.length + '/' + ACH.length, 'y')}${dk('help', '❓', 'Ayuda', 'Guía', 't')}${dk('options', '⚙️', 'Ajustes', 'Sonido', 'w')}${canInstall() ? dk('install', '📲', 'Instalar', 'App', 'y') : ''}</nav>
    </div>`;
  }
  else if (screen === 'levels') {
    const totStars = progress.stars.reduce((a, b) => a + (b || 0), 0);
    h = `<div class="lvscreen"><div class="lvhead"><button class="round" data-m="menu">‹</button><h2>${mode === 'campaign' ? 'CAMPAÑA' : mode === 'expert' ? 'CAMPAÑA EXPERTA' : 'MODO CASUAL'}</h2>${mode === 'campaign' ? `<span class="chip">⭐ ${totStars}/${TOTAL_LEVELS * 3}</span>` : '<span class="chip">∞ sin tiempo</span>'}</div><div class="hoods">` + HOODS.map((hd, hi) => `<div class="hood ${hd.theme}"><div class="hh"><b>${hd.name}</b><small>${hd.blurb}</small></div><div class="lvls">${Array.from({ length: HOOD_SIZES[hi] }, (_, j) => {
      const id = hoodStart(hi) + j, locked = mode === 'campaign' ? id > progress.unlocked : mode === 'expert' ? sStars(id) === 0 : false, st = mode === 'expert' ? (progress.estars[id] ?? 0) : sStars(id), cur = mode === 'campaign' && id === progress.unlocked;
      return `<button class="lvb ${locked ? 'lock' : ''} ${cur ? 'cur' : ''} ${st ? 'done' : ''}" ${locked ? 'disabled' : ''} data-lv="${id}"><b>${locked ? '🔒' : j + 1}</b><small>${(mode === 'campaign' || mode === 'expert') && !locked ? '★'.repeat(st) + '<u>' + '★'.repeat(3 - st) + '</u>' : mode === 'casual' && progress.rec['c' + id] ? fmtTime(progress.rec['c' + id].t) : ''}</small>${progress.ribbons.includes(id) && mode === 'campaign' ? '<span class="rib">🎀</span>' : ''}</button>`;
    }).join('')}</div></div>`).join('') + `</div></div>`;
  } else if (screen === 'ach') h = `<div class="card help"><h2>Logros</h2><ul class="ach">${ACH.map(a => { const on = progress.ach.includes(a.id); return `<li class="${on ? 'on' : ''}">${on ? '🏆' : '🔒'} <b>${a.name}</b> — ${a.desc}</li>`; }).join('')}</ul><h3 class="coll">🎁 Colección de los alcaldes</h3><div class="gifts">${HOODS.map((hd, i) => { const got = progress.gifts.includes(HOOD_GIFTS[i]); return `<div class="gf ${got ? 'on' : ''}"><span>${got ? '🎁' : '🔒'}</span><div><b>${got ? HOOD_GIFTS[i] : '???'}</b><small>${MAYORS[i][0]} · ${hd.name}</small><small>${hd.blurb}</small></div></div>`; }).join('')}</div><p class="sub">🎀 Cintas doradas: ${progress.ribbons.length} (termina un nivel con el 60 % del tiempo sobrante)</p><button class="alt" data-m="menu">← Volver</button></div>`;
  else if (screen === 'creative') h = `<div class="card"><h2>Modo Creativo</h2><p class="sub">Dinero casi ilimitado, sin metas ni tiempo. Elige un paisaje:</p>${(['verano', 'lago', 'otono', 'nieve', 'desierto', 'costa'] as Theme[]).map(t => `<button data-th="${t}">${({ verano: '🌳 Verano', lago: '🏞️ Lago', otono: '🍂 Otoño', nieve: '❄️ Nieve', desierto: '🌵 Desierto', costa: '🌴 Costa' } as Record<string, string>)[t]}</button>`).join('')}<button class="alt" data-m="menu">← Volver</button></div>`;
  else if (screen === 'help') h = `<div class="card help"><h2>Cómo jugar</h2><ul>
    <li>🏷️ Toca un solar <b>SE VENDE</b> para comprarlo, y luego elige una casa para <b>construir</b>.</li>
    <li>🔨 Cada obra usa un <b>trabajador</b> y <b>materiales</b>. Contrata y compra más en las pestañas de abajo.</li>
    <li>⭐ <b>Mejora</b> las casas hasta 4 estrellas: pagan más renta (la 4.ª requiere permiso).</li>
    <li>🪙 Toca las <b>monedas</b> junto a cada casa para cobrar la renta.</li>
    <li>🔧 Si una casa tiene un problema, no paga renta hasta que la repares.</li>
    <li>🏭 El <b>Taller</b> acelera obras, el <b>Aserradero</b> abarata materiales y el <b>Banco</b> te paga intereses por tu dinero.</li>
    <li>🎯 Cumple todas las <b>metas</b> de arriba antes de que se acabe el reloj. Cuanto más rápido, más estrellas.</li>
    <li>🖐️ Arrastra para mover el mapa; pellizca o usa la rueda para acercar.</li></ul><button class="alt" data-m="menu">← Volver</button></div>`;
  else if (screen === 'options') h = `<div class="card"><h2>Opciones</h2>
    <button data-o="music">Música: ${settings.music ? 'Sí' : 'No'}</button><button data-o="sfx">Efectos: ${settings.sfx ? 'Sí' : 'No'}</button>
    <div class="row"><button data-o="vol-">−</button><span>Volumen ${Math.round(settings.vol * 100)}%</span><button data-o="vol+">+</button></div>
    <button data-o="calm">Animaciones ambientales: ${progress.calm ? 'No' : 'Sí'}</button>
    <button data-o="export">Exportar partida</button><button data-o="import">Importar partida</button>
    <button class="bad" data-o="reset">Borrar progreso</button><button class="alt" data-m="${prevScreen}">← Volver</button></div>`;
  else if (screen === 'pause') h = `<div class="card"><h2>Pausa</h2><button data-m="resumeGame">Reanudar</button><button data-m="restart">Reiniciar nivel</button><button data-o="music">Música: ${settings.music ? 'Sí' : 'No'}</button><button data-o="sfx">Efectos: ${settings.sfx ? 'Sí' : 'No'}</button><button class="alt" data-m="exit">Salir al menú</button></div>`;
  screenEl.innerHTML = h;
}
let prevScreen: 'menu' | 'pause' = 'menu';
screenEl.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button'); if (!b) return;
  unlock(); sfx('click'); const d = b.dataset;
  if (d.th) startCreative(d.th as Theme);
  else if (d.lv) startLevel(+d.lv, mode === 'casual', mode === 'expert');
  else if (d.o === 'music') { setMusic(!settings.music); progress.music = settings.music; saveProgress(); renderScreen(); }
  else if (d.o === 'vol-' || d.o === 'vol+') { setVolume(settings.vol + (d.o === 'vol+' ? 0.1 : -0.1)); progress.vol = settings.vol; saveProgress(); sfx('click'); renderScreen(); }
  else if (d.o === 'calm') { progress.calm = !progress.calm; saveProgress(); renderScreen(); }
  else if (d.o === 'export') exportSave();
  else if (d.o === 'import') importSave();
  else if (d.o === 'sfx') { settings.sfx = !settings.sfx; progress.sfx = settings.sfx; saveProgress(); renderScreen(); }
  else if (d.o === 'reset') { if (b.dataset.sure) { progress = freshProgress(); setVolume(0.8); localStorage.removeItem(SAVE_KEY); saveProgress(); renderScreen(); } else { b.dataset.sure = '1'; b.textContent = '¿Seguro? Toca otra vez'; } }
  else switch (d.m) {
    case 'continue': resume(); break;
    case 'campaign': mode = 'campaign'; go('levels'); break;
    case 'casual': mode = 'casual'; go('levels'); break;
    case 'expert': mode = 'expert'; go('levels'); break;
    case 'challenge': startChallenge(0); break;
    case 'creative': go('creative'); break;
    case 'editor': openEditor(); break;
    case 'help': go('help'); break;
    case 'ach': go('ach'); break;
    case 'options': prevScreen = 'menu'; go('options'); break;
    case 'install': installApp(); break;
    case 'menu': go('menu'); break;
    case 'resumeGame': go('game'); break;
    case 'restart': restartCurrent(); break;
    case 'exit': localStorage.setItem(SAVE_KEY, JSON.stringify(g)); go('menu'); break;
  }
});

// ---------- bucle ----------
let rentT = 0, taxT = 0, saveT = 0, last = performance.now(), tutT = 0;
function tick(dt: number) {
  if (screen !== 'game' || g.status !== 'play') return;
  g.elapsed += dt;
  for (const l of g.lots) if (l.job) {
    l.job.t -= dt; l.job.age = (l.job.age ?? 0) + dt;
    if (l.job.t <= 0) {
      const S = progress.stats;
      if (l.job.type === 'upgrade') { l.stars++; l.insp = false; g.tut.upgrade++; S.upgrades++; } else if (l.job.type === 'repair') { l.issue = null; S.repairs++; g.nRepair = (g.nRepair ?? 0) + 1; } else { S.built++; if (l.kind && isHouse(l.kind)) g.nBuilt = (g.nBuilt ?? 0) + 1; if (l.kind === 'castillo') S.castles++; }
      l.job = null; l.state = 'edif'; sfx(l.stars > 0 ? 'star' : 'done'); checkAch();
    }
  }
  for (const l of g.lots) if (l.selling) { l.selling.t -= dt; if (l.selling.t <= 0) act.finishSale(l); }
  if (g.delivery) { g.delivery.t -= dt; if (g.delivery.t <= 0) { g.materials += g.delivery.n; say(`Llegaron ${g.delivery.n} materiales`, false); g.delivery = undefined; sfx('done'); } }
  rentT += dt; taxT += dt; g.issueT -= dt; g.eventT = (g.eventT ?? 100) - dt;
  if (rentT >= RENT_EVERY) { rentT = 0; { const hs = g.lots.filter(o => o.state === 'edif' && o.kind && isHouse(o.kind)).length; for (const o of g.lots) { if (o.state !== 'edif') continue; if (o.kind === 'reciclaje') { g.materials += 30; } else if (o.kind === 'fabrica') { g.money += 3000; g.earned += 3000; } }
    if (blackout()) say('⚡ Apagón parcial: faltan centrales solares (rentas −10 %)', false);
    for (const o of g.lots) if (o.state === 'edif' && o.kind === 'tienda' && !o.help && !o.issue) { const p = 400 * hs; g.money += p; g.earned += p; } } const banks = g.lots.filter(l => l.state === 'edif' && l.kind === 'banco' && !l.donate).length; if (banks && g.money > 0) { let mu = 0; for (let b = 0; b < banks; b++) mu += Math.pow(0.6, b); const i = Math.min(g.money * 0.02, 25000) * mu; g.money += i; g.earned += i; } if (has('costmart')) { const cm = 25000; g.money += cm; g.earned += cm; g.materials += 100; } for (const l of g.lots) { const r = rentOf(l); if (r && l.coin < r * 3) l.coin += r; } }
  if (taxT >= TAX_EVERY) { taxT = 0; if (!g.lots.some(l => l.state === 'edif' && l.kind === 'banco' && l.donate)) g.money -= Math.round(g.lots.reduce((a, l) => a + (l.state === 'edif' && l.kind ? BASE[l.kind].value * 0.004 : l.state === 'propio' ? 100 : 0), 0) / 100) * 100; }
  if (g.issueT <= 0) {
    g.issueT = 45 + Math.random() * 40;
    const c = g.lots.filter(l => l.state === 'edif' && l.kind && isHouse(l.kind) && !l.issue && !l.insp && !l.selling);
    if (c.length > 1) { const l = c[Math.floor(Math.random() * c.length)], k = (['electrico', 'tuberia', 'techo'] as IssueKind[])[Math.floor(Math.random() * 3)]; l.issue = { kind: k, cost: Math.round(BASE[l.kind!].value * ISSUES[k].base / 100) * 100 }; l.coin = 0; say(`¡${ISSUES[k].text} en una casa!`); }
  }
  g.dirtT = (g.dirtT ?? 60) - dt;
  if (g.dirtT <= 0) { g.dirtT = 50 + Math.random() * 40; const ps = g.lots.filter(o => o.state === 'edif' && o.kind === 'parque' && !o.dirty); if (ps.length) { if (has('jardineria')) { /* el centro lo mantiene */ } else { const o = ps[Math.floor(Math.random() * ps.length)]; o.dirty = true; say('🧹 Un parque está sucio: no da atractivo hasta limpiarlo. Un Centro de jardinería lo evitaría', false); } } }
  if (has('jardineria')) for (const o of g.lots) o.dirty = false;
  g.helpT = (g.helpT ?? 80) - dt;
  if (g.helpT <= 0) { g.helpT = 90 + Math.random() * 60; if (!has('negocios')) { const sh = g.lots.filter(o => o.state === 'edif' && o.kind === 'tienda' && !o.help); if (sh.length) { const o = sh[Math.floor(Math.random() * sh.length)]; o.help = true; o.helpT = 90; say('🏷️ Una tienda busca empleado: sin ingresos hasta cubrir el puesto'); } } }
  for (const o of g.lots) if (o.help) { o.helpT = (o.helpT ?? 90) - dt; if (o.helpT <= 0) { o.help = false; say('La tienda contrató a alguien', false); } }
  g.wxT = (g.wxT ?? 110) - dt;
  if (g.wxT <= 0) { g.wxT = 150 + Math.random() * 90; if (lv.theme !== 'desierto') { g.weather = { k: lv.theme === 'nieve' ? 'snow' : 'rain', until: g.elapsed + 45 }; say(g.weather.k === 'snow' ? '❄️ Nevada: las obras tardan un 25 % más' : '🌧️ Lluvia: las obras tardan un 25 % más', false); } }
  g.mailT = (g.mailT ?? 70) - dt;
  if (g.mailT <= 0) { g.mailT = 70 + Math.random() * 50; if (has('correos')) { const r = [3000, 5000, 8000, 12000, 15000][Math.floor(Math.random() * 5)]; g.money += r; g.earned += r; say(`✉️ Carta del correo: cheque de ${fmt(r)}`, false); sfx('coin'); } }
  if (g.eventT <= 0) {
    g.eventT = 100 + Math.random() * 60;
    const rr = Math.random();
    if (rr < 0.28) { g.boostUntil = g.elapsed + 30; say('🔥 ¡Auge inmobiliario! Rentas x2 durante 30 s', false); sfx('star'); }
    else if (rr < 0.5) {
      const types = ['fire', 'noise', 'medical'] as const, ty = types[Math.floor(Math.random() * 3)];
      if (ty === 'fire') { if (has('bomberos')) say('🔥 ¡Incendio! Los bomberos lo apagaron a tiempo', false); else { const c = g.lots.filter(l => l.state === 'edif' && l.kind && isHouse(l.kind) && !l.issue && !l.selling); if (c.length) { const l = c[Math.floor(Math.random() * c.length)]; l.issue = { kind: 'incendio', cost: Math.round(BASE[l.kind!].value * ISSUES.incendio.base / 100) * 100 }; l.coin = 0; say('🔥 ¡Incendio en una casa! Construye Bomberos para evitarlos'); } } }
      else if (ty === 'noise') { if (has('policia')) say('🚓 Vecinos ruidosos: la policía lo resolvió', false); else { g.money -= 4000; say('Vecinos ruidosos: multa de $4.000. Una Policía lo evitaría'); } }
      else { if (has('hospital')) say('🚑 Urgencia médica atendida en el hospital', false); else if (g.workers > 1) { g.sickUntil = g.elapsed + 45; say('🚑 Un trabajador cayó enfermo 45 s. Un Hospital lo evitaría'); } }
    }
    else if (rr < 0.6) { if (g.workers > 1) { g.sickUntil = g.elapsed + 40; say('Un trabajador enfermó y descansa 40 s'); } }
    else if (rr < 0.7 && (g.levelId >= 6 || g.mode)) { g.famineUntil = g.elapsed + 50; say('🌾 Hambruna: las rentas bajan un 30 % y contratar cuesta el doble durante 50 s'); }
    else if (rr < 0.8 && (g.levelId >= 6 || g.mode)) { g.droughtUntil = g.elapsed + 60; say('☀️ Sequía: jardines, parques y bosques no dan atractivo durante 60 s'); }
    else {
      const bad = g.lots.filter(l => l.issue).length;
      if (bad) { const fine = 5000 * bad; g.money -= fine; say(`🕵️ Inspección: multa de ${fmt(fine)} por casas sin reparar`); }
      else { const r = 10000; g.money += r; g.earned += r; say(`🕵️ Inspección superada: premio de ${fmt(r)}`, false); sfx('coin'); }
    }
  }
  if (g.status === 'play' && lv.goals.length && lv.goals.every(goalOk)) finish(true);
  else if (!g.casual && g.elapsed >= lv.deadline) finish(false);
}
function finish(win: boolean) {
  g.status = win ? 'won' : 'lost'; sfx(win ? 'win' : 'lose');
  if (g.mode === 'challenge') {
    const n = (g.round ?? 0) + (win ? 1 : 0); progress.best = Math.max(progress.best, n); saveProgress(); localStorage.removeItem(SAVE_KEY);
    overlay.style.display = 'flex';
    overlay.innerHTML = `<div class="card"><h2>${win ? `¡Ronda ${n} superada!` : 'Fin del desafío'}</h2><p>${win ? `Ganancias: ${fmt(g.earned)}` : `Rondas superadas: ${n}`} · Mejor marca: ${progress.best}</p>${win ? '<button data-x="nextRound">Siguiente ronda</button> ' : ''}<button class="alt" data-x="retryChallenge">${win ? 'Reiniciar desafío' : 'Reintentar'}</button> <button class="alt" data-x="exit">Menú</button></div>`;
    return;
  }
  let st = 0, gift = '', ribbon = false, recTxt = '';
  if (win && g.expert) {
    const left = 1 - g.elapsed / lv.deadline; st = left >= 0.5 ? 3 : left >= 0.25 ? 2 : 1; progress.estars[g.levelId] = Math.max(progress.estars[g.levelId] ?? 0, st); saveProgress();
  } else if (win && !g.casual && g.levelId >= 0 && !g.mode) {
    if (isHoodLast(g.levelId)) { gift = HOOD_GIFTS[hoodOf(g.levelId)]; if (!progress.gifts.includes(gift)) progress.gifts.push(gift); }
    const left = 1 - g.elapsed / lv.deadline; st = left >= 0.5 ? 3 : left >= 0.25 ? 2 : 1;
    progress.stars[g.levelId] = Math.max(sStars(g.levelId), st); progress.unlocked = Math.max(progress.unlocked, Math.min(TOTAL_LEVELS - 1, g.levelId + 1)); saveProgress(); checkAch();
  }
  if (win && g.levelId >= 0 && !g.mode) {
    const key = (g.expert ? 'e' : g.casual ? 'c' : 'k') + g.levelId, old = progress.rec[key], t = Math.round(g.elapsed);
    const better = !old || t < old.t; if (better) progress.rec[key] = { t, w: g.workers };
    recTxt = `⏱ Tiempo: ${fmtTime(t)} · ${better ? (old ? '¡nuevo récord!' : 'primer récord') : 'récord: ' + fmtTime(old.t)} · ${g.workers} trabajadores`;
    if (!g.casual && 1 - g.elapsed / lv.deadline >= 0.6) { ribbon = true; if (!progress.ribbons.includes(g.levelId)) progress.ribbons.push(g.levelId); }
    saveProgress();
  }
  localStorage.removeItem(SAVE_KEY);
  overlay.style.display = 'flex';
  const next = g.levelId >= 0 && !g.mode && g.levelId + 1 < TOTAL_LEVELS;
  overlay.innerHTML = `<div class="card"><h2>${win ? '¡Nivel completado!' : 'Se acabó el tiempo'}</h2>${win && !g.casual ? `<div class="bigstars">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</div>` : ''}<p>${win ? `Ganancias: ${fmt(g.earned)}` : 'No lograste las metas a tiempo.'}</p>${recTxt ? `<p class="sub">${recTxt}</p>` : ''}${ribbon ? '<p>🎀 <b>¡Cinta dorada por terminar rápido!</b></p>' : ''}${gift ? `<p>🎁 Regalo especial del alcalde: <b>${gift}</b></p>` : ''}
    ${win && next ? '<button data-x="next">Siguiente nivel</button> ' : ''}<button class="alt" data-x="retry">${win ? 'Repetir' : 'Reintentar'}</button> <button class="alt" data-x="exit">Menú</button></div>`;
}
overlay.addEventListener('click', e => {
  const x = (e.target as HTMLElement).dataset.x; if (!x) return; unlock(); sfx('click');
  if (x === 'intro') { overlay.style.display = 'none'; introOpen = false; return; }
  if (x === 'nextRound') startChallenge((g.round ?? 0) + 1); else if (x === 'retryChallenge') startChallenge(0);
  else if (x === 'next') startLevel(g.levelId + 1, g.casual, !!g.expert); else if (x === 'retry') startLevel(g.levelId, g.casual, !!g.expert); else { overlay.style.display = 'none'; go('menu'); }
});

function render(now: number) {
  const t = now / 1000;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#4a7a36'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.beginPath(); ctx.rect(view.x, view.y, view.w, view.h); ctx.clip();
  ctx.translate(view.ox, view.oy); ctx.scale(view.s, view.s);
  { const ph = ((g.elapsed % 300) / 300); setNight(Math.max(0, (0.5 - 0.5 * Math.cos(2 * Math.PI * ph) - 0.5) / 0.5)); }
  ctx.drawImage(bg, -MARGIN, -VM, WORLD_W + 2 * MARGIN, WORLD_H + 2 * VM);
  if (!progress.calm) for (let i = 0; i < 7; i++) { // coches por las calles
    const row = i % 3, dir = i % 2 ? 1 : -1, sp = 34 + (i * 7) % 22, span = WORLD_W + 240; let x = ((t * sp * dir + i * 331) % span + span) % span - 120;
    const y = roadY(row, x) + dir * 7; ctx.save(); ctx.translate(x, y); if (dir < 0) ctx.scale(-1, 1);
    ctx.fillStyle = '#0003'; ctx.beginPath(); ctx.ellipse(0, 6, 15, 3.4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = ['#d8452f', '#3a82d6', '#f7bd2a', '#fff', '#3aa24a', '#8a3ad6', '#222'][i]; ctx.strokeStyle = '#2a1708'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.roundRect(-14, -5, 28, 9, 3); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.roundRect(-8, -10, 15, 7, 2.5); ctx.fillStyle = '#bfe3ff'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-8, 4.5, 2.6, 0, 7); ctx.arc(8, 4.5, 2.6, 0, 7); ctx.fill(); ctx.restore();
  }
  // trabajadores libres paseando por los caminos
  const fw = Math.max(0, free());
  for (let i = 0; i < fw; i++) { const row = i % 3, sp = 16 + (i % 3) * 5, x = ((t * sp + i * 311) % (WORLD_W + 160)) - 80; drawWorker(ctx, x, roadY(row, x) + 6 + (i % 2) * 8, t, i, false, 1); }
  const sorted = [...g.lots].sort((a, b) => a.by - b.by);
  for (const l of sorted) {
    ctx.save(); ctx.translate(l.cx, l.by);
    if (l === selected) { ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 3; ctx.setLineDash([8, 5]); ctx.lineDashOffset = -t * 20; ctx.beginPath(); ctx.ellipse(0, -4, 84, 24, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    if (l.state === 'venta' && l.fsale) { drawBuilding(ctx, l.fsale.kind, l.fsale.stars, t, palOf(l.fsale.kind)); if (l.fsale.issue) { ctx.save(); ctx.fillStyle = '#6a5a4a55'; ctx.fillRect(-58, -84, 116, 90); ctx.strokeStyle = '#2a1708'; ctx.lineWidth = 7; ctx.lineCap = 'round'; for (const [x1, y1, x2, y2] of [[-46, -70, 40, -14], [46, -70, -40, -14], [-48, -38, 48, -50]]) { ctx.strokeStyle = '#2a1708'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.strokeStyle = '#b0793c'; ctx.lineWidth = 5; ctx.stroke(); } ctx.restore(); } ctx.save(); ctx.translate(86, 16); ctx.scale(0.66, 0.66); drawForSale(ctx, fmt(fsalePrice(l) + landOf(l)), true, !!l.premier); ctx.restore(); }
    else if (l.state === 'venta') { if (l.zone && !l.forest) { ctx.fillStyle = 'rgba(90,90,100,.45)'; ctx.fillRect(-70, -6, 140, 26); ctx.font = 'bold 9px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText('ZONA INDUSTRIAL', 0, 11); } if (l.forest) { for (const [tx, ty, k] of [[-46, 4, 0], [40, 8, 1], [-14, -6, 2], [18, -2, 3]] as [number, number, number][]) tree(ctx, tx, ty, k, lv.theme); } drawForSale(ctx, fmt(landOf(l)), false, !!l.premier); }
    else if (l.state === 'propio' && l.forest) { for (const [tx, ty, k] of [[-40, 4, 0], [34, 6, 1], [-8, -8, 2], [10, 10, 3], [-22, 14, 1]] as [number, number, number][]) tree(ctx, tx, ty, k, lv.theme); }
    else if (l.state === 'propio') { drawEmptyLot(ctx); if (l.premier) { ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#e8b81a'; ctx.strokeStyle = '#6a4a00'; ctx.lineWidth = 3; ctx.strokeText('★ PREMIER', 0, -44); ctx.fillText('★ PREMIER', 0, -44); } }
    else if (l.state === 'obra' && l.job && l.kind) drawSite(ctx, l.kind, l.stars, 1 - l.job.t / l.job.total, l.job.type !== 'build', t, palOf(l.kind), Math.max(0, Math.min(1, (l.job.age ?? 2) / 1.5, l.job.t / 1.2)));
    else if (l.kind) { drawBuilding(ctx, l.kind, l.stars, t, palOf(l.kind)); ctx.save(); ctx.translate(0, 34); drawStars(ctx, l.stars); ctx.restore(); if (l.premier) { ctx.save(); ctx.font = 'bold 9px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#e8b81a'; ctx.strokeStyle = '#4a3300'; ctx.lineWidth = 2.5; ctx.strokeText('PREMIER', 0, 56); ctx.fillText('PREMIER', 0, 56); ctx.restore(); } if (l.selling) { ctx.save(); ctx.translate(78, 14); ctx.scale(0.62, 0.62); drawForSale(ctx, fmt(sellPrice(l)), true); ctx.restore(); } if (isHouse(l.kind)) { ctx.save(); ctx.translate(-66, 26); drawFace(ctx, appealOf(l)); ctx.restore(); } }
    if (l.state === 'obra' && l.job) { const p = 1 - l.job.t / l.job.total; ctx.fillStyle = '#000a'; ctx.fillRect(-32, -150, 64, 9); ctx.fillStyle = l.job.type === 'repair' ? '#f2a43a' : '#8fd16b'; ctx.fillRect(-30, -148, 60 * p, 5); ctx.font = 'bold 8px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000b'; ctx.lineWidth = 2.4; const lbl = l.job.type === 'upgrade' ? 'MEJORANDO' : l.job.type === 'repair' ? 'REPARANDO' : 'CONSTRUYENDO'; ctx.strokeText(lbl, 0, -154); ctx.fillText(lbl, 0, -154); ctx.font = '13px system-ui'; ctx.save(); ctx.translate(41, -140 + Math.sin(t * 9) * 2); ctx.rotate(Math.sin(t * 9) * 0.35); ctx.fillText('🔨', 0, 0); ctx.restore(); }
    if (l.dirty) { ctx.save(); ctx.translate(46, -40); drawBubble(ctx, '🧹', t); ctx.restore(); }
    if (l.help) { ctx.save(); ctx.translate(-56, -86); drawBubble(ctx, '🏷️', t); ctx.restore(); }
    if (l.issue && !l.job) { ctx.save(); ctx.translate(-70, -90); drawBubble(ctx, ISSUES[l.issue.kind].icon, t); ctx.restore(); }
    if (l.coin > 0) { ctx.save(); ctx.translate(82, -20 + Math.sin(t * 4 + l.id) * 3); drawCoin(ctx, t); ctx.restore(); }
    ctx.restore();
  }
  { const ph = ((g.elapsed % 300) / 300), dk = Math.max(0, (0.5 - 0.5 * Math.cos(2 * Math.PI * ph) - 0.5) / 0.5);
    ctx.fillStyle = `rgba(12,22,70,${dk * 0.38})`; ctx.fillRect(-MARGIN, -VM, WORLD_W + 2 * MARGIN, WORLD_H + 2 * VM); }
  if ((g.weather?.until ?? 0) > g.elapsed) { const sn = g.weather!.k === 'snow'; ctx.fillStyle = sn ? '#0000' : '#12307a22'; if (!sn) ctx.fillRect(-MARGIN, -VM, WORLD_W + 2 * MARGIN, WORLD_H + 2 * VM); ctx.strokeStyle = sn ? '#fff' : '#cfe6ffcc'; ctx.fillStyle = '#fff'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 140; i++) { const x = (i * 97.3 + t * (sn ? 12 : 40)) % (WORLD_W + 2 * MARGIN) - MARGIN, y = (i * 61.7 + t * (sn ? 50 : 420)) % (WORLD_H + 40) - 20; if (sn) { ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 7); ctx.fill(); } else { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 11); ctx.stroke(); } } }
  if (!progress.calm) drawAmbient(ctx, t, lv.theme);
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
const noWorker = (n = 1) => { sfx('error'); npcSay('foreman', n > 1 ? `Necesitas ${n} trabajadores libres (tienes ${Math.max(0, free())}). Contrata más.` : 'Todos los trabajadores están ocupados'); };
const act = {
  buy(l: Lot, disc = 1) {
    if (l.fsale) { // casa ya construida en venta
      const pr = Math.round((fsalePrice(l) + landOf(l)) * disc / 100) * 100; if (!spend(pr)) return;
      const f = l.fsale; l.fsale = undefined; l.state = 'edif'; l.kind = f.kind; l.stars = f.stars; l.invested = landOf(l); g.tut.buy++; g.nBuy = (g.nBuy ?? 0) + 1; sfx('buy');
      if (f.issue) { l.issue = { kind: 'techo', cost: Math.round(BASE[f.kind].value * 0.05 / 100) * 100 }; say('Casa en ruinas: repárala para que pague renta'); }
      return;
    }
    if (spend(Math.round(landOf(l) * disc / 100) * 100)) { l.state = 'propio'; l.invested = landOf(l); g.tut.buy++; sfx('buy'); }
  },
  helper(l: Lot) { if (!l.help) return; if (g.workers < 2) return say('Necesitas al menos otro trabajador'); if (free() < 1) return noWorker(1); g.workers--; l.help = false; say('Enviaste un trabajador a la tienda (−1 trabajador)', false); sfx('done'); },
  appraise(l: Lot) { if (l.appr || l.issue || l.selling) return; if (!spend(Math.round(valueOf(l) * 0.02 / 100) * 100)) return; l.appr = true; sfx('star'); say('Tasación hecha: el valor sube un 6 %', false); },
  stage(l: Lot) { if (l.staged || l.issue || l.selling) return; if (!spend(Math.round(valueOf(l) * 0.015 / 100) * 100)) return; l.staged = true; sfx('done'); say('Casa presentada: venta más rápida y +5 %', false); },
  harvest(l: Lot) { if (!l.forest) return; l.forest = false; g.materials += 40; g.money += 4000; g.earned += 4000; sfx('coin'); say('Talaste el bosque: +40 materiales y +$4.000', false); },
  reforest(l: Lot) { if (l.forest || l.state !== 'propio') return; if (!spend(3000)) return; l.forest = true; sfx('done'); say('Reforestaste el solar (+3 de atractivo a los vecinos)', false); },
  clean(l: Lot) { if (!l.dirty) return; if (!spend(500)) return; l.dirty = false; sfx('done'); say('Parque limpio', false); },
  doubleOffer(l: Lot) {
    if (l.state !== 'venta' || l.fsale || l.forest || !has('inmobiliaria')) return;
    const pr = Math.round((landOf(l) * 2 + BASE.rancho.value * 0.7) / 100) * 100; if (!spend(pr)) return;
    l.state = 'edif'; l.kind = 'rancho'; l.stars = 0; l.invested = landOf(l); g.nBuy = (g.nBuy ?? 0) + 1; sfx('buy'); say('Oferta doble aceptada: compraste el solar con un Rancho ya construido', false);
  },
  offer(l: Lot) {
    if ((l.offerT ?? 0) > g.elapsed) return say(`El vendedor no quiere negociar todavía (${Math.ceil(l.offerT! - g.elapsed)} s)`);
    if (Math.random() < offerChance(l)) { say('¡Aceptaron tu oferta!', false); act.buy(l, 0.8); }
    else { l.offerT = g.elapsed + 25; say('Rechazaron tu oferta. Prueba de nuevo en 25 s'); sfx('lose'); }
  },
  build(l: Lot, k: Kind) {
    if (!g.blueprints.includes(k)) return say('No tienes ese plano');
    if (l.forest) return say('Primero tala el bosque del solar');
    if (free() < crew(k)) return noWorker(crew(k));
    if (PREMIER_ONLY.includes(k) && !l.premier && g.lots.some(o => o.premier) && !g.mode) return say('Este edificio sólo se construye en un solar premier ⭐');
    if (!spend(0, BASE[k].mat)) return;
    const tm = buildTime(BASE[k].time);
    l.kind = k; l.stars = 0; l.state = 'obra'; l.job = { type: 'build', t: tm, total: tm, w: crew(k) }; g.tut.build++; sfx('build');
  },
  upgrade(l: Lot) {
    if (l.selling) return;
    if (l.stars === 3 && !canPermit()) return say('El permiso de la 4.ª mejora exige tener un Aserradero');
    const c = upCost(l); if (free() < c.w) return noWorker(c.w);
    if (!spend(c.money, c.mat)) return;
    if (l.stars === 3) g.permits = (g.permits ?? 0) + 1;
    l.state = 'obra'; l.job = { type: 'upgrade', t: c.time, total: c.time, w: c.w }; sfx('build');
  },
  repair(l: Lot) {
    if (l.selling) return;
    if (free() <= 0) return noWorker();
    if (!spend(repairCost(l))) return;
    const tm = buildTime(5); l.state = 'obra'; l.job = { type: 'repair', t: tm, total: tm }; sfx('build');
  },
  paint(l: Lot) { if (l.paint || l.selling) return; if (!spend(2000, 15)) return; l.paint = true; sfx('done'); },
  garden(l: Lot) { if (l.garden || l.selling) return; if (!spend(3000, 20)) return; l.garden = true; sfx('done'); },
  donate(l: Lot) { if (l.kind !== 'banco') return; l.donate = !l.donate; sfx('click'); say(l.donate ? 'Banco donado: sin interés, pero sin impuestos' : 'Banco activo: vuelve a dar interés', false); },
  train() {
    if (!has('taller')) return say('Necesitas un Taller');
    if (g.trained) return;
    if (!spend(30000)) return; g.trained = true; sfx('star'); say('Entrenamiento de eficiencia completado: obras un 20 % más rápidas', false);
  },
  demolish(l: Lot) {
    if (l.selling || l.state !== 'edif') return;
    if (!spend(10000)) return;
    sfx('build'); g.nDemo = (g.nDemo ?? 0) + 1;
    Object.assign(l, { donate: false, state: 'propio', kind: null, stars: 0, invested: landOf(l), job: null, coin: 0, issue: null, insp: false, paint: false, garden: false, selling: undefined }); floats.push({ x: l.cx, y: l.by - 60, txt: '💥', t: 1.2 });
  },
  inspect(l: Lot) {
    if (l.selling) return;
    if (!has('taller')) return say('Necesitas un Taller para inspeccionar');
    if (!spend(5000)) return;
    g.nInsp = (g.nInsp ?? 0) + 1; l.insp = true; sfx('done'); say('Casa inspeccionada: no sufrirá averías hasta que la mejores o vendas', false);
  },
  /** Pone la casa en venta: aparece el cartel «SE VENDE» y se cobra al terminar la venta. */
  sell(l: Lot) {
    if (l.selling) return;
    const tt = l.staged ? 3.5 : 7; l.selling = { t: tt, total: tt }; l.coin = 0; sfx('buy'); say('Casa en venta…', false);
  },
  finishSale(l: Lot) {
    progress.stats.sold++; g.sold = (g.sold ?? 0) + 1; g.tut.sold = (g.tut.sold ?? 0) + 1; checkAch();
    const p = sellPrice(l); g.money += p; floats.push({ x: l.cx, y: l.by - 80, txt: '+' + fmt(p), t: 1.6 }); sfx('coin');
    Object.assign(l, { donate: false, state: 'propio', kind: null, stars: 0, invested: landOf(l), job: null, coin: 0, issue: null, insp: false, paint: false, garden: false, selling: undefined }); if (selected === l) selected = null;
  },
};

// ---------- panel inferior y barra superior ----------
let uiKey = '', topKey = '';
const TABS: [Tab, string, string][] = [['money', 'Dinero y Metas', 'g'], ['workers', 'Trabajadores', 'y'], ['mats', 'Materiales', 'r'], ['plans', 'Planos', 'b']];
const TAB_ICO: Record<string, string> = { money: '💰', workers: '👷', mats: '🪵', plans: '📜' };
const fmtTime = (s: number) => { s = Math.max(0, s); return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };
function ui() {
  if (screen === 'editor') return editorUI();
  if (screen !== 'game') return;
  document.documentElement.style.setProperty('--toph', top.offsetHeight + 'px');
  const left = deadline() - g.elapsed, pct = g.casual ? 1 : Math.max(0, Math.min(1, left / lv.deadline));
  const gl = lv.goals.map(x => ({ t: goalText(x), ok: goalOk(x) }));
  const tk = JSON.stringify([g.casual ? 0 : Math.floor(left), Math.round(g.earned), rentTotal(), gl.map(x => x.ok), speed, boosted(), document.body.classList.contains('showgoals')]);
  if (tk !== topKey) {
    topKey = tk;
    const dn = gl.filter(x => x.ok).length;
    top.innerHTML = `<button class="rb" data-top="pause" title="Pausa">⏸</button><button class="rb" data-top="speed" title="Velocidad">${speed === 1 ? '▶' : '⏩'}</button>
      <div class="chip clock ${pct < 0.2 && !g.casual ? 'low' : ''}"><i class="ic">${g.casual ? '∞' : '⏱'}</i><b>${g.casual ? 'Casual' : fmtTime(left)}</b>${g.casual ? '' : `<div class="bar"><i style="width:${pct * 100}%"></i></div>`}</div>
      <div class="chip money"><i class="ic coin">$</i><b id="hudmoney">${fmt(g.money)}</b></div>
      <div class="chip rentc ${boosted() ? 'boost' : ''}"><i class="ic">🏠</i><b>${fmt(rentTotal())}</b><small>/ciclo${boosted() ? ' 🔥x2' : ''}</small></div>
      <button class="chip goalbtn ${dn === gl.length ? 'all' : ''}" data-top="goals"><i class="ic">🎯</i><b>${dn}/${gl.length}</b></button>
      <div class="lvname">${lv.name}</div>
      <div class="gl">${gl.map(x => `<span class="gchip ${x.ok ? 'ok' : ''}"><i>${x.ok ? '✔' : ''}</i>${x.t}</span>`).join('')}</div>`;

  }
  const short = window.innerHeight < 520, wantCollapsed = short && panelCollapsed && !selected;
  const key = JSON.stringify([wantCollapsed, demoArm, !!g.trained, buildSel, !!selected?.selling, !!g.delivery, sellArm, Math.round(g.money), g.materials, g.workers, free(), tab, selected?.id, selected?.state, selected?.stars, selected?.kind, !!selected?.issue, g.blueprints.length, rentTotal(), gl.map(x => x.ok), Math.round(g.earned)]);
  if (key === uiKey) return; uiKey = key;
  if (bottom.classList.contains('collapsed') !== wantCollapsed) { bottom.classList.toggle('collapsed', wantCollapsed); requestAnimationFrame(() => layoutView()); }
  const tabs = TABS.map(([id, label, c]) => `<button class="tab ${c} ${id === tab && !selected ? 'on' : ''}" data-tab="${id}"><i class="ti">${TAB_ICO[id]}</i><span class="tt"><b>${label}</b><small>${id === 'money' ? fmt(g.money) : id === 'workers' ? `${g.workers} (${free()} libres)` : id === 'mats' ? g.materials : g.blueprints.length + ' propios'}</small></span></button>`).join('');
  let body = '';
  if (selected) body = lotBody(selected);
  else if (tab === 'money') body = `<div class="info mon"><h3>DINERO Y METAS</h3><div class="cols"><div class="c1"><p class="cap">💰 COBRANDO RENTA…</p><div class="meter big"><i id="rentbar"></i></div><p class="sm">Renta actual: <b>${fmt(rentTotal())}</b><br>Renta potencial: <b>${fmt(g.lots.reduce((a, l) => a + (l.state === 'edif' && l.kind && isHouse(l.kind) ? Math.round(rentOf({ ...l, issue: null })) : 0), 0))}</b></p><p class="sm">Dinero: <b>${fmt(g.money)}</b></p></div><div class="c2"><p class="cap">METAS DEL BARRIO:</p>${gl.map(x => `<p class="sm">${x.ok ? '✅' : '⬜'} ${x.t}</p>`).join('')}<p class="sm hint">Toca las monedas junto a cada casa para cobrar.</p></div></div></div>`;
  else if (tab === 'workers') { const busy = g.workers - Math.max(0, free()); body = `<div class="info"><h3>TRABAJADORES</h3><div class="wk">${Array.from({ length: Math.max(8, Math.min(MAX_WORKERS, g.workers + 2)) }, (_, n) => `<span class="w ${n < busy ? 'busy' : n < g.workers ? 'free' : 'none'}" title="${n < busy ? 'Ocupado' : n < g.workers ? 'Libre' : 'Sin contratar'}">${n < g.workers ? '👷' : '＋'}</span>`).join('')}</div><p>${g.workers} contratados · <b>${free()}</b> libres · <b>${busy}</b> ocupados. ${has('taller') ? 'Contratar sale a mitad de precio con tu Taller.' : 'Un Taller abarata y acelera todo.'} ${g.trained ? '✅ Entrenados.' : ''}</p><div class="btns">${[1, 2, 3].map(n => `<button data-hire="${n}">+${n} 👷<br><small>${fmt(hireCost(n))}</small></button>`).join('')}</div></div>`; }
  else if (tab === 'mats') body = `<div class="info"><h3>MATERIALES</h3><p>Tienes <b>${g.materials}</b>. ${has('aserradero') ? 'Precio reducido y entrega más rápida por el Aserradero.' : 'Un Aserradero reduce el precio a la mitad y acelera la entrega.'}</p>${g.delivery ? `<p class="cap">🚚 ENTREGANDO ${g.delivery.n} MATERIALES…</p><div class="meter big"><i id="matbar"></i></div>` : ''}<div class="btns">${MAT_PACKS.map((p, n) => `<button data-mat="${n}">+${p[0]} 🪵<br><small>${fmt(matCost(n))}</small></button>`).join('')}</div></div>`;
  else body = `<div class="info"><h3>PLANOS</h3><div class="plans">${kindsAvail().map(k => { const own = g.blueprints.includes(k); return `<button data-bp="${k}" class="${own ? 'alt' : ''}">${BASE[k].name}<br><small>${own ? 'Tuyo' : fmt(bpCost(k))}</small></button>`; }).join('')}</div>${!g.casual && !g.mode && g.levelId >= 0 && !costOk() ? '<p class="sm">🔒 Megatienda: se desbloquea con 3★ en los 35 niveles de la campaña.</p>' : ''}</div>`;
  bottom.innerHTML = `<div class="tabs">${tabs}</div><div class="body ${selected ? 'p-lot' : 'p-' + tab}"><canvas id="thumb" width="140" height="120"></canvas>${body}</div>`;
  drawThumb();
  updateHint();
  layoutView(); ensureSelectedVisible();
}
const UPG = ['🎨 Pintura interior', '🪵 Suelo de madera', '🛁 Reforma del baño', '🪟 Cortinas de diseño'];
function lotBody(l: Lot): string {
  const close = `<button class="x" data-close="1">✕</button>`;
  if (l.state === 'venta' && l.fsale) { const f = l.fsale, pr = fsalePrice(l) + landOf(l), rr = Math.round(BASE[f.kind].rent * (1 + 0.1 * f.stars * (f.stars + 1)) * valueMult(l)); return `<div class="info">${close}<h3>${BASE[f.kind].name} en venta ${'★'.repeat(f.stars)}${'☆'.repeat(4 - f.stars)}</h3><p>${f.issue ? '<b>🏚️ En ruinas</b>: cuesta la mitad, pero no da renta hasta repararla. ' : ''}Casa ya construida con su solar. Renta: <b>${fmt(rr)}</b>/ciclo · Valor: <b>${fmt(Math.round(BASE[f.kind].value * (1 + 0.1 * f.stars)))}</b></p><div class="btns"><button data-do="buy">Comprar casa<br><small>${fmt(pr)}</small></button>${g.levelId >= 2 || g.mode ? `<button class="alt" data-do="offer">🏷️ Ofertar −20 %<br><small>${fmt(Math.round(pr * 0.8 / 100) * 100)} · ${Math.round(offerChance(l) * 100)} % de éxito</small></button>` : ''}</div></div>`; }
  if (l.state === 'venta') return `<div class="info">${close}<h3>${l.premier ? '⭐ Solar premier' : 'Solar en venta'}</h3><p>${l.premier ? 'Solar premier: casas con +25 % de renta y valor; permite museo, pista, cine, puerto y tienda de surf.' : 'Compra este solar para construir en él.'}</p><div class="btns"><button data-do="buy">Comprar ${fmt(landOf(l))}</button>${g.levelId >= 2 || g.mode ? `<button class="alt" data-do="offer">🏷️ Ofertar −20 %<br><small>${fmt(Math.round(landOf(l) * 0.8 / 100) * 100)} · ${Math.round(offerChance(l) * 100)} % de éxito</small></button>` : ''}${has('inmobiliaria') && !l.forest ? `<button class="alt" data-do="double">🏠 Oferta doble<br><small>${fmt(Math.round((landOf(l) * 2 + BASE.rancho.value * 0.7) / 100) * 100)} · Rancho ya construido</small></button>` : ''}</div></div>`;
  if (l.state === 'propio') return constructPanel(close);
  if (l.state === 'obra') return `<div class="info">${close}<h3>${l.job?.type === 'upgrade' ? 'MEJORANDO' : l.job?.type === 'repair' ? 'REPARANDO' : 'CONSTRUYENDO'} ${BASE[l.kind!].name.toUpperCase()}</h3><p class="sm">Renta estimada: <b>${fmt(isHouse(l.kind!) ? Math.round(rentBase({ ...l, stars: l.stars + (l.job?.type === 'upgrade' ? 1 : 0) })) : 0)}</b>/ciclo<br>Valor: <b>${fmt(BASE[l.kind!].value)}</b></p><p class="cap">${l.job?.type === 'upgrade' ? 'MEJORANDO…' : l.job?.type === 'repair' ? 'REPARANDO…' : 'CONSTRUYENDO…'} 🔨</p><div class="pb big"><i id="pbar"></i></div></div>`;
  const k = BASE[l.kind!], house = isHouse(l.kind!);
  if (l.selling) return `<div class="info">${close}<h3>Vendiendo ${k.name}…</h3><p>Cartel «SE VENDE» puesto. Recibirás <b>${fmt(sellPrice(l))}</b> cuando se concrete la venta.</p><div class="meter"><i id="sellbar"></i></div></div>`;
  let h = `<div class="info">${close}<h3>${k.name} ${house ? '★'.repeat(l.stars) + '☆'.repeat(4 - l.stars) : ''}</h3>`;
  if (l.issue) h += `<p>⚠️ <b>${ISSUES[l.issue.kind].text}</b>: sin renta hasta repararla.</p>`;
  else if (house) h += `<p>Renta: <b>${fmt(rentOf(l))}</b>/ciclo · Valor: <b>${fmt(sellPrice(l))}</b></p>`;
  else h += `<p>${l.kind === 'costmart' ? 'Cada ciclo reparte ganancias (+' + fmt(25000) + ') y 100 materiales gratis. −5 de atractivo a los vecinos.' : l.kind === 'taller' ? 'Acelera obras y abarata trabajadores y reparaciones.' : l.kind === 'jardineria' ? 'Mantiene limpios los parques y fuentes.' : l.kind === 'reciclaje' ? 'Cada ciclo recicla +30 materiales.' : l.kind === 'fabrica' ? 'Cada ciclo da +$3.000. ' + (l.zone ? 'En zona industrial: casi no molesta.' : '−8 de atractivo a los vecinos; mejor en zona industrial.') : l.kind === 'monumento' ? 'Un hito del pueblo: +15 de atractivo a los vecinos.' : l.kind === 'energia' ? `Da energía a 8 casas (hay ${powerSupply()} de ${powerDemand()} necesarias).` : l.kind === 'parque' && l.dirty ? '🧹 Sucio: no da atractivo hasta limpiarlo.' : l.kind === 'tienda' ? (l.help ? '¡Se busca empleado! Sin ingresos hasta cubrir el puesto.' : 'Cada ciclo reparte ganancias según tus casas (+$400 por casa). Puede pedir empleados.') : l.kind === 'policia' ? 'Evita las multas por vecinos ruidosos.' : l.kind === 'hospital' ? 'Atiende las urgencias médicas: tus obreros no enferman.' : l.kind === 'inmobiliaria' ? 'Permite tasar y presentar tus casas para venderlas mejor.' : l.kind === 'negocios' ? 'Evita que las tiendas pidan empleados.' : l.kind === 'bomberos' ? 'Apaga los incendios antes de que dañen una casa.' : (l.kind === 'parque' || l.kind === 'fuente') ? 'Da +10 de atractivo a las casas vecinas.' : l.kind === 'aserradero' ? 'Materiales y permisos a mitad de precio.' : ['correos', 'biblioteca', 'museo', 'cine', 'surf'].includes(l.kind!) ? 'Edificio cultural: da +5 de atractivo a las casas vecinas.' : (l.kind === 'pista' || l.kind === 'puerto') ? 'Da +10 de atractivo a las casas vecinas.' : 'Paga interés sobre tu dinero cada ciclo (varios bancos se reparten el dinero). Puedes donarlo: sin interés, pero sin impuestos.'}</p>`;
  h += '<div class="btns">';
  if (l.issue) h += `<button class="alt" data-do="repair">🔧 Reparar<br><small>${fmt(repairCost(l))}</small></button>`;
  if (house && APPEAL_ON()) { const ap = appealOf(l); h += `<p>Atractivo: <b>${ap > 0 ? '+' : ''}${ap}</b> ${ap >= 5 ? '🙂' : ap <= -5 ? '🙁' : ''} <small>(rentas y valor ${ap >= 0 ? 'más altos' : 'más bajos'})</small></p>`; if (!l.paint) h += `<button class="alt" data-do="paint">🎨 Pintar<br><small>${fmt(2000)} · 15🪵</small></button>`; if (!l.garden) h += `<button class="alt" data-do="garden">🌷 Jardín<br><small>${fmt(3000)} · 20🪵</small></button>`; }
  if (l.kind === 'parque' && l.dirty) h += `<button class="alt" data-do="clean">🧹 Limpiar<br><small>${fmt(500)}</small></button>`;
  if (l.kind === 'tienda') h += l.help ? `<button class="alt" data-do="helper">📢 Cubrir puesto<br><small>−1 trabajador</small></button>` : '';
  if (house && !l.issue && !l.selling && has('inmobiliaria')) { if (!l.appr) h += `<button class="alt" data-do="appraise">📈 Tasar<br><small>${fmt(Math.round(valueOf(l) * 0.02 / 100) * 100)} · valor +6 %</small></button>`; if (!l.staged) h += `<button class="alt" data-do="stage">🏷️ Presentar<br><small>${fmt(Math.round(valueOf(l) * 0.015 / 100) * 100)} · venta rápida +5 %</small></button>`; }
  if (house && !l.issue && !l.insp && has('taller')) h += `<button class="alt" data-do="inspect">🔍 Inspeccionar<br><small>${fmt(5000)}</small></button>`;
  if (house && l.insp) h += `<span class="badge">✅ Inspeccionada</span>`;
  if (house && !l.issue && l.stars < 4) { const c = upCost(l); h += l.stars === 3 && !canPermit() ? `<button class="alt" data-do="upgrade">🔒 4.ª estrella<br><small>Requiere Aserradero (permiso ${fmt(permitFee(l))})</small></button>` : `<button data-do="upgrade">${UPG[l.stars]}<br><small>${c.money ? fmt(c.money) + ' (permiso) · ' : ''}${c.mat}🪵 · ${c.w}👷</small></button>`; }
  if (l.kind === 'banco') h += `<button class="alt" data-do="donate">${l.donate ? '💰 Reactivar interés' : '🎁 Donar al pueblo'}<br><small>${l.donate ? 'Vuelve el interés y los impuestos' : 'Sin interés, pero sin impuestos'}</small></button>`;
  if (l.kind === 'taller' && !g.trained) h += `<button class="alt" data-do="train">🏋️ Entrenar obreros<br><small>${fmt(30000)} · obras −20 %</small></button>`;
  if (l.kind === 'taller' && g.trained) h += `<span class="badge">✅ Obreros entrenados</span>`;
  h += `<button class="alt" data-do="demolish">${demoArm === l.id ? '¿Confirmar?' : '🧨 Demoler'}<br><small>${fmt(10000)}</small></button>`;
  return h + `<button class="bad" data-do="sell">${sellArm === l.id ? '¿Confirmar?' : 'Vender'}<br><small>${fmt(sellPrice(l))}</small></button></div></div>`;
}
// ---------- panel de construcción: selector de edificios con estadísticas ----------
let buildSel: Kind | null = null;
const THUMBS = new Map<string, string>();
function kindThumb(k: Kind): string {
  const key = k + '|' + lv.theme + '|' + palOf(k); let u = THUMBS.get(key); if (u) return u;
  const cv = document.createElement('canvas'); cv.width = 96; cv.height = 84; const c = cv.getContext('2d')!;
  c.fillStyle = '#b9dcef'; c.fillRect(0, 0, 96, 84); c.fillStyle = '#74a346'; c.fillRect(0, 60, 96, 24);
  c.save(); c.translate(44, 72); c.scale(0.42, 0.42); drawBuilding(c, k, 0, 0, palOf(k)); c.restore();
  u = cv.toDataURL(); THUMBS.set(key, u); return u;
}
function constructPanel(close: string): string {
  if (selected?.forest) return `<div class="info">${close}<h3>Bosque</h3><p>Este solar está cubierto de árboles. Tálalo para obtener <b>40 materiales y $4.000</b> y poder construir, o déjalo: da +3 de atractivo a los vecinos.</p><div class="btns"><button data-do="harvest">🪓 Talar bosque<br><small>+40 mat · +$4.000</small></button></div></div>`;
  const kinds = kindsAvail();
  const owned = g.blueprints;
  if (!buildSel || !kinds.includes(buildSel)) buildSel = owned[0] ?? kinds[0];
  const k = buildSel, own = owned.includes(k), b = BASE[k];
  const isH = isHouse(k), enough = free() >= crew(k);
  const matOk = g.materials >= b.mat, stats = `<div class="cstats"><div>${isH ? `💵 Renta: <b>${fmt(b.rent)}</b>/ciclo` : '🏛️ Edificio especial'}</div><div>🪵 Materiales: <b class="${matOk ? '' : 'warn'}">${b.mat}</b> <small>(tienes ${g.materials})</small></div><div>👷 Trabajadores: <b class="${enough ? '' : 'warn'}">${crew(k)}</b></div><div>🏠 Valor: <b>${fmt(b.value)}</b> · ⏱ ${Math.round(buildTime(b.time))} s</div></div>`;
  const sel = kinds.map(x => `<button class="ksel ${x === k ? 'on' : ''} ${owned.includes(x) ? '' : 'lock'}" data-sel="${x}" title="${BASE[x].name}"><img src="${kindThumb(x)}" alt=""><small>${BASE[x].name}${owned.includes(x) ? '' : ' 🔒'}</small></button>`).join('');
  const action = own ? `<button data-do="build:${k}">🔨 Construir<br><small>${b.mat}🪵 · ${crew(k)}👷</small></button>` : `<button class="alt" data-bp="${k}">📜 Comprar plano<br><small>${fmt(bpCost(k))}</small></button>`;
  return `<div class="info cpanel">${close}<h3>Construir en solar vacío: ${b.name}</h3><div class="crow"><img class="cthumb" src="${kindThumb(k)}" alt="">${stats}<div class="cact">${action}${selected && !selected.forest ? `<button class="alt" data-do="reforest">🌳 Reforestar<br><small>${fmt(3000)} · +3 atractivo</small></button>` : ''}</div></div><div class="ksels">${sel}</div></div>`;
}
function drawTabArt(c: CanvasRenderingContext2D, t: Tab) {
  c.clearRect(0, 0, 140, 120);
  const bg = { money: ['#8fdc7a', '#2f8c32'], workers: ['#f6d56a', '#c98a14'], mats: ['#e07a6a', '#a02a24'], plans: ['#9fd0ea', '#3d7fa8'] }[t];
  const gr = c.createLinearGradient(0, 0, 0, 120); gr.addColorStop(0, bg[0]); gr.addColorStop(1, bg[1]); c.fillStyle = gr; c.fillRect(0, 0, 140, 120);
  if (t === 'money') { for (let s = 0; s < 3; s++) for (let k = 0; k < 5; k++) { const x = 14 + s * 38, y = 92 - k * 9 - (s === 1 ? 8 : 0); c.fillStyle = '#4a9a4a'; c.fillRect(x, y, 34, 9); c.fillStyle = '#9ade8a'; c.fillRect(x, y, 34, 3); c.strokeStyle = '#1f5a22'; c.strokeRect(x + 0.5, y + 0.5, 33, 8); c.fillStyle = '#e8f6d8'; c.fillRect(x + 12, y + 3, 10, 4); } c.font = 'bold 26px system-ui'; c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText('$', 70, 36); }
  else if (t === 'workers') { { const im = iconImg('worker'); if (im) c.drawImage(im, 22, 24, 96, 96); } }
  else if (t === 'mats') { for (let k = 0; k < 6; k++) { c.fillStyle = k % 2 ? '#d2a05a' : '#c08a44'; c.fillRect(18, 100 - k * 13, 104, 12); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(18, 110 - k * 13, 104, 2); c.strokeStyle = 'rgba(90,50,10,.5)'; c.beginPath(); c.moveTo(30 + (k * 17) % 50, 100 - k * 13); c.lineTo(36 + (k * 17) % 50, 111 - k * 13); c.stroke(); } }
  else { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; for (let k = 10; k < 140; k += 14) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, 120); c.stroke(); c.beginPath(); c.moveTo(0, k); c.lineTo(140, k); c.stroke(); } c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(30, 96); c.lineTo(30, 58); c.lineTo(70, 28); c.lineTo(110, 58); c.lineTo(110, 96); c.closePath(); c.moveTo(58, 96); c.lineTo(58, 70); c.lineTo(82, 70); c.lineTo(82, 96); c.stroke(); }
}
function drawThumb() {
  const t = document.getElementById('thumb') as HTMLCanvasElement | null; if (!t) return;
  const c = t.getContext('2d')!; c.fillStyle = '#9fc7e6'; c.fillRect(0, 0, 140, 120); c.fillStyle = '#74a346'; c.fillRect(0, 88, 140, 32);
  const l = selected;
  if (!l) { drawTabArt(c, tab); return; }
  c.save(); c.translate(62, 100); c.scale(0.62, 0.62);
  if (l?.state === 'venta' && l.fsale) drawBuilding(c, l.fsale.kind, l.fsale.stars, 0, palOf(l.fsale.kind)); else if (l?.state === 'venta') drawForSale(c, fmt(landOf(l)), false, !!l.premier); else if (l?.state === 'propio') drawEmptyLot(c); else drawBuilding(c, l?.kind ?? 'rancho', l?.stars ?? 0, 0, palOf(l?.kind ?? 'rancho'));
  c.restore();
}
// ---------- tutorial de 3 niveles (como en el video) ----------
type Pos = { x: number; y: number; side?: boolean };
function tutState(): { msg: string; pos: Pos | null; skip: boolean } {
  const none = { msg: '', pos: null, skip: false };
  if (g.casual || g.mode || g.tut.done || g.levelId > 2 || screen !== 'game') return none;
  const T = g.tut, sel = selected, id = g.levelId;
  const dom = (s: string): Pos | null => { const e = bottom.querySelector(s) as HTMLElement | null; if (!e) return null; const r = e.getBoundingClientRect(); if (!r.width) return null; return { x: r.left - 26, y: r.top + r.height / 2, side: true }; };
  const tabA = (t: string): Pos | null => { const e = bottom.querySelector(`[data-tab="${t}"]`) as HTMLElement | null; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top - 30 }; };
  const lotT = (l: Lot | undefined, dx = 0, dy = -118): Pos | null => (l ? { x: view.ox + (l.cx + dx) * view.s, y: view.oy + (l.by + dy) * view.s } : null);
  const buildFlow = (): Pos | null => sel?.state === 'venta' ? dom('[data-do="buy"]') : sel?.state === 'propio' ? dom('[data-do^="build:"]') : g.lots.some(l => l.state === 'propio') ? lotT(g.lots.find(l => l.state === 'propio'), 0, -40) : lotT(g.lots.find(l => l.state === 'venta'), 0, -90);
  const houseP = (btn: string): Pos | null => sel?.state === 'edif' && sel.kind && isHouse(sel.kind) && !sel.selling ? dom(btn) : lotT(g.lots.find(l => l.state === 'edif' && l.kind && isHouse(l.kind) && !l.selling), 0, -150);
  const fin = (m: string) => { if (!tutT) tutT = g.elapsed; if (g.elapsed > tutT + 8) { T.done = true; return none; } return { msg: m, pos: null, skip: true }; };
  const st = (msg: string, pos: Pos | null) => ({ msg, pos, skip: true });
  const building = g.lots.some(l => l.state === 'obra');
  if (id === 0) {
    if (!T.buy) return st('1/6 · Toca un solar «SE VENDE» y cómpralo.', sel?.state === 'venta' ? dom('[data-do="buy"]') : lotT(g.lots.find(l => l.state === 'venta'), 0, -90));
    if (!T.build) return st('2/6 · Toca tu solar vacío y pulsa «Construir» para levantar una casa.', buildFlow());
    if (!T.coin) { const l = g.lots.find(l => l.coin > 0); return st(l ? '3/6 · Toca la moneda 🪙 junto a la casa para cobrar su renta.' : '3/6 · Tu obrero está construyendo. La obra tardará unos instantes…', l ? lotT(l, 82, -70) : null); }
    if (!T.tabM) return st('4/6 · Ganas dinero cobrando renta. Toca la pestaña «Dinero y Metas» para ver el medidor de renta.', tabA('money'));
    if (!T.upgrade) return st('5/6 · Selecciona una casa y pulsa «Mejorar» para darle una estrella.', houseP('[data-do="upgrade"]'));
    return fin('6/6 · ¡Bien! Cumple las metas de la barra superior antes de que se acabe el tiempo.');
  }
  if (id === 1) {
    if (T.buy < 2) return st(`1/4 · Compra 2 casas en venta (${T.buy}/2): toca una casa con el cartel «SE VENDE» y cómprala.`, sel?.state === 'venta' ? dom('[data-do="buy"]') : lotT(g.lots.find(l => l.state === 'venta' && l.fsale), 0, -110));
    if (!T.tabW) return st('2/4 · Los trabajadores construyen y mejoran. Toca la pestaña «Trabajadores»; puedes contratar más cuando los necesites.', tabA('workers'));
    if (T.coin < 2) { const l = g.lots.find(l => l.coin > 0); return st('3/4 · Cobra la renta de tus casas tocando las monedas 🪙.', lotT(l, 82, -70)); }
    return fin('4/4 · ¡Perfecto! Mejora tus casas hasta alcanzar la meta de renta para ganar el nivel.');
  }
  if (!T.tabP) return st('1/4 · Cada obra o mejora gasta materiales. Toca la pestaña «Materiales» para pedir más.', tabA('mats'));
  if (!T.mats) return st('2/4 · Elige un paquete de materiales. Su entrega aparecerá como una barra de progreso.', tab === 'mats' && !sel ? dom('[data-mat="1"]') : tabA('mats'));
  if (!T.sold) { const sellingNow = g.lots.some(l => l.selling); return st(g.delivery && !sellingNow ? '3/4 · Se están entregando materiales; la barra muestra el progreso. Mientras tanto, vende una casa: selecciónala y pulsa «Vender» dos veces.' : sellingNow ? '4/4 · ¡En venta! Recibirás el dinero cuando se concrete la venta.' : '4/4 · Vende una casa: selecciónala y pulsa «Vender» (otra vez para confirmar).', sellingNow ? null : houseP('[data-do="sell"]')); }
  return fin('¡Excelente! Así se pide material y se vende con ganancia. ¡Ahora cumple las metas!');
}
let skipBtn: HTMLButtonElement;
function updateHint() {
  const ts = tutState(), msg = ts.msg;
  const now = performance.now(); if (npcTemp && now > npcTemp.until) npcTemp = null;
  const cur = npcTemp ?? (msg ? { who: 'mayor' as const, text: msg } : null);
  const key = cur ? cur.who + cur.text + mayorIdx() : '';
  if (key !== npcKey) {
    npcKey = key; hintEl.style.display = cur ? 'flex' : 'none'; hintEl.classList.toggle('fore', cur?.who === 'foreman');
    if (cur) hintEl.innerHTML = `<div class="bub">${cur.text}</div><div class="av">${avatarSVG(cur.who, mayorIdx())}</div><small>${cur.who === 'mayor' ? MAYORS[mayorIdx()][0] : 'Capataz'}</small>`;
  }
  if (cur?.who === 'foreman') { hintEl.style.top = 'auto'; hintEl.style.bottom = (window.innerHeight - bottom.getBoundingClientRect().top + 8) + 'px'; } else { hintEl.style.top = ''; hintEl.style.bottom = ''; }
  skipBtn.style.display = ts.skip ? 'block' : 'none';
}
// ---------- flecha amarilla del tutorial ----------
const arrowEl = document.createElement('div'); arrowEl.id = 'arrow'; arrowEl.textContent = '⬇'; document.body.appendChild(arrowEl);
skipBtn = document.createElement('button'); skipBtn.id = 'skiptut'; skipBtn.textContent = 'SALTAR TUTORIAL'; document.body.appendChild(skipBtn);
skipBtn.addEventListener('click', () => { g.tut.done = true; sfx('click'); npcKey = ''; });
function tutArrow() {
  let pos: Pos | null = null;
  if (g.status === 'play' && !introOpen) pos = tutState().pos;
  if (!pos || pos.y < view.y - 20 || pos.y > window.innerHeight) { arrowEl.style.display = 'none'; return; }
  arrowEl.className = pos.side ? 'side' : ''; arrowEl.style.display = 'block'; arrowEl.style.left = pos.x + 'px'; arrowEl.style.top = pos.y + 'px';
}
const TUT_INTRO: string[] = ['¡Hola! Bienvenido a los tutoriales de Valle Verde. Te enseñaré lo básico: comprar un solar, construir, cobrar renta y mejorar casas.', 'Muy bien. Ahora aprenderás a construir varias casas, a contratar trabajadores y a cobrar la renta de tu barrio.', 'En este último barrio del tutorial te enseñaré a pedir materiales. Cada vez que construyes o mejoras una casa se gastan materiales; con el tiempo se acabarán y tendrás que pedir más. Además venderemos casas para obtener buenas ganancias.'];
const INTRO: string[] = ['¡Bienvenido a Valle Verde! Aquí empieza tu carrera inmobiliaria.', '¡Bienvenido a Villa Otoño! Las hojas caen y el pueblo necesita casas coloniales y un correo.', 'Río Hondo te espera: casas Tudor, un taller que abarata a los obreros y una biblioteca.', 'El Parque del Pino pide fincas elegantes. ¡Abre un banco y deja que el dinero trabaje!', 'En Costa Serena hay solares premier junto al lago. Las mansiones se pagan solas.', 'Peñas del Oeste: sin Aserradero no hay permisos de mejora. ¡Y un cuartel de bomberos!', 'Cumbre Nevada: castillos de cuatro estrellas entre la nieve. Aquí se hacen los grandes negocios.', '¡La Isla Palma! Surf, cine, puerto… y el gran final de tu carrera.'];
function showIntro() {
  const hi = hoodOf(g.levelId), mm = MAYORS[hi], secs = Math.round(lv.deadline / 60);
  introOpen = true; overlay.style.display = 'flex';
  overlay.innerHTML = `<div class="card mayorcard"><div class="ribbon">MENSAJE DEL ALCALDE</div><div class="mrow"><div class="bub big">${g.levelId < 3 && !g.casual && !g.mode ? TUT_INTRO[g.levelId] : INTRO[hi]} Soy ${mm[0]}, su alcalde${hi % 2 === 0 ? 'sa' : ''}. Cumple estas metas en ${secs} minutos:<ul>${lv.goals.map(x => `<li>${goalText(x)}</li>`).join('')}</ul></div><div class="av big">${avatarSVG('mayor', hi)}</div></div><div class="prevs">${(lv.blueprints.filter(k => isHouse(k)).concat(lv.blueprints)).filter((k, i, a) => a.indexOf(k) === i).slice(0, 3).map(k => `<img src="${kindThumb(k)}" alt="">`).join('')}</div><button class="blue" data-x="intro">CONTINUAR</button></div>`;
}
top.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button'); if (!b) return; unlock(); sfx('click');
  if (b.dataset.top === 'pause') { prevScreen = 'pause'; go('pause'); } else if (b.dataset.top === 'speed') { speed = speed === 1 ? 2 : 1; topKey = ''; }
  else if (b.dataset.top === 'goals') { document.body.classList.toggle('showgoals'); topKey = ''; requestAnimationFrame(() => { ui(); layoutView(); }); }
});
bottom.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button'); if (!b) return;
  if (b.dataset.ed) { unlock(); sfx('click'); editorAct(b.dataset.ed); return; } unlock();
  const d = b.dataset;
  if (d.tab) { const same = tab === d.tab && !selected; panelCollapsed = window.innerHeight < 520 && same ? !panelCollapsed : false; tab = d.tab as Tab; selected = null; sfx('click'); const T = g.tut; if (tab === 'money') T.tabM = 1; else if (tab === 'workers') T.tabW = 1; else if (tab === 'mats') T.tabP = 1; }
  else if (d.close) { selected = null; sfx('click'); }
  else if (d.hire) { const n = +d.hire; if (g.workers + n > MAX_WORKERS) say(`Máximo ${MAX_WORKERS} trabajadores`); else if (spend(hireCost(n))) { g.workers += n; sfx('buy'); } }
  else if (d.mat) { const n = +d.mat; if (g.delivery) say('Ya hay un pedido en camino'); else if (spend(matCost(n))) { const tt = (has('aserradero') ? 3 : 6) + MAT_PACKS[n][0] / 250; g.delivery = { n: MAT_PACKS[n][0], t: tt, total: tt }; g.tut.mats = (g.tut.mats ?? 0) + 1; sfx('buy'); } }
  else if (d.sel) { buildSel = d.sel as Kind; sfx('click'); uiKey = ''; }
  else if (d.bp) { const k = d.bp as Kind; if (!g.blueprints.includes(k) && spend(bpCost(k))) { g.blueprints.push(k); sfx('buy'); } }
  else if (d.do && selected) {
    const [a, k] = d.do.split(':');
    if (a === 'buy') act.buy(selected); else if (a === 'offer') act.offer(selected); else if (a === 'clean') act.clean(selected); else if (a === 'double') act.doubleOffer(selected); else if (a === 'helper') act.helper(selected); else if (a === 'appraise') act.appraise(selected); else if (a === 'stage') act.stage(selected); else if (a === 'harvest') act.harvest(selected); else if (a === 'reforest') act.reforest(selected); else if (a === 'build') act.build(selected, k as Kind);
    else if (a === 'inspect') act.inspect(selected);
    else if (a === 'paint') act.paint(selected); else if (a === 'garden') act.garden(selected);
    else if (a === 'upgrade') act.upgrade(selected); else if (a === 'sell') { if (sellArm === selected.id) { sellArm = -1; act.sell(selected); } else { sellArm = selected.id; clearTimeout(sellTimer); sellTimer = window.setTimeout(() => { sellArm = -1; uiKey = ''; }, 3000); } } else if (a === 'repair') act.repair(selected);
    else if (a === 'train') act.train(); else if (a === 'donate') act.donate(selected);
    else if (a === 'demolish') { if (demoArm === selected.id) { demoArm = -1; act.demolish(selected); } else { demoArm = selected.id; clearTimeout(demoTimer); demoTimer = window.setTimeout(() => { demoArm = -1; uiKey = ''; }, 3000); } }
  }
  uiKey = '';
});

// ---------- entrada ----------
const ptrs = new Map<number, { x: number; y: number }>();
let moved = 0, pinchD = 0;
canvas.addEventListener('pointerdown', e => {
  unlock(); canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0;
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinchD = Math.hypot(a.x - b.x, a.y - b.y); }
});
canvas.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
  if (ptrs.size === 1) { view.ox += dx; view.oy += dy; clampCam(); }
  else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y); zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / pinchD); pinchD = d; }
});
canvas.addEventListener('pointerup', e => { if (ptrs.size === 1 && moved < 10 && (screen === 'game' || screen === 'editor')) tap(e.clientX, e.clientY); ptrs.delete(e.pointerId); });
canvas.addEventListener('pointercancel', e => ptrs.delete(e.pointerId));
canvas.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.12 : 0.89); }, { passive: false });
function zoomAt(sx: number, sy: number, f: number) {
  const ns = Math.max(view.fit, Math.min(view.fit * 3.5, view.s * f)), r = ns / view.s;
  view.ox = sx - (sx - view.ox) * r; view.oy = sy - (sy - view.oy) * r; view.s = ns; clampCam();
}
function tap(sx: number, sy: number) {
  if (sy < view.y || sy > view.y + view.h || g.status !== 'play') return;
  const p = toWorld(sx, sy);
  if (screen === 'editor') { const i = g.lots.findIndex(l => Math.abs(p.x - l.cx) < 78 && p.y > l.by - 135 && p.y < l.by + 26); if (i >= 0) { const cur = ed.lots[i], idx = CYCLE.indexOf(cur.state === 'edif' ? cur.kind! : cur.state), nx = CYCLE[(idx + 1) % CYCLE.length]; ed.lots[i] = nx === 'venta' || nx === 'propio' ? { state: nx } : { state: 'edif', kind: nx, stars: cur.stars ?? 1 }; sfx('click'); rebuildEditor(false); } return; }
  for (const l of g.lots) if (l.coin > 0 && Math.hypot(p.x - (l.cx + 82), p.y - (l.by - 20)) < 28) {
    g.money += l.coin; g.earned += l.coin; g.tut.coin++; progress.stats.coins++; progress.stats.earned += l.coin; checkAch(); floats.push({ x: l.cx + 82, y: l.by - 40, txt: '+' + fmt(l.coin), t: 1.2 }); l.coin = 0; uiKey = ''; sfx('coin'); return;
  }
  const hit = [...g.lots].sort((a, b) => b.by - a.by).find(l => Math.abs(p.x - l.cx) < 78 && p.y > l.by - 135 && p.y < l.by + 26);
  selected = hit ?? null; sellArm = -1; uiKey = ''; if (hit) sfx('click');
}

addEventListener('keydown', e => {
  if (e.target instanceof HTMLInputElement) return;
  if (screen !== 'game' && screen !== 'pause') return;
  const k = e.key;
  if (k === 'Escape') { if (screen === 'pause') go('game'); else { prevScreen = 'pause'; go('pause'); } }
  else if (screen !== 'game') return;
  else if (k === ' ') { speed = speed === 1 ? 2 : 1; topKey = ''; e.preventDefault(); }
  else if (k >= '1' && k <= '4') { tab = (['money', 'workers', 'mats', 'plans'] as Tab[])[+k - 1]; selected = null; uiKey = ''; }
  else if (k === '+' || k === '=') zoomAt(W / 2, view.y + view.h / 2, 1.15);
  else if (k === '-') zoomAt(W / 2, view.y + view.h / 2, 0.87);
  else if (k.startsWith('Arrow')) { const d = 50; view.ox += k === 'ArrowLeft' ? d : k === 'ArrowRight' ? -d : 0; view.oy += k === 'ArrowUp' ? d : k === 'ArrowDown' ? -d : 0; clampCam(); e.preventDefault(); }
});

function frame(now: number) {
  const dt = Math.min((now - last) / 1000, 0.25); last = now;
  if (!wake && screen === 'game') keepAwake();
  if (!introOpen) tick(dt * speed); render(now); ui(); tutArrow();
  const sb = document.getElementById('sellbar'); if (sb && selected?.selling) sb.style.width = (100 * (1 - selected.selling.t / selected.selling.total)) + '%';
  const hm = document.getElementById('hudmoney'); if (hm && screen === 'game') hm.textContent = fmt(g.money);
  const rb = document.getElementById('rentbar'); if (rb) rb.style.width = (100 * rentT / RENT_EVERY) + '%';
  const mb = document.getElementById('matbar'); if (mb && g.delivery) mb.style.width = (100 * (1 - g.delivery.t / g.delivery.total)) + '%';
  const pb = document.getElementById('pbar'); if (pb && selected?.job) pb.style.width = (100 * (1 - selected.job.t / selected.job.total)) + '%';
  if (screen === 'game' && g.status === 'play' && (saveT += dt) > 5) { saveT = 0; localStorage.setItem(SAVE_KEY, JSON.stringify(g)); }
  requestAnimationFrame(frame);
}

// ---------- arranque ----------
addEventListener('resize', () => { uiKey = ''; layoutView(); });
window.visualViewport?.addEventListener('resize', () => { uiKey = ''; layoutView(); });
addEventListener('orientationchange', () => setTimeout(() => { uiKey = ''; layoutView(); }, 250));
if (/[?&]debug/.test(location.search)) { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:6px;bottom:60px;z-index:99999;background:#000c;color:#0f0;font:11px monospace;padding:4px 6px;pointer-events:none;white-space:pre'; document.body.appendChild(d); setInterval(() => { const cs = getComputedStyle(document.documentElement); d.textContent = `lvh ${document.getElementById('probe')?.getBoundingClientRect().height} 100% ${document.getElementById('probe2')?.getBoundingClientRect().height} gap ${getComputedStyle(document.documentElement).getPropertyValue('--gap')}\ninner ${innerWidth}x${innerHeight} client ${document.documentElement.clientWidth}x${document.documentElement.clientHeight}\nvv ${visualViewport?.width}x${visualViewport?.height} canvas ${canvas.clientWidth}x${canvas.clientHeight}\npantalla ${screen} dpr ${devicePixelRatio} standalone ${isStandalone()}`; void cs; }, 500); }
startIconize(); document.body.classList.toggle('calm', !!progress.calm);
paintLevelBg(); renderScreen(); layoutView(true);
requestAnimationFrame(frame);
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('./sw.js').catch(() => { /* sin SW */ });
(window as any).__game = {
  analyzeAudio: analyze,
  showIntro,
  api: { matCost, MAT_PACKS, landOf, fsalePrice, valueOf, permitFee, MAX_WORKERS, appealOf, totalAppeal, famine, drought, blackout, powerSupply, powerDemand, g: () => g, lv: () => lv, act, free, crew, cost, bpCost, BASE, upCost, land, matPrice, hireCost, repairCost, rentTotal, rentOf, goalOk, sellPrice, tick, P, progress: () => progress, kindsAvail, costOk },
  sim: (sec: number) => { screen = 'game'; for (let i = 0; i < sec * 10 && g.status === 'play'; i++) tick(0.1); }, get: () => g, view, start: (i: number, c = false) => startLevel(i, c), go, select: (i: number | null) => { selected = i === null ? null : g.lots[i]; uiKey = ''; }, setTab: (t: Tab) => { tab = t; selected = null; uiKey = ''; }, screen: () => screen };
