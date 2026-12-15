import './styles.css';
import './hero';
import {
  PECAS, LOOKS, CATEGORIAS, TAMANHOS_FILTRO, FAIXAS, FAMILIAS_LISTA, FAMILIA_HEX, HOURS,
  brl, brl0, disponivel, familia, img, peca, recifeAgora, type Peca,
} from './data';
import { $, $$, esc, reduzido, rolagem } from './dom';
import { adicionar, aoMudar, definirEntrega, estado, mudarQtd, remover, total, totalQtd, urlWhatsApp } from './cart';
import { montarCalc } from './calc';
import { lembrado } from './sizing';

document.documentElement.classList.add('js');
const rm = reduzido();
if (rm) document.documentElement.classList.add('rm');
const toque = matchMedia('(hover: none)');

/* ============ Camadas (gaveta, modal, menu) ============ */
const scrim = $('[data-scrim]');
const abertas: HTMLElement[] = [];
let foco: HTMLElement | null = null;
function mostrar(el: HTMLElement) {
  if (el.classList.contains('is-open')) return;
  if (!abertas.length) foco = document.activeElement as HTMLElement | null;
  el.hidden = false;
  scrim.hidden = false;
  abertas.push(el);
  rolagem.parar();
  document.documentElement.classList.add('lock');
  requestAnimationFrame(() => {
    el.classList.add('is-open'); scrim.classList.add('is-open');
    const alvo = el.querySelector<HTMLElement>('[data-foco]') || el.querySelector<HTMLElement>('button, a[href], input, select');
    alvo?.focus({ preventScroll: true });
  });
}
function esconder(el: HTMLElement) {
  const i = abertas.indexOf(el); if (i < 0) return;
  abertas.splice(i, 1);
  el.classList.remove('is-open');
  if (!abertas.length) { scrim.classList.remove('is-open'); document.documentElement.classList.remove('lock'); rolagem.voltar(); foco?.focus({ preventScroll: true }); }
  setTimeout(() => { if (!el.classList.contains('is-open')) el.hidden = true; if (!abertas.length) scrim.hidden = true; }, 320);
}
const fecharTodas = () => [...abertas].reverse().forEach(esconder);
scrim.addEventListener('click', () => esconder(abertas[abertas.length - 1]));
document.addEventListener('keydown', (e) => {
  const topo = abertas[abertas.length - 1];
  if (!topo) return;
  if (e.key === 'Escape') { esconder(topo); return; }
  if (e.key === 'Tab') {
    const f = $$<HTMLElement>('button:not([disabled]), a[href], input, select, summary, [tabindex="0"]', topo).filter((x) => x.offsetParent !== null);
    if (!f.length) return;
    const a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }
});

/* ============ Toast ============ */
const toastEl = $('[data-toast]');
let toastT = 0;
function toast(html: string) {
  toastEl.innerHTML = html;
  toastEl.classList.add('is-on');
  clearTimeout(toastT);
  toastT = window.setTimeout(() => toastEl.classList.remove('is-on'), 3600);
}

/* ============ Filtros e catálogo ============ */
type Filtros = { cats: Set<string>; tams: Set<string>; cores: Set<string>; preco: string };
const F: Filtros = { cats: new Set(), tams: new Set(), cores: new Set(), preco: 'todas' };
let ordem = 'novidades';
const grid = $('[data-grid]');

const passa = (p: Peca, f: Filtros) =>
  (!f.cats.size || f.cats.has(p.categoria)) &&
  (!f.tams.size || [...f.tams].some((t) => disponivel(p, t))) &&
  (!f.cores.size || p.cores.some((c) => f.cores.has(familia(c.nome)))) &&
  FAIXAS.find((x) => x.k === f.preco)!.ok(p.preco);
const nAtivos = () => F.cats.size + F.tams.size + F.cores.size + (F.preco !== 'todas' ? 1 : 0);

function listaFiltrada() {
  const l = PECAS.filter((p) => passa(p, F));
  if (ordem === 'menor') l.sort((a, b) => a.preco - b.preco);
  else if (ordem === 'maior') l.sort((a, b) => b.preco - a.preco);
  else l.sort((a, b) => Number(b.novo) - Number(a.novo));
  return l;
}

const chip = (attr: string, val: string, label: string, on: boolean, extra = '') =>
  `<button type="button" class="chip" ${attr}="${esc(val)}" aria-pressed="${on}"${extra}>${label}</button>`;
