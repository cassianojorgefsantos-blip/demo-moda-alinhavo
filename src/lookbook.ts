import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { LOOKS, brl0, img, peca } from './data';
import { $, $$ } from './dom';

/**
 * Lookbook: rolagem horizontal conduzida pela vertical (sticky + progresso do ScrollTrigger, sem pin),
 * com três planos de profundidade:
 *  - fundo (numeral grande): anda devagar (velocidade líquida 0,65);
 *  - meio (a foto e o texto): anda com a trilha (1,0);
 *  - frente (a linha de alinhavo, um pouco desfocada): anda mais rápido (1,3);
 *  - sombra da linha: anda cerca de 1/4 do deslocamento extra da frente.
 * No celular e com movimento reduzido vira um carrossel simples com scroll-snap.
 */
export function iniciarLookbook(aoComprar: (id: string) => void, aoVerPeca: (id: string) => void) {
  const sec = $('[data-lookbook]'), track = $('[data-look-track]'), bar = $('[data-look-bar]');
  const hint = $('[data-look-hint]'), nav = $('[data-look-nav]');
  track.innerHTML = LOOKS.map((l, i) => {
    const pecas = l.pecas.map(peca);
    const total = pecas.reduce((s, p) => s + p.preco, 0);
    return `<article class="lk" data-look="${l.id}" aria-label="Look ${i + 1}: ${l.nome}">
      <span class="lk__far" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
      <div class="lk__photo">${img(l.foto, '(max-width:1023px) 80vw, 40vh', { lazy: true })}</div>
      <span class="lk__shadow" aria-hidden="true"></span>
      <span class="lk__near" aria-hidden="true"></span>
      <div class="lk__info">
        <p class="lk__label">Look ${String(i + 1).padStart(2, '0')}</p>
        <h3>${l.nome}</h3>
        <ul>${pecas.map((p) => `<li><button type="button" class="lnk lnk--sm" data-peca="${p.id}">${p.nome}</button><span>${brl0(p.preco)}</span></li>`).join('')}</ul>
        <button class="btn btn--wide" type="button" data-comprar="${l.id}">Comprar o look <span>${brl0(total)}</span></button>
      </div>
    </article>`;
  }).join('');
  const paineis = $$('.lk', track);
  track.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const c = t.closest<HTMLElement>('[data-comprar]'); if (c) aoComprar(c.dataset.comprar!);
    const p = t.closest<HTMLElement>('[data-peca]'); if (p) aoVerPeca(p.dataset.peca!);
  });

  const mq = matchMedia('(min-width: 1024px) and (prefers-reduced-motion: no-preference)');
  let st: ScrollTrigger | null = null;
  let modo: 'fixo' | 'carrossel' | '' = '';
  let dist = 0;

  const camadas = paineis.map((p) => ({ p, far: $('.lk__far', p), near: $('.lk__near', p), sh: $('.lk__shadow', p) }));
  const setX = camadas.map((c) => ({ track: gsap.quickSetter(track, 'x', 'px'), far: gsap.quickSetter(c.far, 'x', 'px'), near: gsap.quickSetter(c.near, 'x', 'px'), sh: gsap.quickSetter(c.sh, 'x', 'px') }));
  const setTrack = gsap.quickSetter(track, 'x', 'px');

  // Medidas lidas uma vez por medição (não a cada quadro): centro de cada painel na trilha e largura da janela.
  let centros: number[] = [];
  let vw = window.innerWidth;
  function aplicar(p: number) {
    const T = -p * dist;
    setTrack(T);
    camadas.forEach((c, i) => {
      const d = (centros[i] ?? 0) + T - vw / 2; // distância do painel ao centro da tela
      setX[i].far(-0.35 * d);
      setX[i].near(0.3 * d);
      setX[i].sh(0.3 * d * 0.25);
    });
    (bar as HTMLElement).style.transform = `scaleX(${p})`;
  }

  function ligarFixo() {
    modo = 'fixo';
    sec.dataset.mode = 'fixo';
    hint.hidden = false; nav.hidden = true;
    const medir = () => {
      const pad = parseFloat(getComputedStyle(track).paddingRight) || 0;
      vw = window.innerWidth;
      dist = Math.max(0, track.scrollWidth - vw);
      void pad;
      centros = paineis.map((el) => el.offsetLeft + el.offsetWidth / 2);
      const stage = $('.look__stage', sec);
      sec.style.height = `${stage.offsetHeight + dist}px`;
    };
    medir();
    st = ScrollTrigger.create({
      trigger: sec,
      start: () => `top top+=${$('.top').offsetHeight}`,
      end: () => `+=${dist}`,
      invalidateOnRefresh: true,
      onRefreshInit: medir,
      onUpdate: (s) => aplicar(s.progress),
    });
    aplicar(st.progress);
  }
  function ligarCarrossel() {
    modo = 'carrossel';
    sec.dataset.mode = 'carrossel';
    hint.hidden = true; nav.hidden = false;
    sec.style.height = '';
    gsap.set([track, ...camadas.flatMap((c) => [c.far, c.near, c.sh])], { clearProps: 'transform' });
    atualizarBarra();
  }
  const atualizarBarra = () => {
    const max = track.scrollWidth - track.clientWidth;
    (bar as HTMLElement).style.transform = `scaleX(${max > 0 ? track.scrollLeft / max : 0})`;
  };
  track.addEventListener('scroll', () => { if (modo === 'carrossel') atualizarBarra(); }, { passive: true });
  const passo = (dir: number) => {
    const w = paineis[0].offsetWidth + parseFloat(getComputedStyle(track).columnGap || '0');
    track.scrollBy({ left: dir * w, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  $('[data-look-prev]').addEventListener('click', () => passo(-1));
  $('[data-look-next]').addEventListener('click', () => passo(1));
  track.addEventListener('keydown', (e) => {
    if (modo !== 'carrossel') return;
    if (e.key === 'ArrowRight') { e.preventDefault(); passo(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); passo(-1); }
  });

  function ajustar() {
    st?.kill(); st = null;
    if (mq.matches) ligarFixo(); else ligarCarrossel();
  }
  mq.addEventListener('change', ajustar);
  ajustar();
  return { get modo() { return modo; } };
}
