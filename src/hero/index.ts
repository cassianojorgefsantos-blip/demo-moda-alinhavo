// Hero "Provador": cortina de veludo -> arara 3D que gira na rolagem.
// Este módulo é pequeno e entra no pacote inicial. O three (scene.ts) só é importado depois do primeiro desenho.
// Modos: "gl" (three, só com GPU de verdade), "seq" (sem GPU: sequência de quadros WebP presos à rolagem, no mesmo modo "css" de layout),
// "css" (economia de dados: só o poster) e "static" (movimento reduzido).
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
  const mobile = matchMedia('(max-width: 899px), (pointer: coarse)').matches;
  const forcado = new URLSearchParams(location.search).get('mode'); // só para teste: ?mode=gl|seq|css

  /** Quem desenha o WebGL: "nenhum", "software" (SwiftShader, llvmpipe...) ou "gpu". Contexto de teste solto logo em seguida. */
  const renderizador = (): 'nenhum' | 'software' | 'gpu' => {
    try {
      const c = document.createElement('canvas');
      const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
      if (!gl) return 'nenhum';
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const nome = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /swiftshader|llvmpipe|software|microsoft basic render/i.test(nome) ? 'software' : 'gpu';
    } catch { return 'nenhum'; }
  };
  const decidir = (): 'gl' | 'seq' | 'css' => {
    if (forcado === 'gl' || forcado === 'seq' || forcado === 'css') return forcado;
    if (nav.connection?.saveData) return 'css';
    if (renderizador() !== 'gpu') return 'seq';
    if (mobile && (nav.deviceMemory || 4) <= 2) return 'seq';
    return 'gl';
  };

  // Etiquetas: o toque vai para a âncora (mesmo cálculo das demais âncoras, com Lenis)
  tags.forEach((a) => a.addEventListener('click', (e) => {
    const alvo = document.querySelector(a.getAttribute('href')!);
    if (alvo) { e.preventDefault(); e.stopPropagation(); rolagem.ir(alvo); }
  }));

  if (rm) { root.dataset.mode = 'static'; return; }

  root.dataset.mode = 'css'; // provisório (cortina em transform) até a decisão, depois do primeiro desenho
  let modo: 'gl' | 'seq' | 'css' | null = null;

  /* ---------- progresso da rolagem (retângulos lidos só no resize) ---------- */
  let endY = 1, p = 0, pend = false, posterOn = false;
  let cena: import('./scene').HeroScene | null = null;
  let seq: import('./seq').HeroSeq | null = null;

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
      const k = 1 - a * (seq ? 0.93 : 0.88);
      halves[0].style.transform = halves[1].style.transform = `scaleX(${k.toFixed(4)})`;
    }
    const saiu = smooth(0, 0.2, p);
    intro.style.opacity = String(1 - saiu);
    intro.style.transform = `translate3d(0,${(-saiu * 56).toFixed(1)}px,0)`;
    hint.style.opacity = String(1 - smooth(0, 0.05, p));
    root.classList.toggle('is-end', p >= FASES.fim);
    cena?.setProgress(p); seq?.setProgress(p);
  };
  const agendar = () => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; ler(); }); };

  addEventListener('scroll', () => { if (!posterOn && modo === 'css') poster(); agendar(); }, { passive: true });
  addEventListener('resize', () => { medir(); cena?.resize(); seq?.resize(); }, { passive: true });
  addEventListener('load', medir, { once: true });
  medir();

  // Poster do modo leve: só entra no primeiro movimento do usuário (o LCP já foi decidido) e é aquecido no cache antes.
  const poster = () => { posterOn = true; root.classList.add('has-poster'); };
  const aquecer = () => { const i = new Image(); i.src = matchMedia('(min-width: 761px)').matches ? '/hero/arara-1280.webp' : '/hero/arara-m-720.webp'; };
  const entrada = () => { if (modo === 'css') poster(); };
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((ev) => addEventListener(ev, entrada, { once: true, passive: true }));

  /* ---------- cena 3D ou sequência de quadros, só depois do primeiro desenho ---------- */
  const iniciarSeq = () => {
    modo = 'seq'; root.dataset.mode = 'css'; root.dataset.seq = 'on';
    import('./seq').then((m) => { seq = m.criarSeq({ stage }); seq.setProgress(p); }).catch(() => { root.dataset.seq = 'off'; modo = 'css'; aquecer(); });
  };
  const falhou = () => { cena?.dispose(); cena = null; root.dataset.gl = 'off'; iniciarSeq(); aplicar(); };
  const subir = () => {
    modo = decidir();
    if (modo === 'css') { aquecer(); return; }
    if (modo === 'seq') { iniciarSeq(); return; }
    root.dataset.mode = 'gl';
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