function filtrosHtml() {
  return `
  <fieldset><legend>Categoria</legend><div class="chips">${CATEGORIAS.map((c) => chip('data-f-cat', c, c[0].toUpperCase() + c.slice(1), F.cats.has(c))).join('')}</div></fieldset>
  <fieldset><legend>Tamanho</legend>
    <p class="fs__sub">Roupas</p><div class="chips">${['P', 'M', 'G', 'GG'].map((t) => chip('data-f-tam', t, t, F.tams.has(t))).join('')}</div>
    <p class="fs__sub">Calçados</p><div class="chips chips--num">${TAMANHOS_FILTRO.slice(4).map((t) => chip('data-f-tam', t, t, F.tams.has(t))).join('')}</div>
  </fieldset>
  <fieldset><legend>Cor</legend><div class="sw">${FAMILIAS_LISTA.map((c) => `<button type="button" class="swatch" data-f-cor="${c}" aria-pressed="${F.cores.has(c)}" aria-label="${c}" title="${c}" style="--c:${FAMILIA_HEX[c]}"></button>`).join('')}</div></fieldset>
  <fieldset><legend>Preço</legend><div class="chips">${FAIXAS.map((x) => chip('data-f-preco', x.k, x.label, F.preco === x.k)).join('')}</div></fieldset>
  <button type="button" class="lnk lnk--sm" data-f-limpar${nAtivos() ? '' : ' disabled'}>Limpar filtros</button>`;
}

function cardHtml(p: Peca, sizes: string, i = 0, drop = false) {
  const cores = p.cores.map((c) => `<i style="--c:${c.hex}" title="${esc(c.nome)}"></i>`).join('');
  return `<article class="card${drop ? ' card--drop' : ''}" data-id="${p.id}">
    <div class="card__m">
      <button type="button" class="card__img" data-vista="${p.id}" aria-label="Ver ${esc(p.nome)}, ${brl0(p.preco)}">
        ${img(p.fotos[0], sizes, { lazy: true, cls: 'a' })}${img(p.fotos[1], sizes, { lazy: true, cls: 'b' })}
      </button>
      ${p.novo ? '<span class="tag">Nova</span>' : ''}
      <button type="button" class="card__swap" data-swap aria-label="Ver outra foto de ${esc(p.nome)}" aria-pressed="false"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M3 7h12l-3-3M17 13H5l3 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    </div>
    <div class="card__i">
      <h3><button type="button" class="card__n" data-vista="${p.id}">${esc(p.nome)}</button></h3>
      <p class="card__p" data-assumed>${brl0(p.preco)}</p>
      <p class="card__c" aria-label="Cores: ${esc(p.cores.map((c) => c.nome).join(', '))}">${cores}</p>
    </div>
  </article>`;
}

function sugestoes() {
  const out: { rot: string; acao: string; n: number }[] = [];
  const tenta = (rot: string, acao: string, f: Filtros) => { const n = PECAS.filter((p) => passa(p, f)).length; if (n) out.push({ rot, acao, n }); };
  if (F.tams.size) tenta(`Tirar o filtro de tamanho`, 'tams', { ...F, tams: new Set() });
  if (F.cores.size) tenta(`Tirar o filtro de cor`, 'cores', { ...F, cores: new Set() });
  if (F.preco !== 'todas') tenta(`Tirar o filtro de preço`, 'preco', { ...F, preco: 'todas' });
  if (F.cats.size) tenta(`Tirar o filtro de categoria`, 'cats', { ...F, cats: new Set() });
  return out.sort((a, b) => b.n - a.n).slice(0, 2);
}

