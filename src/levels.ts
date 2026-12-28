// Campaña: 35 niveles en 8 barrios (3+3+4+5+5+5+5+5), con las metas del juego original.
import { Kind, Theme, ROW_Y, isHouse, lotY } from './art';

export type Goal =
  | { t: 'stars'; n: number; stars: number; kind?: Kind }
  | { t: 'count'; kind: Kind; n: number; premier?: boolean }
  | { t: 'noEmpty' }
  | { t: 'appeal'; n: number }
  | { t: 'rent'; n: number }
  | { t: 'sell'; n: number }
  | { t: 'buy'; n: number }
  | { t: 'build'; n: number }
  | { t: 'repair'; n: number }
  | { t: 'cash'; n: number }
  | { t: 'blueprint'; kind: Kind }
  | { t: 'demolish'; n: number }
  | { t: 'inspect'; n: number }
  | { t: 'workers'; n: number }
  | { t: 'donate' }
  | { t: 'permits'; n: number }
  | { t: 'premier'; n: number };

export type LotSeed = { state: 'venta' | 'propio' | 'edif'; kind?: Kind; stars?: number; v: number; premier?: boolean; issue?: boolean };
export interface Level {
  id: number; hood: number; hoodName: string; name: string; theme: Theme; mult: number;
  cols: number; deadline: number; money: number; materials: number; workers: number;
  blueprints: Kind[]; goals: Goal[]; lots: (LotSeed & { cx: number; by: number })[];
}
export const HOODS: { name: string; theme: Theme; blurb: string }[] = [
  { name: 'Valle Verde', theme: 'verano', blurb: 'Pueblo tutorial: aprende lo básico.' },
  { name: 'Villa Otoño', theme: 'otono', blurb: 'Tu primer barrio de verdad. Casas coloniales y correos.' },
  { name: 'Río Hondo', theme: 'lago', blurb: 'Tudor, taller y biblioteca junto al río.' },
  { name: 'Parque del Pino', theme: 'verano', blurb: 'Fincas, bancos y rentas altas.' },
  { name: 'Costa Serena', theme: 'lago', blurb: 'Solares premier y mansiones junto al lago.' },
  { name: 'Peñas del Oeste', theme: 'desierto', blurb: 'Pueblo del oeste: permisos, bomberos y museo.' },
  { name: 'Cumbre Nevada', theme: 'nieve', blurb: 'Castillos de cuatro estrellas en la nieve.' },
  { name: 'Isla Palma', theme: 'costa', blurb: 'El gran final: surf, cine y puerto.' },
];
export const HOOD_SIZES = [3, 3, 4, 5, 5, 5, 5, 5];
export const TOTAL_LEVELS = HOOD_SIZES.reduce((a, b) => a + b, 0);
export const hoodStart = (h: number) => HOOD_SIZES.slice(0, h).reduce((a, b) => a + b, 0);
export const hoodOf = (id: number) => { let h = 0; while (h < HOOD_SIZES.length - 1 && id >= hoodStart(h + 1)) h++; return h; };
export const isHoodLast = (id: number) => id === hoodStart(hoodOf(id)) + HOOD_SIZES[hoodOf(id)] - 1;

function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

const KL: Record<string, Kind> = { R: 'rancho', C: 'colonial', T: 'tudor', F: 'finca', M: 'mansion', K: 'castillo', W: 'taller', S: 'aserradero', B: 'banco' };
/** Planos que se obtienen al terminar el nivel indicado (índice 0): a partir de ahí se heredan. */
const BP_FROM: [number, Kind][] = [[3, 'colonial'], [5, 'correos'], [6, 'tudor'], [8, 'taller'], [9, 'biblioteca'], [10, 'finca'], [12, 'banco'], [16, 'mansion'], [19, 'aserradero'], [20, 'bomberos'], [24, 'museo'], [25, 'castillo'], [13, 'tienda'], [14, 'inmobiliaria'], [15, 'jardineria'], [17, 'policia'], [18, 'reciclaje'], [19, 'fabrica'], [25, 'energia'], [27, 'monumento'], [21, 'hospital'], [22, 'negocios'], [29, 'pista'], [30, 'surf'], [31, 'cine'], [32, 'puerto']];

