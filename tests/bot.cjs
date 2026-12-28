// Bot de balance: juega cada nivel con una estrategia voraz y reporta si es ganable y en cuánto tiempo.
// PERIODO=6 simula una persona más lenta. Uso: npm run build && npx vite preview --port 4173 & NODE_PATH=$(npm root -g) node tests/bot.cjs [primerNivel] [ultimoNivel]
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:4173/';
function runBot([id, period]) {
  const G = window.__game, A = G.api;
  G.start(id, false);
  const HOUSES = ['rancho', 'colonial', 'tudor', 'finca', 'mansion', 'castillo'];
  const isH = k => HOUSES.includes(k), PREM = ['museo', 'pista', 'surf', 'cine', 'puerto'];
  const step = () => {
    const g = A.g(), lv = A.lv(), B = A.BASE;
    for (const l of g.lots) if (l.coin > 0) { g.money += l.coin; g.earned += l.coin; l.coin = 0; }
    for (const l of g.lots) if (l.issue && !l.job && A.free() > 0 && g.money >= A.repairCost(l)) A.act.repair(l);
    const unmet = lv.goals.filter(x => !A.goalOk(x));
    const matMoney = n => { if (n <= 0) return 0; const k = A.MAT_PACKS.findIndex(p => p[0] >= n); return k < 0 ? A.matCost(5) * Math.ceil(n / 5000) : A.matCost(k); };
    const ensureMat = n => { while (g.materials < n) { const k = Math.max(0, A.MAT_PACKS.findIndex(p => p[0] >= n - g.materials)), kk = k < 0 ? 5 : k; if (g.money < A.matCost(kk)) return false; g.money -= A.matCost(kk); g.materials += A.MAT_PACKS[kk][0]; } return true; };
    const hireMoney = c => { const need = (g.workers - A.free()) + c - g.workers; return need > 0 ? Math.ceil(need / 3) * A.hireCost(3) : 0; };
    const ensureFree = c => { while (A.free() < c) { if (g.workers >= A.MAX_WORKERS || g.money < A.hireCost(3)) return false; g.money -= A.hireCost(3); g.workers += 3; } return true; };
    const premLevel = g.lots.some(l => l.premier);
    const pickLot = (premier) => {
      const ok = l => !l.fsale && (premier ? l.premier : !l.premier || !premLevel);
      return g.lots.find(l => l.state === 'propio' && ok(l)) || g.lots.find(l => l.state === 'venta' && ok(l)) || (!premier ? g.lots.find(l => l.state === 'propio' && !l.fsale) || g.lots.find(l => l.state === 'venta' && !l.fsale) : null);
    };
    const buildOn = (l, k) => {
      if (!g.blueprints.includes(k)) { if (g.money < A.bpCost(k) + 20000) return false; g.money -= A.bpCost(k); g.blueprints.push(k); }
      const need = (l.state === 'venta' ? A.landOf(l) : 0) + matMoney(B[k].mat - g.materials) + hireMoney(B[k].crew);
      if (g.money < need) return false;
      if (l.state === 'venta') A.act.buy(l);
      if (l.state !== 'propio') return false;
      if (!ensureMat(B[k].mat) || !ensureFree(B[k].crew)) return false;
      A.act.build(l, k); return l.state === 'obra';
    };
    const sellOne = (keep) => { const v = g.lots.filter(x => x.state === 'edif' && !x.job && !x.selling && isH(x.kind) && !keep.includes(x.kind)).sort((a, b) => A.valueOf(a) - A.valueOf(b))[0]; if (v) { A.act.sell(v); return true; } return false; };
    const kindGoals = lv.goals.filter(x => x.t === 'count' || (x.t === 'stars' && x.kind)).map(x => x.kind).concat(lv.goals.some(x => x.t === 'inspect') ? ['taller'] : []);
    // 0) planos pedidos como meta
    for (const x of unmet) if (x.t === 'blueprint' && !g.blueprints.includes(x.kind)) { if (g.money >= A.bpCost(x.kind)) { g.money -= A.bpCost(x.kind); g.blueprints.push(x.kind); } else return; }
    // 1) sub-meta: aserradero cuando se piden 4 estrellas o permisos
    const needSaw = lv.goals.some(x => (x.t === 'stars' && x.stars >= 4) || x.t === 'permits');
    if (needSaw && !g.lots.some(l => l.kind === 'aserradero')) { const l = pickLot(false); if (l) buildOn(l, 'aserradero'); }
    if (A.blackout() && g.blueprints.includes('energia') && !g.lots.some(l => l.job && l.kind === 'energia')) { const l = g.lots.find(l => !l.premier && !l.fsale && (l.state === 'propio' || l.state === 'venta')); if (l && g.lots.filter(x => !x.premier && x.state !== 'edif').length > 1) buildOn(l, 'energia'); }
    // 2) metas de edificios
    const needTaller = lv.goals.some(x => x.t === 'inspect') && !g.lots.some(l => l.kind === 'taller');
    const cg = unmet.filter(x => x.t === 'count' || (x.t === 'stars' && x.kind)).map(x => (x.t === 'count' ? x : { t: 'count', kind: x.kind, n: x.n }));
    if (needTaller) cg.push({ t: 'count', kind: 'taller', n: 1 });
    for (const x of cg) {
      const have = g.lots.filter(l => l.kind === x.kind && (!x.premier || l.premier)).length; if (have >= x.n) continue;
      let l = pickLot(!!x.premier || (PREM.includes(x.kind) && premLevel));
      if (!l) { if (!sellOne(kindGoals)) continue; return; }
      if (!buildOn(l, x.kind)) { if (!g.blueprints.includes(x.kind) || g.money < B[x.kind].mat * 110) return; }
    }
    // 3) otras metas
    for (const x of unmet) {
      if (x.t === 'buy') { const l = g.lots.find(l => l.state === 'venta' && l.fsale); if (l && g.money >= A.fsalePrice(l) + A.landOf(l)) A.act.buy(l); }
      if (x.t === 'demolish') { const keepK = [...kindGoals, ...lv.goals.filter(y => y.t === 'stars' && y.kind).map(y => y.kind)]; const v = g.lots.filter(l => l.state === 'edif' && !l.job && !l.selling && isH(l.kind) && !keepK.includes(l.kind)).sort((a, b) => A.valueOf(a) - A.valueOf(b))[0]; if (v && g.money >= 10000) A.act.demolish(v); }
      if (x.t === 'inspect') { for (const l of g.lots) if (l.state === 'edif' && isH(l.kind) && !l.insp && !l.issue && !l.job && !A.goalOk(x) && g.lots.some(o => o.kind === 'taller' && o.state === 'edif')) A.act.inspect(l); }
      if (x.t === 'workers') { if (g.workers < x.n && g.workers < A.MAX_WORKERS && g.money >= A.hireCost(3)) { g.money -= A.hireCost(3); g.workers += 3; } }
      if (x.t === 'sell') { if (!g.lots.some(l => l.selling)) { const v = g.lots.filter(l => l.state === 'edif' && isH(l.kind) && !l.job).sort((a, b) => A.valueOf(a) - A.valueOf(b))[0]; if (v) A.act.sell(v); } }
      if (x.t === 'premier') { const l = g.lots.find(l => l.premier && l.state === 'venta' && !l.fsale); if (l && g.money >= A.landOf(l)) A.act.buy(l); }
      if (x.t === 'donate') { const b = g.lots.find(l => l.kind === 'banco' && l.state === 'edif' && !l.donate); if (b && unmet.length === 1) A.act.donate(b); }
      if (x.t === 'build' || x.t === 'repair') { /* lo cubre el relleno general */ }
    }
    // 4) estrellas / mejoras (baratas y muy rentables)
    const sgs = lv.goals.filter(x => x.t === 'stars');
    const ups = g.lots.filter(l => l.state === 'edif' && isH(l.kind) && !l.issue && !l.job && l.stars < 4).sort((a, b) => a.stars - b.stars);
    for (const l of ups) {
      const c = A.upCost(l); if (l.stars === 3 && !g.lots.some(o => o.kind === 'aserradero' && o.state === 'edif')) continue;
      const want = sgs.some(x => l.stars < x.stars && (!x.kind || x.kind === l.kind)) || lv.goals.some(x => x.t === 'permits');
      if ((want || (l.stars < 3 && g.money > c.mat * 150 + 40000)) && A.free() >= c.w && g.money >= c.money + matMoney(c.mat - g.materials) + 5000) { if (ensureMat(c.mat)) A.act.upgrade(l); }
    }
    // 4b) planos mejores y sustitución de casas pequeñas cuando sobra el dinero
    const hk = ['rancho', 'colonial', 'tudor', 'finca', 'mansion', 'castillo'];
    for (const k of hk.slice().reverse()) if (!g.blueprints.includes(k) && g.money > (A.bpCost(k) + B[k].mat * 120) * 2.5 && !lv.goals.some(x => x.t === 'stars' && x.kind && x.kind !== k && false)) { g.money -= A.bpCost(k); g.blueprints.push(k); break; }
    const best = g.blueprints.filter(isH).sort((a, b) => B[b].mat - B[a].mat)[0];
    if (best && g.money > B[best].mat * 130 * 3 && !g.lots.some(l => l.selling) && !g.lots.some(l => l.state === 'propio') && !g.lots.some(l => l.state === 'venta' && !l.fsale && !l.premier)) {
      const v = g.lots.filter(l => l.state === 'edif' && !l.job && isH(l.kind) && B[l.kind].mat * 2 < B[best].mat && !kindGoals.includes(l.kind)).sort((a, b) => B[a.kind].mat - B[b.kind].mat)[0];
      if (v) { A.act.sell(v); }
    }
    // 5) relleno general: la mejor casa asequible en cada solar propio / compra de solares
    const ownedH = g.blueprints.filter(isH).sort((a, b) => B[b].mat - B[a].mat);
    for (const l of g.lots) if (l.forest && l.state === 'propio') A.act.harvest(l);
    const noEmpty = lv.goals.some(x => x.t === 'noEmpty');
    for (const l of g.lots) {
      if (l.fsale || l.premier && !g.lots.every(o => !o.premier || o.state !== 'venta') && false) continue;
      if (l.state === 'venta' && !l.premier && (g.money > A.landOf(l) * 4 || noEmpty)) A.act.buy(l);
      if (l.state === 'propio') {
        const k = ownedH.find(k => g.money > (matMoney(B[k].mat - g.materials) + hireMoney(B[k].crew)) * 1.4 + 20000) || ownedH[ownedH.length - 1];
        if (k) buildOn(l, k);
      }
    }
    if (noEmpty) for (const l of g.lots) if (l.state === 'venta' && l.fsale && g.money > A.fsalePrice(l) + A.landOf(l) + 15000) A.act.buy(l);
    if (noEmpty) for (const l of g.lots) if (l.state === 'venta' && !l.fsale) { const k = ownedH[ownedH.length - 1]; if (g.money > A.landOf(l) + 15000) { A.act.buy(l); if (l.state === 'propio') buildOn(l, k); } }
    // 6) más obreros si hay dinero y trabajo
    if (A.free() < 1 && g.workers < 15 && g.money > A.hireCost(3) * 4) { g.money -= A.hireCost(3); g.workers += 3; }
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
