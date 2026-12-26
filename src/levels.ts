// Campaña original: 4 barrios × 4 niveles, generados con una curva de dificultad.
import { Kind, Theme, ROW_Y, isHouse, lotY } from './art';

export type Goal =
  | { t: 'stars'; n: number; stars: number }
  | { t: 'count'; kind: Kind; n: number }
  | { t: 'noEmpty' }
  | { t: 'appeal'; n: number }
  | { t: 'rent'; n: number }
  | { t: 'sell'; n: number }
  | { t: 'buy'; n: number }
  | { t: 'build'; n: number }
  | { t: 'repair'; n: number }
  | { t: 'cash'; n: number }
  | { t: 'blueprint'; kind: Kind };

export type LotSeed = { state: 'venta' | 'propio' | 'edif'; kind?: Kind; stars?: number; v: number };
export interface Level {
  id: number; hood: number; hoodName: string; name: string; theme: Theme; mult: number;
  cols: number; deadline: number; money: number; materials: number; workers: number;
  blueprints: Kind[]; goals: Goal[]; lots: (LotSeed & { cx: number; by: number })[];
}
export const HOODS: { name: string; theme: Theme; mult: number; blurb: string }[] = [
  { name: 'Valle Verde', theme: 'verano', mult: 1, blurb: 'Un pueblo tranquilo para empezar.' },
  { name: 'Lago Sereno', theme: 'lago', mult: 1.5, blurb: 'Casas junto al agua. Más caras.' },
  { name: 'Bosque Otoño', theme: 'otono', mult: 2.1, blurb: 'Hojas, rentas altas y plazos justos.' },
  { name: 'Cumbre Nevada', theme: 'nieve', mult: 2.9, blurb: 'Techos nevados y mansiones.' },
  { name: 'Mesa Dorada', theme: 'desierto', mult: 3.6, blurb: 'Cactus, sol y casas de barro caras.' },
  { name: 'Bahía Sol', theme: 'costa', mult: 4.5, blurb: 'Palmeras frente al mar.' },
  { name: 'Ciudad Jardín', theme: 'verano', mult: 5.6, blurb: 'El gran reto: castillos por todas partes.' },
];
const BP_EXTRA: Record<string, number> = { colonial: 12000, tudor: 20000, mansion: 35000, castillo: 60000 };
export const LEVELS_PER_HOOD = 5;
export const TOTAL_LEVELS = HOODS.length * LEVELS_PER_HOOD;

function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const HOUSE_POOL: Kind[] = ['cabana', 'rancho', 'colonial', 'tudor', 'mansion', 'castillo'];

export function makeLevel(id: number): Level {
  const hood = Math.floor(id / LEVELS_PER_HOOD), j = id % LEVELS_PER_HOOD, H = HOODS[hood];
  const R = rng(1000 + id * 77);
  const cols = id < 11 ? 4 : 5;
  const owned: Kind[] = ['cabana', 'rancho', 'taller'];
  if (hood >= 1) owned.push('colonial', 'aserradero');
  if (hood >= 2) owned.push('tudor', 'banco');
  if (hood >= 3) owned.push('mansion');
  if (hood >= 4) owned.push('castillo');
  const newK = j === 0 ? ([, 'colonial', 'tudor', 'mansion', 'castillo'] as (Kind | undefined)[])[hood] : undefined; // el plano nuevo del barrio hay que comprarlo
  if (newK && owned.includes(newK)) owned.splice(owned.indexOf(newK), 1);
  const bHouses = owned.filter(k => isHouse(k));
  const round = (n: number, s = 500) => Math.round(n / s) * s;

  const lots: Level['lots'] = [];
  const total = cols * 3, spacing = cols === 4 ? 250 : 200, x0 = cols === 4 ? 135 : 110;
  for (let i = 0; i < total; i++) {
    const row = Math.floor(i / cols), col = i % cols, r = R();
    const base = { cx: x0 + col * spacing + (row % 2) * 16, by: lotY(row, x0 + col * spacing + (row % 2) * 16), v: Math.floor(R() * 4) };
    if (r < 0.38) lots.push({ ...base, state: 'edif', kind: bHouses[Math.floor(R() * Math.min(bHouses.length, 2 + hood))], stars: Math.floor(R() * 3) });
    else if (r < 0.62) lots.push({ ...base, state: 'propio' });
    else lots.push({ ...base, state: 'venta' });
  }
  if (lots.filter(l => l.state === 'venta').length < 2) { lots[1].state = 'venta'; lots[1].kind = undefined; lots[total - 2].state = 'venta'; lots[total - 2].kind = undefined; }

  const goals: Goal[] = [];
  if (newK) goals.push({ t: 'blueprint', kind: newK });
  if (j === 2 && hood >= 1) goals.push({ t: 'repair', n: 2 });
  const nStars = Math.min(2 + Math.floor(id / 3), Math.floor(total * 0.5));
  goals.push({ t: 'stars', n: nStars, stars: 2 + (id >= 12 ? 1 : 0) + (id >= 24 ? 1 : 0) });
  const special: Kind[] = ['taller', 'aserradero', 'banco', hood >= 3 ? 'mansion' : 'colonial', hood >= 4 ? 'castillo' : 'tudor'];
  goals.push({ t: 'count', kind: special[j], n: 1 + (id >= 26 && j >= 3 ? 1 : 0) });
  if (j === 3) goals.push({ t: 'count', kind: (['correos', 'biblioteca', 'museo', 'pista', 'cine', 'puerto', 'museo'] as Kind[])[hood], n: 1 });
  if (hood === 5 && j === 0) goals.push({ t: 'count', kind: 'surf', n: 1 });
  if (j === 1 && hood >= 1) goals.push({ t: 'appeal', n: 16 + hood * 5 });
  const sg0 = goals.find(x => x.t === 'stars');
  if (sg0 && sg0.t === 'stars' && sg0.stars >= 4 && !goals.some(x => x.t === 'count' && x.kind === 'aserradero')) goals.push({ t: 'count', kind: 'aserradero', n: 1 }); // el permiso de 4 estrellas exige Aserradero
  if (id === 2) goals.push({ t: 'sell', n: 1 });
  if (id >= 2) goals.push({ t: 'noEmpty' });
  goals.push({ t: 'rent', n: round(7000 * H.mult * (1 + id * 0.05)) });
  // niveles de tutorial: metas simples como en el juego original
  if (id === 0) { goals.length = 0; goals.push({ t: 'build', n: 2 }, { t: 'stars', n: 1, stars: 1 }); }
  else if (id === 1) { goals.length = 0; goals.push({ t: 'buy', n: 2 }, { t: 'rent', n: 5500 }); }
  else if (id === 2) { goals.length = 0; goals.push({ t: 'build', n: 2 }, { t: 'sell', n: 2 }, { t: 'cash', n: 60000 }); }

  return {
    id, hood, hoodName: H.name, name: `${H.name} · Nivel ${j + 1}`, theme: H.theme, mult: H.mult,
    cols, deadline: id < 5 ? 780 + 18 * id : 640 - 4 * (id - 5) + (j === 0 ? 120 : 0), money: round(30000 * H.mult * (j === 0 && id >= 5 ? 1.5 : 1) + (newK ? (BP_EXTRA[newK] ?? 0) * H.mult * 0.9 : 0), 1000), materials: Math.round(250 * Math.sqrt(H.mult)), workers: 2 + (hood >= 2 ? 1 : 0),
    blueprints: owned, goals, lots,
  };
}

