// Movimento carregado depois do primeiro desenho: rolagem suave (Lenis), revelações por rolagem e lookbook.
// A entrada do hero é só CSS (styles.css), então nada aqui decide se o hero aparece.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { $$, reduzido, rolagem } from './dom';
import { iniciarLookbook } from './lookbook';

export function iniciarMovimento(p: { abrirLook: (id: string) => void; abrirVista: (id: string) => void }) {
  gsap.registerPlugin(ScrollTrigger);
  const html = document.documentElement;
  iniciarLookbook(p.abrirLook, p.abrirVista);
  if (reduzido()) { html.classList.add('go'); return; }

  const lenis = new Lenis({ lerp: 0.1 });
  rolagem.lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  // Revelações abaixo da dobra: o estado inicial (invisível) é fixado antes de liberar o CSS.
  const itens = $$('[data-r]');
  gsap.set(itens, { opacity: 0, y: 18 });
  html.classList.add('go');
  ScrollTrigger.batch(itens, { start: 'top 92%', once: true, onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.09, overwrite: true, clearProps: 'transform' }) });
  gsap.from('[data-novidades] .card', { scrollTrigger: { trigger: '[data-novidades]', start: 'top 88%', once: true }, opacity: 0, y: 36, duration: 0.9, ease: 'power3.out', stagger: 0.1, clearProps: 'opacity,transform' });
  requestAnimationFrame(() => ScrollTrigger.refresh());
}
