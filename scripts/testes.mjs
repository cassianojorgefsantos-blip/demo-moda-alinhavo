// Testes de comportamento: toque real em 390x844, calculadora, âncoras, movimento reduzido, lookbook.
import { chromium } from 'playwright';
const base = process.env.URL || 'http://localhost:5311';
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
const ok = (c, m) => console.log(c ? 'OK  ' : 'FALHA', m);
const sleep = (p, t) => p.waitForTimeout(t);

/* ---------- 1. toque real em 390x844 ---------- */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = [];
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(base, { waitUntil: 'networkidle' }); await sleep(p, 2200);
  const tapEl = async (sel) => {
    const el = p.locator(sel).first();
    await el.scrollIntoViewIfNeeded(); await sleep(p, 500);
    const bx = await el.boundingBox();
    await p.touchscreen.tap(bx.x + bx.width / 2, bx.y + bx.height / 2); await sleep(p, 700);
  };
  const tapAt = async (sel) => {
    // toque real em coordenadas; se algo cobre o alvo (ou ele está fora da tela), rola o painel aberto e tenta de novo
    for (let i = 0; i < 6; i++) {
      const bx = await p.locator(sel).first().boundingBox();
      const cx = bx.x + bx.width / 2, cy = bx.y + bx.height / 2;
      const hit = await p.evaluate(([x, y, s]) => { const e = document.elementFromPoint(x, y); const t = document.querySelector(s); return !!e && (t === e || t.contains(e) || e.contains(t) && e !== document.body && e.tagName !== 'HTML'); }, [cx, cy, sel.replace(' >> nth=0', '')]);
      if (hit && cy > 0 && cy < 844) { await p.touchscreen.tap(cx, cy); await sleep(p, 600); return; }
      await p.evaluate(() => { const m = document.querySelector('.modal.is-open .modal__p, .drawer.is-open .drawer__b'); if (m) m.scrollBy(0, 140); });
      await sleep(p, 250);
    }
    throw new Error('não consegui tocar em ' + sel);
  };
  // peça 1: Camiseta Essencial (M)
  await tapEl('#catalogo [data-vista="camiseta-essencial"] >> nth=0');
  await p.screenshot({ path: 'shots/390-vista.png' });
  await tapAt('[data-v-tam="M"]');
  await tapAt('[data-v-add]');
  ok(await p.locator('#vista').isHidden() || !(await p.locator('#vista').evaluate((e) => e.classList.contains('is-open'))), 'vista fecha depois de adicionar');
  await sleep(p, 500);
  // peça 2: Camisa Cubana, cor Azul névoa, tamanho G
  await tapEl('#catalogo [data-vista="camisa-cubana"] >> nth=0');
  await tapAt('[data-v-cor="Azul névoa"]');
  await tapAt('[data-v-tam="G"]');
  await tapAt('[data-v-add]');
  await sleep(p, 700);
  // fixo na tela? toque no botão fixo da sacola, depois de rolar a página inteira
  await p.evaluate(() => window.scrollTo(0, 5000)); await sleep(p, 600);
  const fab = await p.locator('.fab').boundingBox();
  ok(fab.y + fab.height <= 844 && fab.y > 700, `botão fixo da sacola colado na tela (y=${Math.round(fab.y)}, h=${fab.height})`);
  await p.touchscreen.tap(fab.x + fab.width / 2, fab.y + fab.height / 2); await sleep(p, 800);
  ok(await p.locator('#sacola').evaluate((e) => e.classList.contains('is-open')), 'toque no botão fixo abre a sacola');
  await p.screenshot({ path: 'shots/390-sacola.png' });
  let href = decodeURIComponent(await p.getAttribute('[data-wa]', 'href'));
  console.log('WhatsApp (retirar):\n' + href.replace('https://wa.me/', 'wa.me/'));
  ok(href.includes('1x Camiseta Essencial · Branco · M · R$ 59,00') && href.includes('1x Camisa Cubana de Linho · Azul névoa · G · R$ 169,00') && href.includes('Total: R$ 228,00') && href.includes('Retirar na loja'), 'mensagem com 2 peças de tamanhos diferentes, total R$ 228,00 e retirada');
  // entrega
  await tapAt('input[value="entrega"]');
  href = decodeURIComponent(await p.getAttribute('[data-wa]', 'href'));
  console.log('WhatsApp (entrega):\n' + href.replace('https://wa.me/', 'wa.me/'));
  ok(href.includes('Entrega (Recife e região)'), 'mensagem muda para entrega');
  // quantidade
  await tapAt('[data-q="1"] >> nth=0');
  href = decodeURIComponent(await p.getAttribute('[data-wa]', 'href'));
  ok(href.includes('2x Camiseta Essencial') && href.includes('Total: R$ 287,00'), 'quantidade 2 recalcula (R$ 287,00)');
  // persistência
  await p.reload({ waitUntil: 'networkidle' }); await sleep(p, 1500);
  ok((await p.locator('.fab [data-bag-count]').textContent()) === '3', 'sacola guardada no localStorage (3 itens depois de recarregar)');
  // filtro: gaveta de baixo
  await tapEl('[data-open-filters]');
  await p.screenshot({ path: 'shots/390-filtros.png' });
  const gav = await p.locator('#filtros').boundingBox();
  ok(gav.y + gav.height >= 843 && gav.y > 40, `gaveta de filtros vem de baixo (topo y=${Math.round(gav.y)})`);
  await tapAt('#filtros [data-f-cat="calçados"]');
  await tapAt('#filtros [data-f-tam="38"]');
  const cnt = await p.locator('[data-count]').textContent();
  ok(/^\d+ de 16/.test(cnt), 'filtro calçados + 38: ' + cnt);
  console.log('erros de console (390):', errs);
  await ctx.close();
}

