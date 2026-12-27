// Auditoría de uso real con clics (no atajos): jugar, guardar/continuar, exportar/importar, editor y diseño en 4 formatos.
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:4173/';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FALLA ' + m); } };
(async () => {
  const b = await chromium.launch();
  for (const [name, vp, touch] of [['ipad', { width: 1180, height: 820 }, true], ['movil', { width: 844, height: 390 }, true], ['ipad-vertical', { width: 820, height: 1180 }, true], ['escritorio', { width: 1280, height: 820 }, false]]) {
    console.log(name);
    const ctx = await b.newContext({ reducedMotion: 'reduce', viewport: vp, hasTouch: touch, isMobile: touch && vp.width < 900 }); const p = await ctx.newPage(); p.setDefaultTimeout(5000);
    const errs = []; p.on('pageerror', e => errs.push(e.message)); let code = '';
    p.on('dialog', async d => { if (d.type() === 'prompt' && d.message().startsWith('Pega')) await d.accept(code); else { if (d.type() === 'prompt') code = d.defaultValue(); await d.accept(); } });
    await p.goto(URL); await p.waitForTimeout(500);
    const tap = async (sel) => { const e = p.locator(sel).first(); await e.scrollIntoViewIfNeeded().catch(() => {}); touch ? await e.tap() : await e.click(); };
    const pt = (x, y) => touch ? p.touchscreen.tap(x, y) : p.mouse.click(x, y);
    const G = f => p.evaluate(f);
    // menú → campaña → nivel 1 con clics
    ok(await p.locator('button[data-m=campaign]').first().isVisible(), 'menú: botón Campaña'); await tap('button[data-m=campaign]'); await p.waitForTimeout(200);
    await tap('.lvls button:not(.lock):not([disabled])'); await p.waitForTimeout(600);
    ok(await G(() => window.__game.screen()) === 'game', 'al tocar el nivel 1 se entra al juego');
    // diseño
    const lay = await G(() => { const r = s => document.querySelector(s)?.getBoundingClientRect(); const b = r('#bottom'), t = r('#top'), c = r('canvas'); return { sw: document.documentElement.scrollWidth, iw: innerWidth, ih: innerHeight, bh: b?.height, th: t?.height, ch: c?.height, bl: b?.left, br: b?.right }; });
    ok(lay.sw <= lay.iw + 1, `sin desborde horizontal (${lay.sw}>${lay.iw})`); ok(lay.bh < lay.ih * (vp.height < 500 ? 0.62 : 0.4), `panel inferior no ocupa demasiado (${Math.round(lay.bh)}/${lay.ih})`); ok(lay.ch > lay.ih * 0.3, `mapa visible suficiente (${Math.round(lay.ch)}/${lay.ih})`);
    // lienzo con contenido (no en blanco)
    const px = await G(() => { const c = document.querySelector('canvas'); const x = c.getContext('2d'); const d = x.getImageData(0, 0, c.width, c.height).data; const s = new Set(); for (let i = 0; i < d.length; i += 4 * 997) s.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); return s.size; });
    ok(px > 15, `el lienzo tiene contenido (${px} colores)`);
    // comprar un solar y construir tocando el mapa
    const where = await G(() => { const A = window.__game.api, g = A.g(), v = window.__game.view; const vis = l => { const X = v.ox + l.cx * v.s, Y = v.oy + (l.by - 50) * v.s; return X > v.x + 20 && X < v.x + v.w - 20 && Y > v.y + 25 && Y < v.y + v.h - 20; }; const l = g.lots.find(l => l.state === 'venta' && vis(l)) || g.lots.find(l => l.state === 'venta'); return { x: v.ox + l.cx * v.s, y: v.oy + (l.by - 50) * v.s, id: l.id, money: g.money }; });
    await pt(where.x, where.y); await p.waitForTimeout(300);
    ok(await p.locator('[data-do=buy]').count() > 0, 'al tocar un solar «SE VENDE» aparece Comprar'); await tap('[data-do=buy]'); await p.waitForTimeout(300);
    ok(await G(() => window.__game.api.g().money) < where.money, 'comprar descuenta dinero');
    const w2 = await p.evaluate(id => { const v = window.__game.view, l = window.__game.api.g().lots[id]; return { x: v.ox + l.cx * v.s, y: v.oy + (l.by - 50) * v.s }; }, where.id);
    await pt(w2.x, w2.y); await p.waitForTimeout(300);
    ok(await p.locator('[data-do^="build:"]').count() > 0, 'solar propio muestra Construir'); await tap('[data-do^="build:"]'); await p.waitForTimeout(300);
    ok(await G(() => window.__game.api.g().lots.some(l => l.state === 'obra')), 'construir inicia la obra');
    await G(() => window.__game.sim(40)); ok(await G(() => window.__game.api.g().lots.some(l => l.state === 'edif' && l.invested > 0)), 'la obra termina');
    // pestañas
    for (const t of ['workers', 'mats', 'plans', 'money']) { await tap(`[data-tab=${t}]`); await p.waitForTimeout(120); ok(await p.locator('#bottom .body').isVisible(), 'pestaña ' + t); }
    // pausa y reanudar
    await tap('[data-top=pause]'); await p.waitForTimeout(200); ok(await G(() => window.__game.screen()) === 'pause', 'pausa'); await tap('button[data-m=resumeGame]'); await p.waitForTimeout(200); ok(await G(() => window.__game.screen()) === 'game', 'reanudar');
    // guardado: recargar y continuar
    await G(() => window.__game.sim(5)); await p.waitForTimeout(400);
    const before = await G(() => ({ lots: window.__game.api.g().lots.filter(l => l.state === 'edif').length, lvl: window.__game.api.g().levelId }));
    await p.reload(); await p.waitForTimeout(500);
    ok(await p.locator('button[data-m=continue]').count() > 0, 'tras recargar aparece Continuar'); await tap('button[data-m=continue]'); await p.waitForTimeout(500);
    const after = await G(() => ({ lots: window.__game.api.g().lots.filter(l => l.state === 'edif').length, lvl: window.__game.api.g().levelId }));
    ok(after.lots === before.lots && after.lvl === before.lvl, `continuar restaura la partida (${JSON.stringify(before)} vs ${JSON.stringify(after)})`);
    // opciones: cambiar, exportar, importar
    await G(() => window.__game.go('menu')); await p.waitForTimeout(150); await tap('button[data-m=options]'); await p.waitForTimeout(150);
    const t0 = await p.locator('button[data-o=music]').innerText(); await tap('button[data-o=music]'); await p.waitForTimeout(100); ok((await p.locator('button[data-o=music]').innerText()) !== t0, 'opción Música cambia');
    await tap('button[data-o=export]'); await p.waitForTimeout(300); await tap('button[data-o=import]'); await p.waitForTimeout(900);
    ok(code.length > 20, 'exportar entrega un código'); ok(await p.locator('button[data-m=campaign], button[data-m=continue]').count() > 0, 'importar recarga el juego sin romperse');
    // editor
    await p.waitForTimeout(300); await tap('button[data-m=editor]'); await p.waitForTimeout(300); ok(await p.locator('[data-ed=play]').count() > 0, 'editor abre'); await tap('[data-ed=play]'); await p.waitForTimeout(500);
    ok(await G(() => window.__game.screen()) === 'game', 'el editor permite jugar el nivel');
    ok(errs.length === 0, 'sin errores de JS: ' + errs.join('|')); await ctx.close();
  }
  await b.close(); console.log(bad ? `\n${bad} FALLAS` : '\nAuditoría OK'); process.exit(bad ? 1 : 0);
})();
