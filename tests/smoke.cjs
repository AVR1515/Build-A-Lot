// Prueba de humo: abre el juego en iPad/móvil/escritorio, recorre menús, inicia varios niveles y verifica que no haya errores de JS.
// Uso: npm run build && npx vite preview --port 4173 & NODE_PATH=$(npm root -g) node tests/smoke.cjs [carpetaCapturas]
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:4173/';
const OUT = process.argv[2];
(async () => {
  const b = await chromium.launch(); let bad = 0;
  for (const [name, vp, touch] of [['ipad', { width: 1180, height: 820 }, true], ['movil', { width: 390, height: 844 }, true], ['ipad-vertical', { width: 820, height: 1180 }, true], ['escritorio', { width: 1280, height: 800 }, false]]) {
    const ctx = await b.newContext({ reducedMotion: 'reduce', viewport: vp, hasTouch: touch }); const p = await ctx.newPage(); p.setDefaultTimeout(4000);
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL); await p.waitForTimeout(400);
    for (const m of ['help', 'menu', 'ach', 'menu', 'options', 'menu', 'campaign']) { await p.click(`button[data-m=${m}]`).catch(e => errs.push(m + ': ' + e.message)); await p.waitForTimeout(100); }
    if (OUT && name === 'ipad') await p.screenshot({ path: `${OUT}/niveles.png` });
    for (const id of [0, 12, 22, 27, 34]) {
      await p.evaluate(i => window.__game.start(i, false), id); await p.waitForTimeout(300);
      await p.evaluate(() => window.__game.select(0)); await p.waitForTimeout(150);
      if (OUT && name === 'ipad') await p.screenshot({ path: `${OUT}/nivel${id + 1}.png` });
      await p.evaluate(() => window.__game.sim(30));
    }
    // modos nuevos
    await p.evaluate(() => window.__game.go('menu')); await p.waitForTimeout(100);
    await p.click('button[data-m=creative]').catch(e => errs.push('creativo: ' + e.message)); await p.click('button[data-th=costa]').catch(e => errs.push('costa: ' + e.message)); await p.waitForTimeout(300);
    await p.evaluate(() => { const A = window.__game.api; const g = A.g(); A.act.build(g.lots[0], 'fuente'); window.__game.sim(20); });
    await p.evaluate(() => window.__game.go('menu')); await p.waitForTimeout(100);
    await p.click('button[data-m=challenge]').catch(e => errs.push('desafio: ' + e.message)); await p.waitForTimeout(300);
    await p.evaluate(() => window.__game.sim(60));
    console.log(name, errs.length ? errs : 'ok'); bad += errs.length; await ctx.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
