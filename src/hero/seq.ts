// Modo sem GPU: 24 quadros da própria cena 3D (arara girando meia volta, cortina aberta) presos à rolagem num canvas 2D.
// Os quadros chegam em segundo plano, em ordem de bisseção (0, 23, 12, 6, 18...), então a rolagem já tem algo cedo.
import { FASES, inOut, smooth } from './fases';

export const QUADROS = 24;
export type HeroSeq = { setProgress(p: number): void; resize(): void; info(): { carregados: number } };

const ordem = (n: number) => {
  const o = [0, n - 1], vis = new Set(o);
  for (let passo = n >> 1; passo >= 1; passo = passo >> 1) for (let i = passo; i < n; i += passo) if (!vis.has(i)) { vis.add(i); o.push(i); }
  for (let i = 0; i < n; i++) if (!vis.has(i)) o.push(i);
  return o;
};

export function criarSeq(o: { stage: HTMLElement }): HeroSeq {
  const mob = matchMedia('(max-width: 760px)').matches;
  const src = (i: number) => `/hero/seq/${mob ? 'm' : 'd'}-${String(i).padStart(2, '0')}.webp`;
  const canvas = document.createElement('canvas');
  canvas.className = 'pvd__seq'; canvas.setAttribute('aria-hidden', 'true');
  o.stage.insertBefore(canvas, o.stage.querySelector('.pvd__curtain'));
  const ctx = canvas.getContext('2d', { alpha: false })!;
  const quadros: (HTMLImageElement | null)[] = new Array(QUADROS).fill(null);
  let w = 1, h = 1, alvo = 0, desenhado = -1, carregados = 0, pend = false;

  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, mob ? 1.5 : 1.25);
    w = Math.round((o.stage.clientWidth || 1) * dpr); h = Math.round((o.stage.clientHeight || 1) * dpr);
    canvas.width = w; canvas.height = h; desenhado = -1; pintar();
  };
  const pintar = () => {
    pend = false;
    // quadro carregado mais próximo do desejado
    let k = -1;
    for (let d = 0; d < QUADROS && k < 0; d++) { if (quadros[alvo - d]) k = alvo - d; else if (quadros[alvo + d]) k = alvo + d; }
    if (k < 0 || k === desenhado) return;
    const im = quadros[k]!;
    const s = Math.max(w / im.naturalWidth, h / im.naturalHeight), sw = w / s, sh = h / s;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, 0, 0, w, h);
    desenhado = k; canvas.classList.add('on');
  };
  const agendar = () => { if (!pend) { pend = true; requestAnimationFrame(pintar); } };

  // carga em segundo plano, 3 por vez
  const fila = ordem(QUADROS);
  const puxar = () => {
    const i = fila.shift();
    if (i === undefined) return;
    const im = new Image(); im.decoding = 'async';
    im.onload = () => { im.decode().catch(() => {}).then(() => { quadros[i] = im; carregados++; agendar(); puxar(); }); };
    im.onerror = () => puxar();
    im.src = src(i);
  };
  for (let n = 0; n < 3; n++) puxar();
  resize();

  return {
    setProgress(p) { alvo = Math.round(inOut(smooth(FASES.gira[0], FASES.gira[1], p)) * (QUADROS - 1)); agendar(); },
    resize,
    info: () => ({ carregados }),
  };
}
