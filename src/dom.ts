import Lenis from 'lenis';

export const $ = <T extends HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
export const $$ = <T extends HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const reduzido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Rolagem: Lenis quando há movimento, rolagem nativa quando o usuário pede menos movimento. */
export const rolagem = {
  lenis: null as Lenis | null,
  parar() { this.lenis?.stop(); },
  voltar() { this.lenis?.start(); },
  /** Destino calculado pela janela (lição das âncoras com Lenis): topo do alvo + rolagem atual − altura do cabeçalho − folga. */
  ir(el: Element) {
    const hh = $('.top').offsetHeight;
    const y = Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY - hh - 16));
    if (this.lenis) {
      this.lenis.scrollTo(window.scrollY, { immediate: true, force: true });
      this.lenis.scrollTo(y, { duration: 1.1, easing: (t: number) => 1 - Math.pow(1 - t, 4) });
    } else window.scrollTo({ top: y, behavior: 'auto' });
  },
};