interface Def {
  money: number; mat: number; w: number; dl: number; cols?: number;
  lots?: string;                                   // disposición explícita (tokens)
  gen?: { h?: string; o?: number; p?: number };    // o generada: casas iniciales, solares propios, solares premier
  goals: Goal[];
}
const G = {
  rent: (n: number): Goal => ({ t: 'rent', n }), cash: (n: number): Goal => ({ t: 'cash', n }), count: (kind: Kind, n: number, premier = false): Goal => ({ t: 'count', kind, n, premier }),
  stars: (n: number, stars: number, kind?: Kind): Goal => ({ t: 'stars', n, stars, kind }), bp: (kind: Kind): Goal => ({ t: 'blueprint', kind }),
};
const DEFS: Def[] = [
  // ---- Valle Verde (tutorial)
  { money: 250000, mat: 300, w: 2, dl: 600, cols: 4, lots: 'C0 T0 C0 o  o e e e  e e e e', goals: [G.count('rancho', 2)] },
  { money: 200000, mat: 300, w: 2, dl: 600, cols: 4, lots: 'R0 C0 o e  sC0 sR1 e e  e e e e', goals: [{ t: 'buy', n: 2 }, G.rent(4000)] },
  { money: 50000, mat: 0, w: 2, dl: 600, cols: 4, lots: 'o o e e  e e e e  e e e e', goals: [{ t: 'build', n: 2 }, { t: 'sell', n: 2 }, G.cash(115000)] },
  // ---- Villa Otoño
  { money: 100000, mat: 100, w: 2, dl: 420, cols: 4, lots: 'R0 o o e  e e e e  e e e e', goals: [G.bp('colonial'), G.count('colonial', 1), G.count('rancho', 2), G.rent(6000)] },
  { money: 200000, mat: 300, w: 3, dl: 390, cols: 4, lots: 'R1! C0! o o  e e e e  e e e e', goals: [{ t: 'repair', n: 2 }, G.count('colonial', 2), G.rent(10000)] },
  { money: 300000, mat: 400, w: 3, dl: 300, cols: 4, lots: 'C2 C2 C1 C1  o o e e  e e e e', goals: [G.bp('correos'), G.count('correos', 1), G.rent(12000)] },
  // ---- Río Hondo
  { money: 300000, mat: 600, w: 4, dl: 300, cols: 4, lots: 'C1 C1 C1 C1  o e e e  sR0 e e e', goals: [{ t: 'demolish', n: 1 }, G.bp('tudor'), G.count('tudor', 3), G.stars(1, 3, 'rancho')] },
  { money: 300000, mat: 800, w: 4, dl: 1260, gen: { h: 'T0 T0 C0', o: 4 }, goals: [G.count('tudor', 4), G.rent(25000), G.cash(150000), G.stars(1, 3, 'colonial')] },
  { money: 350000, mat: 600, w: 3, dl: 480, gen: { h: 'T0 T0 T0 R0', o: 4 }, goals: [G.stars(5, 3, 'tudor'), G.bp('taller'), G.count('taller', 1), { t: 'workers', n: 6 }] },
  { money: 400000, mat: 600, w: 4, dl: 300, gen: { h: 'T1 T1 T1 T1 T0', o: 3 }, goals: [G.bp('biblioteca'), G.count('biblioteca', 1), G.rent(30000), G.stars(2, 3, 'rancho')] },
  // ---- Parque del Pino
  { money: 500000, mat: 800, w: 4, dl: 420, gen: { h: 'T1 T1 T1 T0', o: 5 }, goals: [G.count('finca', 2), { t: 'noEmpty' }, G.rent(35000)] },
  { money: 400000, mat: 800, w: 4, dl: 1200, gen: { h: 'T1 T1 R0', o: 5 }, goals: [G.count('taller', 1), { t: 'inspect', n: 1 }, G.count('finca', 4), G.cash(250000)] },
  { money: 400000, mat: 800, w: 4, dl: 390, gen: { h: 'T1 T1 C1', o: 5 }, goals: [G.count('banco', 1), G.rent(40000), G.stars(2, 3, 'tudor')] },
  { money: 450000, mat: 800, w: 4, dl: 1350, gen: { h: 'T1 T1 R0', o: 5 }, goals: [G.stars(5, 3, 'finca'), { t: 'noEmpty' }, G.rent(75000), G.cash(500000)] },
  { money: 450000, mat: 800, w: 4, dl: 720, gen: { h: 'T1 T1', o: 5 }, goals: [G.count('banco', 1), { t: 'donate' }, G.rent(80000)] },
  // ---- Costa Serena
  { money: 500000, mat: 1000, w: 4, dl: 870, gen: { h: 'T2 T1 T0', o: 3, p: 3 }, goals: [{ t: 'premier', n: 2 }, G.rent(85000), { t: 'noEmpty' }, G.stars(3, 3, 'tudor')] },
  { money: 500000, mat: 1000, w: 4, dl: 1500, gen: { h: 'F1 T1', o: 4, p: 3 }, goals: [G.bp('mansion'), G.count('mansion', 1), G.rent(100000), G.cash(1000000)] },
  { money: 600000, mat: 1200, w: 5, dl: 1170, gen: { h: 'F1 F1 T1', o: 3, p: 4 }, goals: [G.count('mansion', 3, true), { t: 'noEmpty' }, G.rent(150000), G.stars(2, 2, 'finca')] },
  { money: 600000, mat: 1500, w: 5, dl: 1170, gen: { h: 'F1 F1', o: 5, p: 3 }, goals: [G.count('mansion', 7), { t: 'inspect', n: 5 }, G.cash(1000000)] },
  { money: 600000, mat: 1500, w: 5, dl: 1380, gen: { h: 'F1 T2 T1', o: 4, p: 3 }, goals: [G.bp('aserradero'), G.count('aserradero', 1), G.rent(180000), G.stars(1, 3, 'tudor')] },
  // ---- Peñas del Oeste
  { money: 800000, mat: 1500, w: 5, dl: 1500, gen: { h: 'F1 M0', o: 3, p: 4 }, goals: [G.bp('bomberos'), G.count('bomberos', 1), G.count('finca', 2, true), G.cash(4000000)] },
  { money: 800000, mat: 1500, w: 5, dl: 840, gen: { h: 'F1 M0', o: 4, p: 3 }, goals: [G.count('aserradero', 1), { t: 'permits', n: 3 }, G.stars(3, 4, 'mansion'), G.stars(5, 3, 'finca')] },
  { money: 800000, mat: 1500, w: 5, dl: 1200, gen: { h: 'F1 M0 T0', o: 3, p: 4 }, goals: [G.count('tudor', 1, true), G.count('finca', 1, true), G.count('mansion', 1, true), G.rent(200000)] },
  { money: 800000, mat: 1500, w: 5, dl: 1500, gen: { h: 'C0 C0 F0', o: 3, p: 2 }, goals: [G.cash(2000000), G.count('colonial', 5), G.stars(1, 4, 'finca')] },
  { money: 900000, mat: 1500, w: 5, dl: 870, gen: { h: 'M1 M1 T1', o: 3, p: 3 }, goals: [G.bp('museo'), G.count('museo', 1, true), G.rent(250000)] },
  // ---- Cumbre Nevada
  { money: 1200000, mat: 2000, w: 6, dl: 870, gen: { h: 'F2 F2 T2 T2', o: 3, p: 2 }, goals: [G.bp('castillo'), G.count('castillo', 1), G.rent(275000), G.stars(4, 4, 'finca'), G.stars(3, 4, 'tudor')] },
  { money: 1200000, mat: 2000, w: 6, dl: 840, gen: { h: 'M2 M2', o: 3, p: 3 }, goals: [G.count('castillo', 3, true), G.stars(3, 4), G.rent(350000), { t: 'noEmpty' }] },
  { money: 1200000, mat: 2000, w: 6, dl: 810, gen: { h: 'M2 M2 M2', o: 3, p: 2 }, goals: [G.count('castillo', 5), G.count('aserradero', 1), G.rent(400000), G.stars(3, 4, 'mansion')] },
  { money: 1500000, mat: 2000, w: 6, dl: 1500, gen: { h: 'T2 T2 F2', o: 3, p: 2 }, goals: [G.count('banco', 1), G.cash(5000000)] },
  { money: 1500000, mat: 2000, w: 6, dl: 1350, gen: { h: 'F2 F2 M2', o: 3, p: 3 }, goals: [G.bp('pista'), G.count('pista', 1, true), G.rent(400000), G.stars(4, 3, 'finca')] },
  // ---- Isla Palma
  { money: 1800000, mat: 2500, w: 8, dl: 330, gen: { h: 'M2 K1 R0', o: 3, p: 3 }, goals: [G.bp('surf'), G.count('surf', 1, true), { t: 'workers', n: 12 }, G.stars(6, 4, 'rancho'), G.count('colonial', 1, true)] },
  { money: 1800000, mat: 2500, w: 8, dl: 840, gen: { h: 'K1 K1 M2', o: 3, p: 3 }, goals: [G.bp('cine'), G.count('cine', 1, true), G.rent(450000), G.stars(4, 4, 'castillo')] },
  { money: 2000000, mat: 2500, w: 8, dl: 1440, gen: { h: 'K1 K1 M2 M2', o: 3, p: 3 }, goals: [G.bp('puerto'), G.count('puerto', 1, true), { t: 'workers', n: 20 }, G.cash(8000000)] },
  { money: 2000000, mat: 2500, w: 8, dl: 420, gen: { h: 'K2 K1 M2 M2', o: 3, p: 3 }, goals: [G.count('surf', 1), G.count('cine', 1), G.count('puerto', 1), G.rent(500000)] },
  { money: 2500000, mat: 3000, w: 10, dl: 1200, gen: { h: 'K2 K2 M2 M2', o: 3, p: 3 }, goals: [G.stars(8, 4, 'castillo'), G.rent(600000), G.cash(10000000), { t: 'noEmpty' }] },
];