function renderCatalogo(animar = true) {
  const ae = document.activeElement as HTMLElement | null;
  const chave = ae && ae.closest('[data-filters-desk],[data-filters-mob],[data-active]') ? [...ae.attributes].find((a) => a.name.startsWith('data-f-')) : null;
  const dentro = ae ? (ae.closest('[data-filters-mob]') ? '[data-filters-mob]' : ae.closest('[data-filters-desk]') ? '[data-filters-desk]' : null) : null;
  const l = listaFiltrada();
  $('[data-count]').textContent = `${l.length} de ${PECAS.length} peças`;
  $('[data-filter-count]').textContent = String(nAtivos());
  $('[data-filter-count]').hidden = !nAtivos();
  grid.innerHTML = l.length
    ? l.map((p, i) => cardHtml(p, '(max-width:700px) 46vw, (max-width:1100px) 30vw, 22vw', i)).join('')
    : `<div class="empty"><p class="empty__t">Nenhuma peça com essa combinação.</p><p>Tente afrouxar um filtro:</p><div class="empty__a">${sugestoes().map((s) => `<button type="button" class="btn btn--ghost btn--sm" data-f-solta="${s.acao}">${s.rot} <b>(${s.n} ${s.n === 1 ? 'peça' : 'peças'})</b></button>`).join('')}<button type="button" class="btn btn--sm" data-f-limpar>Limpar tudo</button></div></div>`;
  const ativos: string[] = [];
  F.cats.forEach((c) => ativos.push(`<button type="button" class="chip chip--on" data-f-cat="${esc(c)}" aria-label="Remover filtro ${esc(c)}">${esc(c)} <span aria-hidden="true">×</span></button>`));
  F.tams.forEach((c) => ativos.push(`<button type="button" class="chip chip--on" data-f-tam="${esc(c)}" aria-label="Remover filtro tamanho ${esc(c)}">Tam. ${esc(c)} <span aria-hidden="true">×</span></button>`));
  F.cores.forEach((c) => ativos.push(`<button type="button" class="chip chip--on" data-f-cor="${esc(c)}" aria-label="Remover filtro cor ${esc(c)}">${esc(c)} <span aria-hidden="true">×</span></button>`));
  if (F.preco !== 'todas') ativos.push(`<button type="button" class="chip chip--on" data-f-preco="todas" aria-label="Remover filtro de preço">${FAIXAS.find((x) => x.k === F.preco)!.label} <span aria-hidden="true">×</span></button>`);
  $('[data-active]').innerHTML = ativos.join('');
  const html = filtrosHtml();
  $('[data-filters-desk]').innerHTML = html;
  $('[data-filters-mob]').innerHTML = html;
  $('[data-filter-apply]').textContent = `Ver ${l.length} ${l.length === 1 ? 'peça' : 'peças'}`;
  if (chave && dentro) document.querySelector<HTMLElement>(`${dentro} [${chave.name}="${CSS.escape(chave.value)}"]`)?.focus({ preventScroll: true });
  if (animar && !rm) $$('.grid .card, .grid .empty').forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: Math.min(i, 12) * 30, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }));
}
const alterna = (s: Set<string>, v: string) => (s.has(v) ? s.delete(v) : s.add(v));
function limpar() { F.cats.clear(); F.tams.clear(); F.cores.clear(); F.preco = 'todas'; }
document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const b = t.closest<HTMLElement>('[data-f-cat],[data-f-tam],[data-f-cor],[data-f-preco],[data-f-limpar],[data-f-solta]');
  if (!b || b.hasAttribute('disabled')) return;
  if (b.dataset.fCat) alterna(F.cats, b.dataset.fCat);
  else if (b.dataset.fTam) alterna(F.tams, b.dataset.fTam);
  else if (b.dataset.fCor) alterna(F.cores, b.dataset.fCor);
  else if (b.dataset.fPreco) F.preco = b.dataset.fPreco;
  else if (b.dataset.fSolta) { const k = b.dataset.fSolta; if (k === 'cats') F.cats.clear(); if (k === 'tams') F.tams.clear(); if (k === 'cores') F.cores.clear(); if (k === 'preco') F.preco = 'todas'; }
  else limpar();
  renderCatalogo(true);
});
$<HTMLSelectElement>('[data-sort]').addEventListener('change', (e) => { ordem = (e.target as HTMLSelectElement).value; renderCatalogo(true); });
$('[data-open-filters]').addEventListener('click', () => mostrar($('#filtros')));

/* ============ Novidades e trocas de foto ============ */
$('[data-novidades]').innerHTML = PECAS.filter((p) => p.novo).slice(0, 4).map((p, i) => cardHtml(p, '(max-width:700px) 46vw, 24vw', i, true)).join('');
document.addEventListener('click', (e) => {
  const s = (e.target as HTMLElement).closest<HTMLElement>('[data-swap]');
  if (!s) return;
  const card = s.closest('.card')!;
  const on = card.classList.toggle('is-alt');
  s.setAttribute('aria-pressed', String(on));
});