/* ---------- 2. calculadora: 3 casos ---------- */
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  await p.goto(base, { waitUntil: 'networkidle' }); await sleep(p, 1500);
  const caso = async (g, med, esperado) => {
    await p.click(`[data-calc="secao"] [data-g="${g}"]`);
    for (const [k, v] of Object.entries(med)) await p.fill(`[data-calc="secao"] input[name="${k}"]`, String(v));
    await p.click('[data-calc="secao"] button[type=submit]'); await sleep(p, 250);
    const t = (await p.locator('[data-calc="secao"] .res__h b').first().textContent());
    ok(t === esperado, `calculadora ${g === 'f' ? 'feminino' : 'masculino'} ${JSON.stringify(med)} => ${t} (esperado ${esperado})`);
  };
  await caso('f', { busto: 90, cintura: 70, quadril: 98 }, 'P');
  await caso('f', { busto: 96, cintura: 80, quadril: 106 }, 'M');
  await caso('m', { torax: 104, cintura: 90 }, 'G');
  await caso('f', { busto: 90, cintura: 80, quadril: 100 }, 'M'); // medidas mistas: vale a maior
  // lembra e pré-seleciona
  await p.evaluate(() => scrollTo(0, 0));
  await p.reload({ waitUntil: 'networkidle' }); await sleep(p, 1500);
  await p.locator('#catalogo [data-vista="camiseta-essencial"] >> nth=0').scrollIntoViewIfNeeded();
  await p.locator('#catalogo [data-vista="camiseta-essencial"] >> nth=0').click(); await sleep(p, 600);
  const marcado = await p.locator('[data-v-tam][aria-checked="true"]').first().textContent();
  ok(marcado.trim() === 'M', 'tamanho lembrado (M, do último resultado) vem marcado na vista rápida: ' + marcado.trim());
  // "Não sabe seu tamanho?" abre a calculadora e devolve o tamanho
  await p.click('[data-v-ajuda]'); await sleep(p, 500);
  await p.fill('#calc-modal input[name="busto"]', '96'); await p.fill('#calc-modal input[name="cintura"]', '80'); await p.fill('#calc-modal input[name="quadril"]', '106');
  await sleep(p, 300);
  await p.screenshot({ path: 'shots/1440-calc-modal.png' });
  await p.click('#calc-modal [data-usar]'); await sleep(p, 700);
  const marcado2 = await p.locator('[data-v-tam][aria-checked="true"]').first().textContent();
  ok(marcado2.trim() === 'M', 'calculadora dentro da vista devolve o tamanho M: ' + marcado2.trim());
  await p.screenshot({ path: 'shots/1440-vista.png' });
  await ctx.close();
}

/* ---------- 3. âncoras do menu ---------- */
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  await p.goto(base, { waitUntil: 'networkidle' }); await sleep(p, 2000);
  for (const [href, nome] of [['#novidades', 'Novidades'], ['#catalogo', 'Catálogo'], ['#tamanho', 'Descubra seu tamanho'], ['#lookbook', 'Lookbook'], ['#loja', 'Loja']]) {
    await p.click(`.nav a[href="${href}"]`); await sleep(p, 2200);
    const r = await p.evaluate((h) => { const e = document.querySelector(h); const hh = document.querySelector('.top').offsetHeight; return { top: Math.round(e.getBoundingClientRect().top), hh }; }, href);
    ok(Math.abs(r.top - (r.hh + 16)) <= 4 || (href === '#lookbook' && r.top <= r.hh + 20 && r.top >= 0), `${nome}: topo da seção a ${r.top}px (cabeçalho ${r.hh}px)`);
    if (href === '#lookbook') await p.screenshot({ path: 'shots/1440-lookbook-ancora.png' });
  }
  await ctx.close();
}