const ALL_KINDS: Kind[] = ['cabana', 'rancho', 'colonial', 'tudor', 'mansion', 'castillo', 'taller', 'aserradero', 'banco', 'parque', 'fuente', 'correos', 'biblioteca', 'museo', 'cine', 'pista', 'puerto', 'surf'];
/** Modo Desafío: rondas infinitas, cada una más cara y exigente. */
export function makeChallenge(n: number): Level {
  const base = makeLevel((n * 4 + 3) % TOTAL_LEVELS), k = 1 + 0.1 * n;
  const goals = base.goals.map(g => (g.t === 'rent' ? { ...g, n: Math.round(g.n * k / 500) * 500 } : g));
  return { ...base, id: 1000 + n, name: `Desafío · Ronda ${n + 1}`, mult: base.mult * k, goals, deadline: 540, money: Math.round(base.money * k / 1000) * 1000 };
}
/** Modo Creativo: sin metas ni tiempo, dinero casi ilimitado, para diseñar tu pueblo. */
export function makeCreative(theme: Theme): Level {
  const R = rng(5), lots: Level['lots'] = [];
  for (let i = 0; i < 15; i++) { const row = Math.floor(i / 5), col = i % 5; lots.push({ cx: 110 + col * 200 + (row % 2) * 16, by: lotY(row, 110 + col * 200 + (row % 2) * 16), v: Math.floor(R() * 4), state: 'propio' }); }
  return { id: -1, hood: 0, hoodName: 'Creativo', name: 'Modo Creativo', theme, mult: 1, cols: 5, deadline: 0, money: 9_999_999, materials: 99999, workers: 8, blueprints: [...ALL_KINDS], goals: [], lots };
}

/** Datos de un nivel creado en el editor (serializable como código de texto). */
export interface EditorData {
  theme: Theme; lots: { state: 'venta' | 'propio' | 'edif'; kind?: Kind; stars?: number }[];
  rent: number; nStars: number; stars: number; noEmpty: boolean; deadline: number; money: number;
}
export const defaultEditor = (): EditorData => ({
  theme: 'verano', rent: 8000, nStars: 2, stars: 2, noEmpty: false, deadline: 600, money: 40000,
  lots: Array.from({ length: 15 }, (_, i) => (i % 5 === 0 ? { state: 'edif' as const, kind: 'rancho' as Kind, stars: 1 } : i % 3 === 0 ? { state: 'propio' as const } : { state: 'venta' as const })),
});
export function editorLevel(d: EditorData): Level {
  const R = rng(9), lots: Level['lots'] = d.lots.slice(0, 15).map((s, i) => {
    const row = Math.floor(i / 5), col = i % 5;
    return { cx: 110 + col * 200 + (row % 2) * 16, by: lotY(row, 110 + col * 200 + (row % 2) * 16), v: Math.floor(R() * 4), state: s.state, kind: s.kind, stars: s.stars };
  });
  const goals: Goal[] = [{ t: 'stars', n: d.nStars, stars: d.stars }, { t: 'rent', n: d.rent }];
  if (d.noEmpty) goals.push({ t: 'noEmpty' });
  return { id: -2, hood: 0, hoodName: 'Editor', name: 'Nivel personalizado', theme: d.theme, mult: 1, cols: 5, deadline: d.deadline, money: d.money, materials: 800, workers: 3, blueprints: [...ALL_KINDS], goals, lots };
}
