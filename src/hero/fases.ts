export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** Fases da rolagem (0 a 1): a cortina abre, a arara gira, os botões entram no fim. */
export const FASES = { abre: [0.03, 0.52], gira: [0.16, 0.86], fim: 0.84 } as const;