function parseLots(spec: string, cols: number, R: () => number) {
  const toks = spec.trim().split(/\s+/), total = cols * 3, out: Level['lots'] = [];
  for (let i = 0; i < total; i++) {
    const t = toks[i] ?? 'e', row = Math.floor(i / cols), col = i % cols, spacing = cols === 4 ? 250 : 200, x0 = cols === 4 ? 135 : 110;
    const cx = x0 + col * spacing + (row % 2) * 16, base = { cx, by: lotY(row, cx), v: Math.floor(R() * 4) };
    let s = t, premier = false; if (s[0] === '*') { premier = true; s = s.slice(1); }
    const issue = s.endsWith('!'); if (issue) s = s.slice(0, -1);
    if (s === 'e') out.push({ ...base, state: 'venta', premier });
    else if (s === 'o') out.push({ ...base, state: 'propio', premier });
    else if (s[0] === 's') out.push({ ...base, state: 'venta', kind: KL[s[1]], stars: +s[2] || 0, premier, issue });
    else out.push({ ...base, state: 'edif', kind: KL[s[0]], stars: +s[1] || 0, premier, issue });
  }
  return out;
}
function genLots(g: NonNullable<Def['gen']>, cols: number, R: () => number): string {
  const total = cols * 3, cells: string[] = Array(total).fill('e'), idx = Array.from({ length: total }, (_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  let k = 0;
  for (const h of (g.h ?? '').split(' ').filter(Boolean)) cells[idx[k++]] = h;
  for (let i = 0; i < (g.o ?? 0); i++) cells[idx[k++]] = 'o';
  for (let i = 0; i < (g.p ?? 0); i++) { const j = idx[k++]; cells[j] = '*' + cells[j]; }
  return cells.join(' ');
}

export function makeLevel(id: number): Level {
  const hood = hoodOf(id), j = id - hoodStart(hood), H = HOODS[hood], D = DEFS[id];
  const R = rng(1000 + id * 77), cols = D.cols ?? 5;
  const lots = parseLots(D.lots ?? genLots(D.gen ?? {}, cols, R), cols, R);
  const bp: Kind[] = ['rancho']; for (const [from, k] of BP_FROM) if (id > from) bp.push(k);
  return {
    id, hood, hoodName: H.name, name: `${H.name} · Nivel ${j + 1}`, theme: H.theme, mult: 1,
    cols, deadline: D.dl, money: D.money, materials: D.mat, workers: D.w, blueprints: bp, goals: D.goals.map(x => ({ ...x })), lots,
  };
}

const ALL_KINDS: Kind[] = ['rancho', 'colonial', 'tudor', 'finca', 'mansion', 'castillo', 'taller', 'aserradero', 'banco', 'parque', 'fuente', 'correos', 'biblioteca', 'museo', 'cine', 'pista', 'puerto', 'surf', 'bomberos', 'policia', 'hospital', 'tienda', 'inmobiliaria', 'negocios', 'jardineria', 'reciclaje', 'fabrica', 'monumento', 'energia'];
/** Modo Desafío: rondas infinitas, cada una más cara y exigente. */
/** Campaña experta: los mismos niveles con metas de dinero un 25 % más altas y un 25 % menos de tiempo. */
export function makeExpert(id: number): Level {
  const base = makeLevel(id);
  const goals = base.goals.map(g => (g.t === 'rent' || g.t === 'cash' ? { ...g, n: Math.round(g.n * 1.25 / 1000) * 1000 } : g));
  return { ...base, name: base.name + ' · Experto', goals, deadline: Math.round(base.deadline * 0.75) };
}
export function makeChallenge(n: number): Level {
  const base = makeLevel((n * 4 + 3) % TOTAL_LEVELS), k = 1 + 0.1 * n;
  const goals = base.goals.map(g => (g.t === 'rent' || g.t === 'cash' ? { ...g, n: Math.round(g.n * k / 1000) * 1000 } : g));
  return { ...base, id: 1000 + n, name: `Desafío · Ronda ${n + 1}`, mult: 1, goals, deadline: Math.round(base.deadline * 0.8), money: Math.round(base.money * k / 1000) * 1000 };
}
/** Modo Creativo: sin metas ni tiempo, dinero casi ilimitado, para diseñar tu pueblo. */
export function makeCreative(theme: Theme): Level {
  const R = rng(5), lots: Level['lots'] = [];
  for (let i = 0; i < 15; i++) { const row = Math.floor(i / 5), col = i % 5; lots.push({ cx: 110 + col * 200 + (row % 2) * 16, by: lotY(row, 110 + col * 200 + (row % 2) * 16), v: Math.floor(R() * 4), state: 'propio' }); }
  return { id: -1, hood: 0, hoodName: 'Creativo', name: 'Modo Creativo', theme, mult: 1, cols: 5, deadline: 0, money: 99_999_999, materials: 99999, workers: 40, blueprints: [...ALL_KINDS], goals: [], lots };
}

/** Datos de un nivel creado en el editor (serializable como código de texto). */
export interface EditorData {
  theme: Theme; lots: { state: 'venta' | 'propio' | 'edif'; kind?: Kind; stars?: number }[];
  rent: number; nStars: number; stars: number; noEmpty: boolean; deadline: number; money: number;
}
export const defaultEditor = (): EditorData => ({
  theme: 'verano', rent: 20000, nStars: 2, stars: 2, noEmpty: false, deadline: 900, money: 300000,
  lots: Array.from({ length: 15 }, (_, i) => (i % 5 === 0 ? { state: 'edif' as const, kind: 'colonial' as Kind, stars: 1 } : i % 3 === 0 ? { state: 'propio' as const } : { state: 'venta' as const })),
});
export function editorLevel(d: EditorData): Level {
  const R = rng(9), lots: Level['lots'] = d.lots.slice(0, 15).map((s, i) => {
    const row = Math.floor(i / 5), col = i % 5;
    return { cx: 110 + col * 200 + (row % 2) * 16, by: lotY(row, 110 + col * 200 + (row % 2) * 16), v: Math.floor(R() * 4), state: s.state, kind: s.kind, stars: s.stars };
  });
  const goals: Goal[] = [{ t: 'stars', n: d.nStars, stars: d.stars }, { t: 'rent', n: d.rent }];
  if (d.noEmpty) goals.push({ t: 'noEmpty' });
  return { id: -2, hood: 0, hoodName: 'Editor', name: 'Nivel personalizado', theme: d.theme, mult: 1, cols: 5, deadline: d.deadline, money: d.money, materials: 1500, workers: 4, blueprints: [...ALL_KINDS], goals, lots };
}
