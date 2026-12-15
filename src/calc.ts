import { $, $$, esc } from './dom';
import { TABELAS, calcular, lembrar, lembrado, type Genero } from './sizing';

type Opt = { compacto?: boolean; aoUsar?: (tam: string) => void; aoFiltrar?: (tam: string) => void; rotuloUsar?: string };

const tabelaHtml = (g: Genero) => {
  const t = TABELAS[g];
  return `<table class="tbl" data-tbl="${g}"${g === 'f' ? '' : ' hidden'}>
    <caption class="sr">Tabela de referência aproximada, ${g === 'f' ? 'feminino' : 'masculino'}, em centímetros</caption>
    <thead><tr><th scope="col">Tam.</th><th scope="col">${t.extraNome}</th>${t.campos.map((c) => `<th scope="col">${c.nome}</th>`).join('')}</tr></thead>
    <tbody>${t.tamanhos.map((tam, i) => `<tr data-t="${tam}"><th scope="row">${tam}</th><td>${t.extra[tam]}</td>${t.campos.map((c) => `<td>${t.faixas[c.k][i][0]}–${t.faixas[c.k][i][1]}</td>`).join('')}</tr>`).join('')}</tbody>
  </table>`;
};

/** Monta a calculadora de tamanho dentro de `raiz`. Devolve funções para quem a abriu. */
export function montarCalc(raiz: HTMLElement, o: Opt = {}) {
  let g: Genero = lembrado()?.g ?? 'f';
  const camposHtml = (gen: Genero) =>
    TABELAS[gen].campos
      .map((c) => `<label class="fld"><span>${c.nome} <i>em cm</i></span><input name="${c.k}" type="number" inputmode="decimal" min="40" max="200" step="0.5" autocomplete="off" aria-describedby="d-${c.k}-${o.compacto ? 'm' : 's'}"><small id="d-${c.k}-${o.compacto ? 'm' : 's'}">Medir ${c.dica}.</small></label>`)
      .join('');
  raiz.innerHTML = `<div class="calc${o.compacto ? ' calc--c' : ''}">
    <div class="calc__l">
      <div class="seg" role="radiogroup" aria-label="Tabela de medidas para">
        <button type="button" role="radio" data-g="f" aria-checked="${g === 'f'}">Feminino</button>
        <button type="button" role="radio" data-g="m" aria-checked="${g === 'm'}">Masculino</button>
      </div>
      <form class="calc__form" novalidate>
        <div class="calc__flds" data-flds>${camposHtml(g)}</div>
        <p class="calc__err" role="alert" data-err></p>
        <button class="btn" type="submit">Ver meu tamanho</button>
      </form>
      <div class="calc__res" aria-live="polite" data-res></div>
    </div>
    <div class="calc__r">${o.compacto ? '<details><summary>Ver a tabela de referência</summary>' : ''}
      <h3>Tabela de referência <em>aproximada</em></h3>
      <p class="calc__note">Medidas em centímetros. Marcas diferentes variam: use a tabela como ponto de partida e confirme na prova.</p>
      ${tabelaHtml('f')}${tabelaHtml('m')}
      ${o.compacto ? '</details>' : ''}
    </div>
  </div>`;
  const form = $<HTMLFormElement>('form', raiz), flds = $('[data-flds]', raiz), res = $('[data-res]', raiz), err = $('[data-err]', raiz);

  const marcar = (tam: string | null) => $$('.tbl:not([hidden]) tbody tr', raiz).forEach((tr) => tr.classList.toggle('is-hit', tr.dataset.t === tam));
  const trocar = (n: Genero) => {
    g = n;
    $$('[data-g]', raiz).forEach((b) => b.setAttribute('aria-checked', String(b.dataset.g === g)));
    flds.innerHTML = camposHtml(g); res.innerHTML = ''; err.textContent = '';
    $$('.tbl', raiz).forEach((t) => (t.hidden = t.dataset.tbl !== g));
    marcar(null); lembrarVista();
  };
  const lembrarVista = () => {
    const l = lembrado();
    if (l && l.g === g && !res.innerHTML) res.innerHTML = `<p class="res__mem">Seu último resultado neste aparelho: <b>${l.t}</b>.</p>`;
  };
  const valores = () => Object.fromEntries($$<HTMLInputElement>('input', flds).map((i) => [i.name, i.value === '' ? NaN : Number(i.value.replace(',', '.'))]));
  function mostrar(silencioso: boolean) {
    const r = calcular(g, valores());
    if (!r.ok) { if (!silencioso) { err.textContent = r.erro; const bad = $$<HTMLInputElement>('input', flds).find((i) => !(Number(i.value) >= 40 && Number(i.value) <= 200)); bad?.focus(); } return; }
    err.textContent = '';
    lembrar({ g, t: r.loja });
    marcar(r.tamanho);
    const gl = g === 'f' ? 'feminino' : 'masculino';
    res.innerHTML = `<div class="res">
      <p class="res__big" aria-hidden="true">${r.tamanho}</p>
      <div class="res__t">
        <p class="res__h">Tamanho sugerido: <b>${r.tamanho}</b> <span>(${gl})</span></p>
        <ul>${r.linhas.map((l) => `<li>${esc(l.campo)} ${String(l.valor).replace('.', ',')} cm <span aria-hidden="true">&rarr;</span> <b>${l.tam}</b>${l.fora === 'abaixo' ? ' <small>(abaixo da tabela)</small>' : l.fora === 'acima' ? ' <small>(acima da tabela)</small>' : ''}</li>`).join('')}</ul>
        <p class="res__n">${esc(r.nota)}</p>
        <div class="res__a">
          ${o.aoUsar ? `<button class="btn" type="button" data-usar="${r.loja}">${o.rotuloUsar ?? 'Usar o tamanho'} ${r.loja}</button>` : `<button class="btn" type="button" data-filtrar="${r.loja}">Ver peças no tamanho ${r.loja}</button>`}
        </div>
      </div></div>`;
  }
  const ac = new AbortController();
  (raiz as any)._ac?.abort(); (raiz as any)._ac = ac;
  raiz.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const b = t.closest<HTMLElement>('[data-g]');
    if (b && b.dataset.g !== g) trocar(b.dataset.g as Genero);
    const u = t.closest<HTMLElement>('[data-usar]'); if (u) o.aoUsar?.(u.dataset.usar!);
    const f = t.closest<HTMLElement>('[data-filtrar]'); if (f) o.aoFiltrar?.(f.dataset.filtrar!);
  }, { signal: ac.signal });
  form.addEventListener('submit', (e) => { e.preventDefault(); mostrar(false); });
  flds.addEventListener('input', () => mostrar(true));
  trocar(g);
  return {
    focar: () => $<HTMLElement>('input', flds)?.focus(),
    /** Preenche e calcula (usado nos testes e para repetir o último resultado). */
    definir(gen: Genero, med: Record<string, number>) {
      if (gen !== g) trocar(gen);
      $$<HTMLInputElement>('input', flds).forEach((i) => (i.value = String(med[i.name] ?? '')));
      mostrar(false);
    },
  };
}
