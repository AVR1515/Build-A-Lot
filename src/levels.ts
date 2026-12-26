// Campaña original: 4 barrios × 4 niveles, generados con una curva de dificultad.
import { Kind, Theme, ROW_Y, isHouse } from './art';

export type Goal =
  | { t: 'stars'; n: number; stars: number }
  | { t: 'count'; kind: Kind; n: number }
  | { t: 'noEmpty' }
  | { t: 'rent'; n: number };

export type LotSeed = { state: 'venta' | 'propio' | 'edif'; kind?: Kind; stars?: number; v: number };
export interface Level {
  id: number; hood: number; hoodName: string; name: string; theme: Theme; mult: number;
  cols: number; deadline: number; money: number; materials: number; workers: number;
  blueprints: Kind[]; goals: Goal[]; lots: (LotSeed & { cx: number; by: number })[];
}
export const HOODS: { name: string; theme: Theme; mult: number; blurb: string }[] = [
  { name: 'Valle Verde', theme: 'verano', mult: 1, blurb: 'Un pueblo tranquilo para empezar.' },
  { name: 'Lago Sereno', theme: 'lago', mult: 1.5, blurb: 'Casas junto al agua. Más caras.' },
  { name: 'Bosque Otoño', theme: 'otono', mult: 2.2, blurb: 'Hojas, rentas altas y plazos justos.' },
  { name: 'Cumbre Nevada', theme: 'nieve', mult: 3.2, blurb: 'El reto final: castillos en la nieve.' },
];
export const LEVELS_PER_HOOD = 4;
export const TOTAL_LEVELS = HOODS.length * LEVELS_PER_HOOD;

function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const HOUSE_POOL: Kind[] = ['cabana', 'rancho', 'colonial', 'tudor', 'mansion', 'castillo'];

export function makeLevel(id: number): Level {
  const hood = Math.floor(id / LEVELS_PER_HOOD), j = id % LEVELS_PER_HOOD, H = HOODS[hood];
  const R = rng(1000 + id * 77);
  const cols = id < 5 ? 4 : 5;
  const owned: Kind[] = ['cabana', 'rancho', 'taller'];
  if (hood >= 1) owned.push('colonial', 'aserradero');
  if (hood >= 2) owned.push('tudor', 'banco');
  if (hood >= 3) owned.push('mansion', 'castillo');
  const bHouses = owned.filter(k => isHouse(k));
  const round = (n: number, s = 500) => Math.round(n / s) * s;

  const lots: Level['lots'] = [];
  const total = cols * 3, spacing = cols === 4 ? 250 : 200, x0 = cols === 4 ? 135 : 110;
  for (let i = 0; i < total; i++) {
    const row = Math.floor(i / cols), col = i % cols, r = R();
    const base = { cx: x0 + col * spacing + (row % 2) * 16, by: ROW_Y[row] + (col % 2) * 4, v: Math.floor(R() * 4) };
    if (r < 0.38) lots.push({ ...base, state: 'edif', kind: bHouses[Math.floor(R() * Math.min(bHouses.length, 2 + hood))], stars: Math.floor(R() * 3) });
    else if (r < 0.62) lots.push({ ...base, state: 'propio' });
    else lots.push({ ...base, state: 'venta' });
  }
  if (lots.filter(l => l.state === 'venta').length < 2) { lots[1].state = 'venta'; lots[1].kind = undefined; lots[total - 2].state = 'venta'; lots[total - 2].kind = undefined; }

  const goals: Goal[] = [];
  const nStars = Math.min(2 + Math.floor(id / 2), Math.floor(total * 0.5));
  goals.push({ t: 'stars', n: nStars, stars: 2 + (id >= 8 ? 1 : 0) + (id >= 13 ? 1 : 0) });
  const special: (Kind | null)[] = ['taller', 'aserradero', 'banco', id >= 7 ? 'mansion' : null];
  const sp = special[j] ?? 'taller';
  goals.push({ t: 'count', kind: sp, n: 1 + (id >= 11 && sp === 'mansion' ? 1 : 0) });
  if (id >= 2) goals.push({ t: 'noEmpty' });
  goals.push({ t: 'rent', n: round(7000 * H.mult * (1 + id * 0.1)) });

  return {
    id, hood, hoodName: H.name, name: `${H.name} · Nivel ${j + 1}`, theme: H.theme, mult: H.mult,
    cols, deadline: 720 + 25 * id, money: round(30000 * H.mult, 1000), materials: Math.round(250 * Math.sqrt(H.mult)), workers: 2 + (hood >= 2 ? 1 : 0),
    blueprints: owned, goals, lots,
  };
}