/* ---------- 4. lookbook: progresso e profundidade ---------- */
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  await p.goto(base, { waitUntil: 'networkidle' }); await sleep(p, 2000);
  const modo = await p.getAttribute('#lookbook', 'data-mode');
  ok(modo === 'fixo', 'lookbook em modo fixo (rolagem horizontal) no desktop: ' + modo);
  const info = await p.evaluate(() => { const s = document.querySelector('#lookbook'); return { top: s.getBoundingClientRect().top + scrollY, h: s.offsetHeight }; });
  const hh = 64 + 34;
  const amostras = [];
  for (const f of [0.02, 0.25, 0.5, 0.75, 0.98]) {
    const y = info.top - 64 + f * (info.h - 836);
    await p.evaluate((yy) => window.scrollTo(0, yy), y); await sleep(p, 900);
    await p.screenshot({ path: `shots/1440-lookbook-${String(Math.round(f * 100)).padStart(2, '0')}.png` });
    amostras.push(await p.evaluate(() => {
      const t = document.querySelector('[data-look-track]');
      const l = document.querySelector('.lk');
      const g = (e, c) => new DOMMatrix(getComputedStyle(e.querySelector(c)).transform).m41;
      const lks = [...document.querySelectorAll('.lk')];
      return { track: new DOMMatrix(getComputedStyle(t).transform).m41, far: g(lks[1], '.lk__far'), near: g(lks[1], '.lk__near'), sh: g(lks[1], '.lk__shadow'), left1: lks[1].getBoundingClientRect().left };
    }));
  }
  console.log('amostras lookbook', JSON.stringify(amostras.map((a) => ({ track: Math.round(a.track), far: Math.round(a.far), near: Math.round(a.near), sh: Math.round(a.sh) }))));
  const [a, c] = [amostras[1], amostras[3]];
  const dTrack = c.track - a.track, dFar = c.far - a.far, dNear = c.near - a.near, dSh = c.sh - a.sh;
  console.log('deslocamentos entre 25% e 75%:', { trilha: Math.round(dTrack), fundo: Math.round(dFar), frente: Math.round(dNear), sombra: Math.round(dSh) });
  ok(Math.abs(dFar) > 0 && Math.sign(dFar) !== Math.sign(dTrack) && Math.sign(dNear) === Math.sign(dTrack), 'fundo anda contra a trilha (mais devagar) e a frente anda a favor (mais rápido)');
  ok(Math.abs(Math.abs(dSh / dNear) - 0.25) < 0.02, 'sombra anda 1/4 do deslocamento extra da frente: ' + (dSh / dNear).toFixed(3));
  // comprar o look
  await p.evaluate((y) => window.scrollTo(0, y), info.top - 64 + 5); await sleep(p, 800);
  await p.click('[data-comprar="look1"]'); await sleep(p, 700);
  await p.screenshot({ path: 'shots/1440-look-modal.png' });
  await p.selectOption('[data-lf-tam="0"]', 'M'); await p.selectOption('[data-lf-tam="1"]', 'M');
  await p.click('[data-lf-add]'); await sleep(p, 500);
  const msg = await p.locator('[data-lf-err]').count();
  ok((await p.locator('.fab [data-bag-count]').textContent()) === '3', 'comprar o look adiciona as 3 peças à sacola');
  await ctx.close();
}

/* ---------- 5. movimento reduzido ---------- */
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  await p.goto(base, { waitUntil: 'networkidle' }); await sleep(p, 1500);
  ok((await p.getAttribute('#lookbook', 'data-mode')) === 'carrossel', 'movimento reduzido: lookbook vira carrossel');
  const r = await p.evaluate(() => { const t = document.querySelector('[data-look-track]'); const cs = getComputedStyle(t); return { ox: cs.overflowX, snap: cs.scrollSnapType, sw: t.scrollWidth, cw: t.clientWidth, h1: getComputedStyle(document.querySelector('.hero__h')).visibility, op: getComputedStyle(document.querySelector('[data-hero]')).opacity }; });
  ok(r.ox === 'auto' && r.snap.includes('x') && r.sw > r.cw, `carrossel com scroll-snap (${r.snap}) e rolagem lateral (${r.sw} > ${r.cw})`);
  ok(r.h1 === 'visible' && r.op === '1', 'sem animação escondendo o conteúdo (título visível, opacidade 1)');
  await p.locator('#lookbook').scrollIntoViewIfNeeded(); await sleep(p, 500);
  await p.screenshot({ path: 'shots/1440-reduzido-lookbook.png' });
  await ctx.close();
}
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  await p.goto(base, { waitUntil: 'networkidle' }); await sleep(p, 1500);
  ok((await p.getAttribute('#lookbook', 'data-mode')) === 'carrossel', 'celular: lookbook é carrossel');
  await p.locator('#lookbook').scrollIntoViewIfNeeded(); await sleep(p, 600);
  await p.evaluate(() => { const y = document.querySelector('#lookbook').getBoundingClientRect().top + scrollY - 64; scrollTo(0, y); }); await sleep(p, 700);
  await p.screenshot({ path: 'shots/390-lookbook.png' });
  await ctx.close();
}
await b.close();
