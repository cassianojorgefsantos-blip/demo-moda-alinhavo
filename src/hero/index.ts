// Hero "Provador": cortina de veludo -> arara 3D que gira na rolagem.
// Este módulo é pequeno e entra no pacote inicial. O three (scene.ts) só é importado depois do primeiro desenho.
// Modos: "gl" (three), "css" (aparelho fraco ou sem WebGL: poster + cortina em transform) e "static" (movimento reduzido).
import './hero.css';
import { rolagem } from '../dom';
import { FASES, clamp, inOut, smooth } from './fases';

export function bootHero() {
  const root = document.querySelector<HTMLElement>('[data-prov]');
  if (!root) return;
  const stage = root.querySelector<HTMLElement>('[data-prov-stage]')!;
  const track = root.querySelector<HTMLElement>('.pvd__track')!;
  const intro = root.querySelector<HTMLElement>('[data-prov-intro]')!;
  const hint = root.querySelector<HTMLElement>('[data-prov-hint]')!;
  const halves = [...root.querySelectorAll<HTMLElement>('.pvd__half')];
  const tags = [...root.querySelectorAll<HTMLAnchorElement>('.pvd__tag')];
  const test = location.search.includes('provtest');

  const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const fraco = (nav.hardwareConcurrency || 4) <= 2 || (nav.deviceMemory || 4) <= 2 || !!nav.connection?.saveData;
  const comWebGL = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();
  const mobile = matchMedia('(max-width: 899px), (pointer: coarse)').matches;

  // Etiquetas: o toque vai para a âncora (mesmo cálculo das demais âncoras, com Lenis)
  tags.forEach((a) => a.addEventListener('click', (e) => {
    const alvo = document.querySelector(a.getAttribute('href')!);
    if (alvo) { e.preventDefault(); e.stopPropagation(); rolagem.ir(alvo); }
  }));

  if (rm) { root.dataset.mode = 'static'; return; }

  root.dataset.mode = !fraco && comWebGL ? 'gl' : 'css';

  /* ---------- progresso da rolagem (retângulos lidos só no resize) ---------- */
  let endY = 1, p = 0, pend = false, posterOn = false;
  let cena: import('./scene').HeroScene | null = null;

  const medir = () => {
    const hh = parseFloat(getComputedStyle(root).getPropertyValue('--p-hh')) || 64;
    const r = track.getBoundingClientRect();
    endY = Math.max(1, r.top + scrollY - hh + (r.height - stage.offsetHeight));
    ler();
  };
  const ler = () => { p = clamp(scrollY / endY); aplicar(); };
  const aplicar = () => {
    const a = inOut(smooth(FASES.abre[0], FASES.abre[1], p));
    if (!cena) {
      const k = 1 - a * 0.88;
      halves[0].style.transform = halves[1].style.transform = `scaleX(${k.toFixed(4)})`;
    }
    const saiu = smooth(0, 0.2, p);
    intro.style.opacity = String(1 - saiu);
    intro.style.transform = `translate3d(0,${(-saiu * 56).toFixed(1)}px,0)`;
    hint.style.opacity = String(1 - smooth(0, 0.05, p));
    root.classList.toggle('is-end', p >= FASES.fim);
    cena?.setProgress(p);
  };
  const agendar = () => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; ler(); }); };

  addEventListener('scroll', () => { if (!posterOn && root.dataset.mode === 'css') poster(); agendar(); }, { passive: true });
  addEventListener('resize', () => { medir(); cena?.resize(); }, { passive: true });
  addEventListener('load', medir, { once: true });
  medir();

  // Poster do modo leve: só entra no primeiro movimento do usuário (o LCP já foi decidido) e é aquecido no cache antes.
  const poster = () => { posterOn = true; root.classList.add('has-poster'); };
  const aquecer = () => { const i = new Image(); i.src = matchMedia('(min-width: 761px)').matches ? '/hero/arara-1280.webp' : '/hero/arara-m-720.webp'; };
  const entrada = () => { if (root.dataset.mode === 'css') poster(); };
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((ev) => addEventListener(ev, entrada, { once: true, passive: true }));

  /* ---------- cena 3D, só depois do primeiro desenho ---------- */
  const falhou = () => { cena?.dispose(); cena = null; root.dataset.gl = 'off'; root.dataset.mode = 'css'; aquecer(); aplicar(); };
  const subir = () => {
    if (root.dataset.mode !== 'gl') { aquecer(); return; }
    import('./scene')
      .then((m) => m.criarCena({ stage, tags, mobile, onLost: falhou }))
      .then((c) => {
        cena = c; c.resize(); c.setProgress(p);
        root.dataset.gl = 'on';
        const io = new IntersectionObserver((es) => c.setVisible(es[0].isIntersecting), { rootMargin: '80px' });
        io.observe(track);
        if (test) (window as unknown as { __prov: unknown }).__prov = { set: (v: number) => { p = v; aplicar(); }, cena: c };
      })
      .catch(falhou);
  };
  const quando = () => ('requestIdleCallback' in window ? requestIdleCallback(subir, { timeout: 2000 }) : setTimeout(subir, 600));
  if (document.readyState === 'complete') quando(); else addEventListener('load', quando, { once: true });
}

bootHero();