/* ============ Vista rápida ============ */
const vistaEl = $('#vista'), vista = $('[data-vista-p]');
type VS = { p: Peca; cor: string; tam: string; foto: number; origem: HTMLElement | null };
let vs: VS | null = null;
const tamPadrao = (p: Peca) => {
  const l = lembrado();
  return l && disponivel(p, l.t) ? l.t : '';
};
function renderVista() {
  if (!vs) return;
  const { p } = vs;
  const roupa = p.tamanhos.includes('P');
  const lem = lembrado();
  vista.innerHTML = `
    <button class="x" type="button" data-close aria-label="Fechar"><i></i><i></i></button>
    <div class="v__gal">
      <div class="v__main">${img(p.fotos[vs.foto], '(max-width:800px) 92vw, 46vw', { lazy: false })}${p.novo ? '<span class="tag">Nova</span>' : ''}</div>
      <div class="v__th" role="group" aria-label="Fotos">${p.fotos.map((k, i) => `<button type="button" data-v-foto="${i}" aria-pressed="${vs!.foto === i}" aria-label="Foto ${i + 1} de ${p.fotos.length}">${img(k, '90px', { lazy: false, alt: '' })}</button>`).join('')}</div>
    </div>
    <div class="v__i">
      <p class="v__cat">${p.categoria}</p>
      <h2 id="v-t">${esc(p.nome)}</h2>
      <p class="v__price" data-assumed>${brl0(p.preco)}</p>
      <p class="v__desc">${esc(p.descricao)}</p>
      <fieldset class="v__f"><legend>Cor: <b>${esc(vs.cor)}</b></legend>
        <div class="v__cores" role="radiogroup" aria-label="Cor">${p.cores.map((c) => `<button type="button" role="radio" class="swatch swatch--l" data-v-cor="${esc(c.nome)}" aria-checked="${vs!.cor === c.nome}" aria-label="${esc(c.nome)}" title="${esc(c.nome)}" style="--c:${c.hex}"></button>`).join('')}</div>
      </fieldset>
      <fieldset class="v__f"><legend>Tamanho${vs.tam ? `: <b>${vs.tam}</b>` : ''}</legend>
        <div class="v__tams" role="radiogroup" aria-label="Tamanho" data-tams>${p.tamanhos.map((t) => {
          const ok = disponivel(p, t);
          return `<button type="button" role="radio" class="tam${ok ? '' : ' is-out'}" data-v-tam="${t}" aria-checked="${vs!.tam === t}"${ok ? '' : ' disabled'}>${t}${ok ? '' : '<span class="sr"> (esgotado)</span>'}</button>`;
        }).join('')}</div>
        ${roupa ? `<button type="button" class="lnk lnk--sm" data-v-ajuda>Não sabe seu tamanho?</button>${lem && tamPadrao(p) === vs.tam ? `<span class="v__mem">Marcado pelo seu resultado (${lem.t}).</span>` : ''}` : ''}
        <p class="v__err" role="alert" data-v-err></p>
      </fieldset>
      <div class="v__buy"><button class="btn btn--wide" type="button" data-v-add>Adicionar à sacola</button>
      <p class="v__note">${p.esgotados.length ? 'Tamanhos riscados estão esgotados.' : 'Todos os tamanhos disponíveis.'} Peça por WhatsApp, sem cadastro.</p></div>
    </div>`;
}
function abrirVista(id: string, origem: HTMLElement | null) {
  const p = peca(id);
  vs = { p, cor: p.cores[0].nome, tam: tamPadrao(p) || (p.tamanhos.length === 1 && disponivel(p, p.tamanhos[0]) ? p.tamanhos[0] : ''), foto: 0, origem };
  renderVista();
  mostrar(vistaEl);
}
vistaEl.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  if (t === vistaEl || t.closest('[data-close]')) { esconder(vistaEl); return; }
  if (!vs) return;
  const ft = t.closest<HTMLElement>('[data-v-foto]');
  const co = t.closest<HTMLElement>('[data-v-cor]');
  const ta = t.closest<HTMLElement>('[data-v-tam]');
  if (ft) { vs.foto = Number(ft.dataset.vFoto); renderVista(); $<HTMLElement>(`[data-v-foto="${vs.foto}"]`, vista).focus(); }
  else if (co) { vs.cor = co.dataset.vCor!; renderVista(); $<HTMLElement>(`[data-v-cor="${CSS.escape(vs.cor)}"]`, vista).focus(); }
  else if (ta && !ta.hasAttribute('disabled')) { vs.tam = ta.dataset.vTam!; renderVista(); $<HTMLElement>(`[data-v-tam="${vs.tam}"]`, vista).focus(); }
  else if (t.closest('[data-v-ajuda]')) abrirCalcModal((tam) => { if (vs && disponivel(vs.p, tam)) { vs.tam = tam; renderVista(); } else toast(`O tamanho ${tam} está esgotado nesta peça.`); });
  else if (t.closest('[data-v-add]')) {
    if (!vs.tam) { $('[data-v-err]', vista).textContent = 'Escolha um tamanho para adicionar.'; $<HTMLElement>('[data-tams] button:not([disabled])', vista)?.focus(); return; }
    adicionar(vs.p.id, vs.cor, vs.tam);
    const nome = vs.p.nome, tam = vs.tam;
    esconder(vistaEl);
    toast(`<b>${esc(nome)}</b> (${tam === 'Único' ? 'tamanho único' : tam}) na sacola. <button type="button" class="lnk lnk--sm" data-open-bag>Ver sacola</button>`);
    bump();
  }
});
document.addEventListener('click', (e) => {
  const v = (e.target as HTMLElement).closest<HTMLElement>('[data-vista]');
  if (v) abrirVista(v.dataset.vista!, v);
});

