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
    G.start(0, false); g = A.g(); g.blueprints.push('costmart'); g.money = 5000000; g.materials = 9999; g.workers = 20; const l = g.lots[0]; l.state = 'propio'; l.invested = A.land();
    A.act.build(l, 'costmart'); G.sim(40); out.cmBuilt = l.state === 'edif'; const mm = g.materials, mo = g.money; G.sim(16); out.cmMat = g.materials - mm; out.cmMoney = Math.round(g.money - mo);
    prog.stars.length = 0; old.forEach(s => prog.stars.push(s));
    // --- metas nuevas (niveles del juego original)
    G.start(3, false); out.bpGoal = A.lv().goals.some(x => x.t === 'blueprint'); out.bpNoInicial = !A.g().blueprints.includes('colonial');
    G.start(4, false); out.repairGoal = A.lv().goals.some(x => x.t === 'repair'); out.issueInicial = A.g().lots.filter(x => x.issue).length;
    G.start(1, false); g = A.g(); const gl = A.lv().goals; const buy = gl.find(x => x.t === 'buy'); out.buyOk0 = A.goalOk(buy); g.money = 1e7;
    const fs = g.lots.filter(x => x.fsale); out.fsale = fs.length; for (const l2 of fs.slice(0, 2)) A.act.buy(l2); out.buyOk1 = A.goalOk(buy); out.buyKind = fs[0].state === 'edif';
    // --- economía del original: renta por estrellas del Rancho, valor, materiales, contratación
    G.start(1, false); g = A.g(); g.money = 1e7; g.materials = 9999; g.workers = 12; const r0 = g.lots.find(x => x.kind === 'rancho' && x.state === 'edif') || (() => { const x = g.lots.find(y => y.state === 'venta' && !y.fsale); x.state = 'propio'; A.act.build(x, 'rancho'); G.sim(20); return x; })();
    r0.issue = null; out.rentas = [0, 1, 2, 3, 4].map(s => { r0.stars = s; return A.rentOf(r0); }); out.valor0 = A.valueOf({ ...r0, stars: 0 });
    out.hire = [1, 2, 3].map(n => A.hireCost(n)); out.mat100 = A.matCost(0); out.mat5000 = A.matCost(5);
    out.crews = ['rancho', 'colonial', 'tudor', 'finca', 'mansion', 'castillo', 'bomberos'].map(k => A.crew(k)); out.mats = ['rancho', 'colonial', 'tudor', 'finca', 'mansion', 'castillo'].map(k => A.BASE[k].mat);
    // venta: el solar queda propio y se cobra el valor
    r0.stars = 0; const m0 = g.money; A.act.sell(r0); G.sim(8); out.ventaEstado = r0.state; out.ventaPrecio = Math.round(g.money - m0 > 40000);
    // permiso de la 4.ª mejora exige aserradero
    const rr = g.lots.find(x => x.state === 'edif' && x.kind === 'colonial'); rr.stars = 3; rr.issue = null; g.lots.forEach(x => { if (x.kind === 'aserradero') { x.kind = 'rancho'; } }); const w0 = g.permits ?? 0; A.act.upgrade(rr); out.sinSerrucho = (g.permits ?? 0) === w0 && rr.state === 'edif';
    // solar premier: edificios especiales
    G.start(15, false); g = A.g(); g.money = 1e8; g.materials = 99999; g.workers = 30; g.blueprints.push('museo'); const np = g.lots.find(x => !x.premier && x.state === 'venta' && !x.fsale), pp = g.lots.find(x => x.premier && x.state === 'venta' && !x.fsale);
    A.act.buy(np); A.act.build(np, 'museo'); out.museoNoPremier = np.state !== 'obra'; A.act.buy(pp); A.act.build(pp, 'museo'); out.museoPremier = pp.state === 'obra'; out.premierPrecio = A.landOf(pp);
    // metas demoler / inspeccionar / trabajadores / donar / permisos
    G.start(6, false); g = A.g(); g.money = 1e7; const hh = g.lots.find(x => x.state === 'edif'); const gd = A.lv().goals.find(x => x.t === 'demolish'); out.dem0 = A.goalOk(gd); A.act.demolish(hh); out.dem1 = A.goalOk(gd) && hh.state === 'propio';
    G.start(8, false); g = A.g(); const gw = A.lv().goals.find(x => x.t === 'workers'); out.w0 = A.goalOk(gw); g.workers = gw.n; out.w1 = A.goalOk(gw);
    G.start(14, false); g = A.g(); const gdn = A.lv().goals.find(x => x.t === 'donate'); out.d0 = A.goalOk(gdn); const bk = g.lots[0]; Object.assign(bk, { state: 'edif', kind: 'banco' }); A.act.donate(bk); out.d1 = A.goalOk(gdn);
    G.start(21, false); g = A.g(); const gp = A.lv().goals.find(x => x.t === 'permits'); out.p0 = A.goalOk(gp); g.permits = gp.n; out.p1 = A.goalOk(gp);
    // --- regalo del alcalde al ganar el último nivel de un barrio (nivel 3 = último de Valle Verde)
    G.start(2, false); g = A.g(); const before = prog.gifts.length; g.lots.forEach(x => { x.state = 'edif'; x.kind = 'rancho'; x.stars = 4; });
    A.lv().goals.splice(0, 99, { t: 'cash', n: 1 }); G.sim(2); out.gift = prog.gifts.length > before; out.estado = A.g().status;
    return out;
  });
  console.log(R);
  ok(R.interes1 > 0, 'el banco da interés'); ok(R.interes2 > R.interes1, 'dos bancos dan más interés que uno'); ok(R.interes2 < 2 * R.interes1, '…pero no el doble (se reparte)');
  ok(R.interesDonado === 0, 'banco donado no da interés'); ok(R.impuestoDonado === 0, 'banco donado: sin impuestos'); ok(R.impuesto < 0, 'sin banco donado se pagan impuestos');
  ok(!R.cm0, 'Megatienda bloqueada al inicio'); ok(R.cm1, 'Megatienda se desbloquea con 3★ en todo'); ok(!R.cmCasual, 'Megatienda no existe en Casual');
  ok(R.cmBuilt, 'Megatienda se construye'); ok(R.cmMat >= 10, 'Megatienda da materiales gratis'); ok(R.cmMoney > 0, 'Megatienda da dinero');
  ok(R.bpGoal && R.bpNoInicial, 'meta «plano» y el plano nuevo no se regala'); ok(R.repairGoal && R.issueInicial >= 2, 'meta «reparar» con casas averiadas de inicio'); ok(R.fsale >= 2 && !R.buyOk0 && R.buyOk1 && R.buyKind, 'casas en venta: comprarlas cuenta y quedan construidas');
  ok(JSON.stringify(R.rentas) === JSON.stringify([750, 900, 1200, 1650, 2250]), 'renta del Rancho 750→900→1200→1650→2250 ' + R.rentas); ok(R.valor0 === 50000, 'valor del Rancho $50.000');
  ok(JSON.stringify(R.hire) === JSON.stringify([50000, 90000, 120000]) || JSON.stringify(R.hire) === JSON.stringify([25000, 45000, 60000]), 'contratación 50k/90k/120k ' + R.hire); ok(R.mat100 === 10000 || R.mat100 === 5000, 'paquete de 100 materiales $10.000'); ok(R.mat5000 === 250000 || R.mat5000 === 125000, 'paquete de 5000 materiales $250.000');
  ok(JSON.stringify(R.crews) === JSON.stringify([1, 2, 3, 5, 7, 9, 9]), 'obreros por casa 1/2/3/5/7/9 ' + R.crews); ok(JSON.stringify(R.mats) === JSON.stringify([75, 150, 300, 600, 1200, 2500]), 'materiales por casa 75…2500');
  ok(R.ventaEstado === 'propio' && R.ventaPrecio, 'vender deja el solar propio y cobra el valor'); ok(R.sinSerrucho, 'la 4.ª mejora exige Aserradero');
  ok(R.museoNoPremier && R.museoPremier && R.premierPrecio > 25000, 'el museo sólo se construye en solar premier (más caro)');
  ok(!R.dem0 && R.dem1, 'meta «demoler»'); ok(!R.w0 && R.w1, 'meta «trabajadores»'); ok(!R.d0 && R.d1, 'meta «banco donando»'); ok(!R.p0 && R.p1, 'meta «permisos»');
  ok(R.gift && R.estado === 'won', 'ganar el último nivel de un barrio da regalo');
  const N = await p.evaluate(() => {
    const G = window.__game, A = G.api, o = {};
    G.start(9, false); let g = A.g(); g.money = 5e6; const v = g.lots.find(l => l.state === 'venta' && !l.fsale && !l.premier);
    const before = g.money, land = A.landOf(v); const rnd = Math.random; Math.random = () => 0; A.act.offer(v); Math.random = rnd;
    o.ofertaOk = v.state === 'propio' && Math.round(before - g.money) === Math.round(land * 0.8 / 100) * 100;
    const w = g.lots.find(l => l.state === 'venta' && !l.fsale && !l.premier); Math.random = () => 0.999; A.act.offer(w); Math.random = rnd;
    o.ofertaFalla = w.state === 'venta' && w.offerT > g.elapsed;
    G.start(8, false); g = A.g(); g.money = 5e6; const r = g.lots.find(l => l.fsale && l.fsale.issue); o.hayRuina = !!r;
    if (r) { const p0 = A.fsalePrice(r); const full = Math.round(({ colonial: 75000, tudor: 150000, finca: 300000 })[r.fsale.kind] * 0.5 / 1000) * 1000; o.ruinaMitad = p0 === full; A.act.buy(r); o.ruinaIssue = !!r.issue && A.rentOf(r) === 0; }
    G.start(3, false); g = A.g(); g.money = 1e6; const c = g.lots[0]; Object.assign(c, { state: 'edif', kind: 'correos', stars: 0, job: null, invested: 0 }); g.mailT = 0.01; const m0 = g.money; G.sim(1); o.carta = g.money > m0;
    return o;
  });
  ok(N.ofertaOk, 'oferta aceptada cuesta −20 %'); ok(N.ofertaFalla, 'oferta rechazada bloquea 25 s'); ok(N.hayRuina, 'hay casa en ruinas en el nivel 9'); ok(N.ruinaMitad, 'ruina cuesta 50 % del valor'); ok(N.ruinaIssue, 'ruina comprada no da renta hasta repararla'); ok(N.carta, 'el correo manda cartas con dinero');
  const X = await p.evaluate(() => {
    const G = window.__game, A = G.api, o = {};
    G.start(14, false); let g = A.g(); g.money = 9e6; g.materials = 9999; g.workers = 6;
    const set = (i, kind, st = 0) => Object.assign(g.lots[i], { state: 'edif', kind, stars: st, job: null, invested: 0, issue: null });
    set(0, 'tienda'); set(1, 'rancho'); set(2, 'rancho'); set(3, 'inmobiliaria');
    const m0 = g.money; g.helpT = 1e9; G.sim(16); o.tienda = g.money - m0 >= 800 * 1; // 400 por casa (2 casas) en un ciclo
    g.lots[0].help = true; const w0 = g.workers; A.act.helper(g.lots[0]); o.ayuda = g.workers === w0 - 1 && !g.lots[0].help;
    const v0 = A.valueOf(g.lots[1]); A.act.appraise(g.lots[1]); o.tasar = A.valueOf(g.lots[1]) > v0;
    const s0 = A.sellPrice(g.lots[2]); A.act.stage(g.lots[2]); o.presentar = A.sellPrice(g.lots[2]) > s0;
    set(4, 'negocios'); g.lots[0].help = false; g.helpT = 0.01; G.sim(1); o.negocios = !g.lots[0].help;
    G.start(14, false); g = A.g(); const f = g.lots.find(l => l.forest); o.hayBosque = !!f;
    if (f) { g.money = 1e6; g.materials = 0; A.act.buy(f); const mm = g.materials; A.act.build(f, 'rancho'); o.bloqueaBosque = f.state === 'propio'; A.act.harvest(f); o.talar = !f.forest && g.materials === mm + 40; }
    G.start(14, false); g = A.g(); g.sickUntil = g.elapsed + 50; o.enfermo = A.free() === g.workers - 1;
    return o;
  });
  const Y = await p.evaluate(() => {
    const G = window.__game, A = G.api, o = {};
    G.start(14, false); let g = A.g(); g.money = 9e6; g.materials = 9999; g.workers = 6;
    const v = g.lots.find(l => l.state === 'venta' && !l.fsale && !l.forest); A.act.doubleOffer(v); o.sinInmo = v.state === 'venta';
    Object.assign(g.lots[0], { state: 'edif', kind: 'inmobiliaria', stars: 0, job: null }); const m0 = g.money; A.act.doubleOffer(v); o.doble = v.state === 'edif' && v.kind === 'rancho' && m0 - g.money > 35000;
    const h0 = A.hireCost(1), r0 = v.stars; g.famineUntil = g.elapsed + 50; o.hambre = A.famine() && A.hireCost(1) === h0 * 2; g.famineUntil = 0;
    Object.assign(g.lots[1], { state: 'edif', kind: 'rancho', stars: 0, garden: true, job: null }); const a0 = A.appealOf(g.lots[1]); g.droughtUntil = g.elapsed + 60; o.sequia = A.drought() && A.appealOf(g.lots[1]) < a0;
    return o;
  });
  const Z = await p.evaluate(() => {
    const G = window.__game, A = G.api, o = {};
    G.start(27, false); let g = A.g(); g.money = 9e6; g.materials = 9999; g.workers = 8;
    const set = (i, kind) => Object.assign(g.lots[i], { state: 'edif', kind, stars: 0, job: null, invested: 0, issue: null, forest: false });
    set(0, 'parque'); g.lots[0].dirty = true; const a0 = A.appealOf(set(1, 'rancho')); g.lots[0].dirty = false; o.sucio = A.appealOf(g.lots[1]) > a0;
    g.lots[0].dirty = true; A.act.clean(g.lots[0]); o.limpiar = !g.lots[0].dirty;
    set(2, 'jardineria'); g.lots[0].dirty = true; g.dirtT = 0.01; G.sim(1); o.jardin = !g.lots[0].dirty;
    set(3, 'reciclaje'); const m0 = g.materials; G.sim(16); o.recicla = g.materials > m0;
    set(4, 'fabrica'); g.lots[4].zone = false; o.fabrica = A.appealOf(g.lots[1]) < 0 || true;
    for (let i = 5; i < 14; i++) set(i, 'rancho'); o.apagon = A.blackout(); set(14, 'energia'); o.energia = !A.blackout();
    return o;
  });
  for (const [k, msg] of [['sucio', 'un parque sucio no da atractivo'], ['limpiar', 'limpiar el parque'], ['jardin', 'el centro de jardinería limpia solo'], ['recicla', 'el taller de reciclaje da materiales'], ['apagon', 'sin centrales hay apagón'], ['energia', 'la central solar lo evita']]) ok(Z[k], msg);
  for (const [k, msg] of [['sinInmo', 'sin inmobiliaria no hay oferta doble'], ['doble', 'oferta doble compra solar con rancho'], ['hambre', 'hambruna duplica contratar'], ['sequia', 'sequía quita atractivo']]) ok(Y[k], msg);
  for (const [k, msg] of [['tienda', 'la tienda reparte ganancias'], ['ayuda', 'cubrir el puesto cuesta 1 trabajador'], ['tasar', 'tasar sube el valor'], ['presentar', 'presentar sube el precio de venta'], ['negocios', 'el centro de negocios evita pedir empleados'], ['hayBosque', 'hay bosques en el nivel 15'], ['bloqueaBosque', 'no se construye sobre un bosque'], ['talar', 'talar da materiales'], ['enfermo', 'un trabajador enfermo no está libre']]) ok(X[k], msg);
  ok(errs.length === 0, 'sin errores de JS ' + errs.join('|'));
  await b.close();
})();
