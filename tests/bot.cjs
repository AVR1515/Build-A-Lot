// Bot de balance: juega cada nivel con una estrategia voraz y reporta si es ganable y en cuánto tiempo.
// PERIODO=6 simula una persona más lenta. Uso: npm run build && npx vite preview --port 4173 & NODE_PATH=$(npm root -g) node tests/bot.cjs [primerNivel] [ultimoNivel]
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:4173/';
function runBot([id, period]) {
  const G = window.__game, A = G.api;
  G.start(id, false);
  const HOUSES = ['cabana', 'rancho', 'colonial', 'tudor', 'mansion', 'castillo'];
  const isHouse = k => HOUSES.includes(k);
  const step = () => {
    const g = A.g(), lv = A.lv();
    for (const l of g.lots) if (l.coin > 0) { g.money += l.coin; g.earned += l.coin; l.coin = 0; }
    for (const l of g.lots) if (l.issue && !l.job && A.free() > 0 && g.money >= A.repairCost(l)) A.act.repair(l);
    if (A.free() < 1 && g.workers < 8 && g.money > A.hireCost(1) * 2.5) { g.money -= A.hireCost(1); g.workers++; }
    if (g.materials < 320 && g.money > A.matPrice() * 5) { g.money -= 2 * A.matPrice(); g.materials += 100; }
    const buildOn = (l, k) => { if (!g.blueprints.includes(k)) { if (g.money > A.bpCost(k) + A.cost(k)) { g.money -= A.bpCost(k); g.blueprints.push(k); } else return false; } if (A.free() < A.crew(k) && g.workers < 8 && g.money > A.cost(k) + A.hireCost(1) * 1.2) { g.money -= A.hireCost(1); g.workers++; } if (A.free() >= A.crew(k) && g.money >= A.cost(k) && g.materials >= A.BASE[k].mat) { A.act.build(l, k); return true; } return false; };
    const spot = () => g.lots.find(l => l.state === 'propio') || g.lots.find(l => l.state === 'venta');
    const prep = l => { if (l.state === 'venta' && g.money >= A.land()) A.act.buy(l); return l.state === 'propio'; };
    let reserved = null;
    // 1) metas de edificio
    for (const goal of lv.goals) if (goal.t === 'count' && !A.goalOk(goal)) {
      const inProg = g.lots.filter(l => l.kind === goal.kind).length; if (inProg >= goal.n) continue;
      const need = g.blueprints.includes(goal.kind) ? A.cost(goal.kind) : A.bpCost(goal.kind) + A.cost(goal.kind);
      let l = spot();
      if (!l && g.money < need * 0.9) continue; // espera a juntar dinero antes de vender nada
      if (!l) { // sin sitio: vende la casa de menor valor para hacer espacio
        const v = g.lots.filter(x => x.state === 'edif' && isHouse(x.kind) && !x.job && !x.selling).sort((a, b) => a.invested - b.invested)[0];
        if (v) { A.act.sell(v); continue; }
      }
      if (l && prep(l)) { if (!buildOn(l, goal.kind)) reserved = l; }
    }
    // 1.0) metas de plano
    for (const goal of lv.goals) if (goal.t === 'blueprint' && !g.blueprints.includes(goal.kind) && g.money > A.bpCost(goal.kind)) { g.money -= A.bpCost(goal.kind); g.blueprints.push(goal.kind); }
    if (lv.goals.some(x => x.t === 'blueprint' && !g.blueprints.includes(x.kind))) return; // ahorra para el plano
    // 1a) meta de vender casas (tutorial)
    const sg2 = lv.goals.find(x => x.t === 'sell');
    if (sg2 && !A.goalOk(sg2) && !g.lots.some(l => l.selling)) { const v = g.lots.filter(x => x.state === 'edif' && isHouse(x.kind) && !x.job).sort((a, b) => a.invested - b.invested)[0]; if (v) A.act.sell(v); }
    // 1b) meta de atractivo: pintar y ajardinar
    const ag = lv.goals.find(x => x.t === 'appeal');
    if (ag && !A.goalOk(ag)) for (const l of g.lots) if (l.state === 'edif' && isHouse(l.kind) && !l.job) { if (!l.paint && g.money > 12000 && g.materials > 40) A.act.paint(l); if (!l.garden && g.money > 12000 && g.materials > 40) A.act.garden(l); }
    // 2) rellenar solares con la mejor casa asequible
    const owned = g.blueprints.filter(isHouse).sort((a, b) => A.cost(b) - A.cost(a));
    for (const l of g.lots) {
      if (l === reserved) continue;
      if (l.state === 'venta') prep(l);
      if (l.state === 'propio') { const k = owned.find(k => A.cost(k) <= g.money * 0.55 && A.BASE[k].mat <= g.materials) || owned[owned.length - 1]; if (k) buildOn(l, k); }
    }
    // 3) estrellas
    const sg = lv.goals.find(x => x.t === 'stars');
    const ups = g.lots.filter(l => l.state === 'edif' && isHouse(l.kind) && !l.issue && l.stars < 4).sort((a, b) => b.stars - a.stars);
    for (const l of ups) {
      const need = sg && l.stars < sg.stars; const c = A.upCost(l);
      if ((need || g.money > c.money * 3) && A.free() > 0 && g.money >= c.money && g.materials >= c.mat) A.act.upgrade(l);
    }
  };
  let t = 0; const max = A.lv().deadline;
  while (A.g().status === 'play' && t < max + 5) { step(); G.sim(period); t += period; }
  const g = A.g();
  const bad = A.lv().goals.filter(x => !A.goalOk(x)).map(x => JSON.stringify(x));
  return { id, status: g.status, bad, t: Math.round(g.elapsed), deadline: max, money: Math.round(g.money), rent: A.rentTotal() };
}
(async () => {
  const from = +(process.argv[2] ?? 0), to = +(process.argv[3] ?? 34), period = +(process.env.PERIODO ?? 1); // PERIODO=6 simula a una persona (actúa cada 6 s)
  const b = await chromium.launch(); const p = await b.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(500);
  let wins = 0;
  for (let i = from; i <= to; i++) {
    const r = await p.evaluate(runBot, [i, period]);
    const pct = Math.round(100 * r.t / r.deadline);
    if (r.status === 'won') wins++;
    console.log(`Nivel ${String(i + 1).padStart(2)}: ${r.status === 'won' ? 'GANA ' : 'PIERDE'} t=${r.t}/${r.deadline}s (${pct}%) dinero=${r.money} renta=${r.rent}${r.status === 'won' ? '' : ' FALTA: ' + r.bad.join(' ')}`);
  }
  console.log(`\n${wins}/${to - from + 1} ganados por el bot`, errs.length ? 'ERRORES: ' + errs.join('|') : 'sin errores de JS');
  await b.close();
})();