/* ---- look: escolher cor e tamanho de cada peça ---- */
function abrirLook(id: string) {
  const l = LOOKS.find((x) => x.id === id)!;
  const pecas = l.pecas.map(peca);
  const lem = lembrado();
  vs = null;
  const totalLook = pecas.reduce((s, p) => s + p.preco, 0);
  vista.innerHTML = `
    <button class="x" type="button" data-close aria-label="Fechar"><i></i><i></i></button>
    <div class="v__gal"><div class="v__main">${img(l.foto, '(max-width:800px) 92vw, 46vw', { lazy: false })}</div></div>
    <div class="v__i" data-look-form="${l.id}">
      <p class="v__cat">Comprar o look</p>
      <h2 id="v-t">${esc(l.nome)}</h2>
      <p class="v__desc">Escolha cor e tamanho de cada peça. As peças vão juntas para a sacola.</p>
      <ul class="lf">${pecas.map((p, i) => {
        const pad = lem && disponivel(p, lem.t) ? lem.t : p.tamanhos.length === 1 ? p.tamanhos[0] : '';
        return `<li><span class="lf__n">${esc(p.nome)} <b>${brl0(p.preco)}</b></span>
          <label class="sel"><span>Cor</span><select data-lf-cor="${i}">${p.cores.map((c) => `<option>${esc(c.nome)}</option>`).join('')}</select></label>
          <label class="sel"><span>Tamanho</span><select data-lf-tam="${i}"><option value="">Escolha</option>${p.tamanhos.map((t) => `<option value="${t}"${disponivel(p, t) ? '' : ' disabled'}${t === pad ? ' selected' : ''}>${t}${disponivel(p, t) ? '' : ' (esgotado)'}</option>`).join('')}</select></label></li>`;
      }).join('')}</ul>
      <p class="v__err" role="alert" data-lf-err></p>
      <div class="v__buy"><button class="btn btn--wide" type="button" data-lf-add>Adicionar o look à sacola <span>${brl0(totalLook)}</span></button></div>
    </div>`;
  mostrar(vistaEl);
}
vistaEl.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-lf-add]');
  if (!b) return;
  const form = $('[data-look-form]', vista);
  const l = LOOKS.find((x) => x.id === form.dataset.lookForm)!;
  const pecas = l.pecas.map(peca);
  const escolhas = pecas.map((p, i) => ({ p, cor: $<HTMLSelectElement>(`[data-lf-cor="${i}"]`, form).value, tam: $<HTMLSelectElement>(`[data-lf-tam="${i}"]`, form).value }));
  const falta = escolhas.find((x) => !x.tam);
  if (falta) { $('[data-lf-err]', form).textContent = `Escolha o tamanho de: ${falta.p.nome}.`; return; }
  escolhas.forEach((x) => adicionar(x.p.id, x.cor, x.tam));
  esconder(vistaEl);
  toast(`<b>${esc(l.nome)}</b>: ${escolhas.length} peças na sacola. <button type="button" class="lnk lnk--sm" data-open-bag>Ver sacola</button>`);
  bump();
});

