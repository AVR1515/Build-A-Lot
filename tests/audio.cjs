// Analiza el audio sin altavoces: la música y cada efecto deben sonar (no silencio), sin saturar (clipping).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(process.env.URL || 'http://localhost:4173/'); await p.waitForTimeout(400);
  let bad = 0;
  for (const w of ['music', 'click', 'coin', 'build', 'done', 'error', 'win', 'lose', 'buy', 'star']) {
    const r = await p.evaluate(async w => window.__game.analyzeAudio(w, w === 'music' ? 16 : 2), w);
    const ok = r.peak > 0.05 && r.peak < 1 && r.clips === 0 && (w !== 'music' || (r.rms > 0.02 && r.silentRatio < 0.4));
    if (!ok) bad++;
    console.log(w.padEnd(6), ok ? 'OK ' : 'MAL', JSON.stringify(r));
  }
  console.log(errs.length ? errs : 'sin errores de JS'); await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
