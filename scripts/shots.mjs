// Capturas de página inteira em 390, 768 e 1440 + checagens de overflow, erros de console e elementos fixos.
import { chromium } from 'playwright';
const base = process.env.URL || 'http://localhost:5311';
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
for (const [w, h] of [[390, 844], [768, 1024], [1440, 900]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 700, isMobile: w < 700, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); const errs = [];
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(base, { waitUntil: 'networkidle' }); await p.waitForTimeout(2600);
  await p.screenshot({ path: `shots/${w}-hero.png` });
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += h * 0.6) { await p.evaluate((yy) => window.scrollTo(0, yy), y); await p.waitForTimeout(260); }
  await p.waitForTimeout(1200);
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(900);
  await p.screenshot({ path: `shots/${w}-full.png`, fullPage: true });
  const r = await p.evaluate(() => {
    const de = document.documentElement;
    const fixed = [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'fixed').map((e) => {
      let a = e.parentElement, bad = null;
      while (a && a !== document.documentElement) { const s = getComputedStyle(a); if (s.transform !== 'none' || s.filter !== 'none' || s.backdropFilter !== 'none' || s.willChange.includes('transform') || s.contain.includes('paint')) bad = a.tagName + '.' + a.className; a = a.parentElement; }
      return { el: e.tagName + '.' + e.className, parent: e.parentElement.tagName, bad };
    });
    // html tem overflow-x: clip, então scrollWidth não acusa nada: medimos cada elemento visível.
    const vw = de.clientWidth;
    const fora = [...document.querySelectorAll('body *')].filter((e) => {
      if (e.closest('.look') || e.closest('[hidden]') || e.closest('.fab,.toast,.scrim,.drawer,.modal,.mnav,.demo,.sr,.skip,.hero__fig')) return false;
      const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false;
      const s = getComputedStyle(e); if (s.position === 'fixed' || s.visibility === 'hidden') return false;
      return r.right > vw + 1 || r.left < -1;
    }).slice(0, 8).map((e) => e.tagName + '.' + e.className + ' ' + Math.round(e.getBoundingClientRect().left) + '..' + Math.round(e.getBoundingClientRect().right));
    return { overflowX: de.scrollWidth - de.clientWidth, fora, height: de.scrollHeight, fixed: fixed.filter((f) => f.bad || f.parent !== 'BODY') };
  });
  console.log(w, JSON.stringify(r), 'errs', errs);
  await ctx.close();
}
await b.close();