/* ============ Calculadora ============ */
function irParaCatalogoComTamanho(tam: string) {
  F.tams.clear(); F.tams.add(tam);
  renderCatalogo(true);
  rolagem.ir($('#catalogo'));
  toast(`Mostrando só peças com o tamanho ${tam}.`);
}
montarCalc($('[data-calc="secao"]'), { aoFiltrar: irParaCatalogoComTamanho });
let calcModal: ReturnType<typeof montarCalc> | null = null;
function abrirCalcModal(aoUsar: (tam: string) => void) {
  calcModal = montarCalc($('[data-calc="modal"]'), { compacto: true, aoUsar: (t) => { esconder($('#calc-modal')); aoUsar(t); }, rotuloUsar: 'Usar o tamanho' });
  mostrar($('#calc-modal'));
  calcModal.focar();
}
$('#calc-modal').addEventListener('click', (e) => { if (e.target === e.currentTarget || (e.target as HTMLElement).closest('[data-close]')) esconder($('#calc-modal')); });

/* ============ Sacola ============ */
const sacola = $('#sacola');
const bagBody = $('[data-bag-body]'), bagFoot = $('[data-bag-foot]');
function renderSacola() {
  const n = totalQtd();
  $$('[data-bag-count]').forEach((b) => { b.textContent = String(n); b.hidden = !n; });
  $$('[data-bag-label]').forEach((b) => (b.textContent = n ? 'Sacola' : 'Montar minha sacola'));
  $('[data-fab-label]').textContent = n ? 'Sacola ·' : 'Montar minha sacola';
  $('.fab').classList.toggle('is-empty', !n);
  const sum = $('[data-bag-sum]'); sum.hidden = !n; sum.textContent = brl0(total());
  if (!estado.itens.length) {
    bagBody.innerHTML = `<div class="bag__empty"><p class="bag__t">Sua sacola está vazia.</p><p>Escolha peças no catálogo, com tamanho e cor. O pedido sai pronto para o WhatsApp.</p><button class="btn" type="button" data-ir-catalogo>Ver o catálogo</button></div>`;
    bagFoot.innerHTML = '';
    bagFoot.hidden = true;
    return;
  }
  bagFoot.hidden = false;
  bagBody.innerHTML = `<ul class="bag">${estado.itens.map((i, ix) => {
    const p = peca(i.id);
    return `<li class="bi"><div class="bi__img">${img(p.fotos[0], '80px', { lazy: false, alt: '' })}</div>
      <div class="bi__t"><p class="bi__n">${esc(p.nome)}</p><p class="bi__m">${esc(i.cor)}${i.tam === 'Único' ? '' : ' · ' + i.tam}</p>
        <div class="qty" role="group" aria-label="Quantidade de ${esc(p.nome)}"><button type="button" data-q="-1" data-ix="${ix}" aria-label="Diminuir">−</button><output>${i.qtd}</output><button type="button" data-q="1" data-ix="${ix}" aria-label="Aumentar">+</button></div></div>
      <div class="bi__r"><p>${brl0(p.preco * i.qtd)}</p><button type="button" class="lnk lnk--sm" data-rm="${ix}" aria-label="Remover ${esc(p.nome)}">Remover</button></div></li>`;
  }).join('')}</ul>`;
  bagFoot.innerHTML = `
    <fieldset class="ent"><legend>Como você recebe?</legend>
      <label><input type="radio" name="ent" value="loja"${estado.entrega === 'loja' ? ' checked' : ''}><span>Retirar na loja<small>Prove no balcão antes de levar</small></span></label>
      <label><input type="radio" name="ent" value="entrega"${estado.entrega === 'entrega' ? ' checked' : ''}><span>Entrega<small>Recife e região, frete combinado no WhatsApp</small></span></label>
    </fieldset>
    <p class="tot"><span>Total</span><b>${brl0(total())}</b></p>
    <a class="btn btn--wide btn--wa" data-wa href="${urlWhatsApp()}" target="_blank" rel="noopener noreferrer">Pedir pelo WhatsApp</a>
    <p class="bag__note">Abre o WhatsApp com a lista pronta. Número de demonstração: nenhum pedido chega a uma loja real.</p>`;
}
aoMudar(renderSacola);
renderSacola();
bagBody.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const q = t.closest<HTMLElement>('[data-q]'); if (q) { mudarQtd(Number(q.dataset.ix), Number(q.dataset.q)); return; }
  const r = t.closest<HTMLElement>('[data-rm]'); if (r) { remover(Number(r.dataset.rm)); return; }
  if (t.closest('[data-ir-catalogo]')) { esconder(sacola); setTimeout(() => rolagem.ir($('#catalogo')), 340); }
});
bagFoot.addEventListener('change', (e) => { const i = e.target as HTMLInputElement; if (i.name === 'ent') definirEntrega(i.value as 'loja' | 'entrega'); });
document.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('[data-open-bag]')) {
    toastEl.classList.remove('is-on');
    mostrar(sacola);
  }
});
$$('.drawer [data-close]').forEach((b) => b.addEventListener('click', () => esconder(b.closest('.drawer') as HTMLElement)));
function bump() { const f = $('.fab'); f.classList.remove('is-bump'); void f.offsetWidth; f.classList.add('is-bump'); }

