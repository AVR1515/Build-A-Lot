// Pruebas de funciones concretas del juego (reglas del original). Uso: vite preview --port 4173 & node tests/features.cjs
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:4173/';
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALLA ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(400);
  const R = await p.evaluate(() => {
    const G = window.__game, A = G.api, out = {};
    const mk = (kind, i) => { const g = A.g(), l = g.lots[i]; Object.assign(l, { state: 'edif', kind, stars: 0, invested: 20000, job: null, coin: 0 }); return l; };
    // --- banco: interés, donación y varios bancos (un solo banco en un nivel vacío)
    const run = (n, donate, kind = 'banco') => { G.start(7, false); const g = A.g(); g.money = 100000; g.lots.forEach((l, i) => { if (i < n) Object.assign(l, { state: 'edif', kind, stars: 0, invested: 20000, job: null, coin: 0, donate }); else Object.assign(l, { state: 'venta', kind: null, job: null, coin: 0, issue: null }); }); const m = g.money; G.sim(16); const inter = g.money - m; const m2 = g.money; G.sim(61); return { inter: Math.round(inter), tax: Math.round(g.money - m2) }; };
    const b1 = run(1, false), b2 = run(2, false), bd = run(1, true);
    out.interes1 = b1.inter; out.interes2 = b2.inter; out.interesDonado = bd.inter; out.impuesto = run(1, false, 'taller').tax; out.impuestoDonado = bd.tax; out.imp1 = b1.tax;
    // --- megatienda: bloqueada hasta 3★ en todo
    G.start(0, false); out.cm0 = A.kindsAvail().includes('costmart');
    const prog = A.progress(); const old = prog.stars.slice(); for (let i = 0; i < 35; i++) prog.stars[i] = 3;
    G.start(0, false); out.cm1 = A.kindsAvail().includes('costmart'); G.start(0, true); out.cmCasual = A.kindsAvail().includes('costmart');
    G.start(0, false); g = A.g(); g.blueprints.push('costmart'); g.money = 500000; g.materials = 999; g.workers = 8; const l = g.lots[0]; l.state = 'propio'; l.invested = A.land();
    A.act.build(l, 'costmart'); G.sim(40); out.cmBuilt = l.state === 'edif'; const mm = g.materials, mo = g.money; G.sim(16); out.cmMat = g.materials - mm; out.cmMoney = Math.round(g.money - mo);
    prog.stars.length = 0; old.forEach(s => prog.stars.push(s));
    // --- metas nuevas
    G.start(5, false); const lv = A.lv(); out.bpGoal = lv.goals.some(x => x.t === 'blueprint'); out.bpNoInicial = !A.g().blueprints.includes('colonial');
    G.start(7, false); out.repairGoal = A.lv().goals.some(x => x.t === 'repair');
    G.start(1, false); g = A.g(); const gl = A.lv().goals; const buy = gl.find(x => x.t === 'buy'); out.buyOk0 = A.goalOk(buy); g.money = 1e6;
    for (const l2 of g.lots.filter(x => x.state === 'venta').slice(0, 2)) A.act.buy(l2); out.buyOk1 = A.goalOk(buy);
    // --- regalo del alcalde al ganar el último nivel de un barrio
    G.start(4, false); g = A.g(); const before = prog.gifts.length; g.lots.forEach(x => { x.state = 'edif'; x.kind = 'cabana'; x.stars = 4; x.invested = 1e6; });
    A.lv().goals.splice(0, 99, { t: 'cash', n: 1 }); G.sim(2); out.gift = prog.gifts.length > before || prog.gifts.length > 0; out.estado = A.g().status;
    return out;
  });
  console.log(R);
  ok(R.interes1 > 0, 'el banco da interés'); ok(R.interes2 > R.interes1, 'dos bancos dan más interés que uno'); ok(R.interes2 < 2 * R.interes1, '…pero no el doble (se reparte)');
  ok(R.interesDonado === 0, 'banco donado no da interés'); ok(R.impuestoDonado === 0, 'banco donado: sin impuestos'); ok(R.impuesto < 0, 'sin banco donado se pagan impuestos');
  ok(!R.cm0, 'Megatienda bloqueada al inicio'); ok(R.cm1, 'Megatienda se desbloquea con 3★ en todo'); ok(!R.cmCasual, 'Megatienda no existe en Casual');
  ok(R.cmBuilt, 'Megatienda se construye'); ok(R.cmMat >= 10, 'Megatienda da materiales gratis'); ok(R.cmMoney > 0, 'Megatienda da dinero');
  ok(R.bpGoal && R.bpNoInicial, 'meta «plano» y el plano nuevo no se regala'); ok(R.repairGoal, 'meta «reparar»'); ok(!R.buyOk0 && R.buyOk1, 'meta «comprar solares» cuenta compras');
  ok(R.gift && R.estado === 'won', 'ganar el último nivel de un barrio da regalo');
  ok(errs.length === 0, 'sin errores de JS ' + errs.join('|'));
  await b.close();
})();