/* ============ Menu do celular e âncoras ============ */
const menu = $('#menu');
$('[data-menu-open]').addEventListener('click', () => { $('[data-menu-open]').setAttribute('aria-expanded', 'true'); mostrar(menu); });
$('[data-menu-close]').addEventListener('click', () => { $('[data-menu-open]').setAttribute('aria-expanded', 'false'); esconder(menu); });
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
  if (!a || a.getAttribute('href') === '#') return;
  const alvo = document.querySelector(a.getAttribute('href')!);
  if (!alvo) return;
  e.preventDefault();
  const emOverlay = abertas.length > 0;
  if (emOverlay) { fecharTodas(); $('[data-menu-open]').setAttribute('aria-expanded', 'false'); }
  setTimeout(() => rolagem.ir(alvo), emOverlay ? 360 : 0);
});

/* ============ Instagram, provar, loja (fotos) ============ */
$('[data-ig]').innerHTML = ['ig1', 'ig2', 'ig3', 'ig4', 'ig5', 'ig6'].map((k, i) => `<a class="ig__i" href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" data-r>${img(k, ['(max-width:700px) 100vw, 40vw', '(max-width:700px) 48vw, 25vw', '(max-width:700px) 48vw, 33vw', '(max-width:700px) 48vw, 33vw', '(max-width:700px) 48vw, 40vw', '(max-width:700px) 100vw, 25vw'][i])}<span class="sr">Abrir o Instagram (perfil de exemplo)</span></a>`).join('');
$('[data-foto-provar]').innerHTML = img('provar', '(max-width:900px) 90vw, 36vw');
$('[data-foto-loja]').innerHTML = img('loja', '(max-width:900px) 90vw, 50vw');

/* ============ Aberto agora (Recife, UTC−3) ============ */
function renderAberto() {
  const { dia, h } = recifeAgora();
  const t = HOURS[dia];
  const aberto = !!t && h >= t[0] && h < t[1];
  const dias = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  let txt = aberto ? `Aberto agora, até ${t![1]}h` : 'Fechado agora';
  if (!aberto) for (let i = 0; i < 8; i++) { const d = (dia + i) % 7, tt = HOURS[d]; if (tt && (i > 0 || h < tt[0])) { txt += `, abre ${i === 0 ? 'hoje' : i === 1 ? 'amanhã' : dias[d]} às ${tt[0]}h`; break; } }
  const el = $('[data-open]'); el.classList.toggle('is-open', aberto);
  $('[data-open-text]').textContent = txt;
  $$('.hrs tr').forEach((r) => r.classList.toggle('today', Number(r.dataset.d) === dia));
}
renderAberto(); setInterval(renderAberto, 60000);

/* ============ Render inicial ============ */
renderCatalogo(false);

/* ============ Movimento (GSAP, Lenis, lookbook) ============
 * Carregado depois do primeiro desenho e da carga da página: o hero já está visível e a entrada dele é só CSS. */
let movimentoIniciado = false;
function movimento() {
  if (movimentoIniciado) return;
  movimentoIniciado = true;
  import('./motion')
    .then((mod) => mod.iniciarMovimento({ abrirLook, abrirVista: (id: string) => abrirVista(id, null) }))
    .catch(() => document.documentElement.classList.add('go'));
}
const quandoOcioso = () => ('requestIdleCallback' in window ? requestIdleCallback(movimento, { timeout: 1500 }) : setTimeout(movimento, 300));
if (document.readyState === 'complete') quandoOcioso(); else window.addEventListener('load', quandoOcioso, { once: true });
