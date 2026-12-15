import catalogo from './catalogo.json';
import looksJson from './looks.json';
import fotosJson from './fotos.json';

export const WA_NUMBER = '5581900000000'; // número fictício de demonstração
// Horário de Recife (UTC−3, sem horário de verão): abre e fecha em horas decimais, por dia da semana (0 = domingo)
export const HOURS: Record<number, [number, number] | null> = { 0: null, 1: [9, 19], 2: [9, 19], 3: [9, 19], 4: [9, 19], 5: [9, 19], 6: [9, 17] };

export type Cor = { nome: string; hex: string };
export type Peca = {
  id: string; nome: string; categoria: string; preco: number; cores: Cor[]; tamanhos: string[]; esgotados: string[];
  fotos: string[]; novo: boolean; look: string | null; descricao: string;
};
export type Look = { id: string; nome: string; foto: string; pecas: string[] };
export type Foto = { w: number; h: number; widths: number[]; alt: string; by: string; id: string; url: string; credit: boolean };

export const PECAS = catalogo as Peca[];
export const LOOKS = looksJson as Look[];
export const FOTOS = fotosJson as Record<string, Foto>;
export const peca = (id: string) => PECAS.find((p) => p.id === id)!;
export const CATEGORIAS = ['camisetas', 'camisas', 'vestidos', 'saias', 'bermudas', 'calças', 'calçados', 'bolsas'];
export const TAMANHOS_FILTRO = ['P', 'M', 'G', 'GG', '34', '35', '36', '37', '38', '39', '40', '41', '42', '43', '44'];
export const FAIXAS = [
  { k: 'todas', label: 'Todos os preços', ok: (_: number) => true },
  { k: 'ate100', label: 'Até R$ 100', ok: (p: number) => p <= 100 },
  { k: '100a200', label: 'R$ 100 a 200', ok: (p: number) => p > 100 && p <= 200 },
  { k: 'mais200', label: 'Acima de R$ 200', ok: (p: number) => p > 200 },
];
const FAMILIAS: [string, RegExp][] = [
  ['Branco', /branco|marfim/i], ['Preto', /preto/i], ['Bege', /areia|bege|cru|caqui/i], ['Azul', /azul|marinho/i],
  ['Verde', /verde|oliva/i], ['Vermelho', /vermelho|tijolo/i], ['Amarelo', /amarelo|mostarda/i], ['Caramelo', /caramelo|café/i],
];
export const familia = (nome: string) => (FAMILIAS.find(([, r]) => r.test(nome)) || ['Outras'])[0];
export const FAMILIA_HEX: Record<string, string> = { Branco: '#F4F1EA', Preto: '#1B1B1B', Bege: '#D6C6A8', Azul: '#6F93BD', Verde: '#8E9A78', Vermelho: '#A83A32', Amarelo: '#D9A93A', Caramelo: '#B8742E' };
export const FAMILIAS_LISTA = Object.keys(FAMILIA_HEX);

export function brl(n: number) {
  const [i, d] = n.toFixed(2).split('.');
  return 'R$ ' + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + d;
}
export const brl0 = (n: number) => (Number.isInteger(n) ? 'R$ ' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : brl(n));
export const disponivel = (p: Peca, t: string) => p.tamanhos.includes(t) && !p.esgotados.includes(t);

/** Imagem responsiva a partir do manifesto (largura e altura vêm do arquivo gerado, sem salto de layout). */
export function img(key: string, sizes: string, opt: { lazy?: boolean; cls?: string; alt?: string; prio?: boolean } = {}) {
  const f = FOTOS[key];
  const set = f.widths.map((w) => `/img/${key}-${w}.webp ${w}w`).join(', ');
  const mid = f.widths[Math.min(1, f.widths.length - 1)];
  return `<img${opt.cls ? ` class="${opt.cls}"` : ''} src="/img/${key}-${mid}.webp" srcset="${set}" sizes="${sizes}" width="${f.w}" height="${f.h}" alt="${(opt.alt ?? f.alt).replace(/"/g, '&quot;')}"${opt.prio ? ' fetchpriority="high"' : opt.lazy === false ? '' : ' loading="lazy"'} decoding="async">`;
}

/** Hora em Recife sem Intl: UTC−3 fixo. */
export function recifeAgora() {
  const d = new Date(Date.now() - 3 * 3600 * 1000);
  return { dia: d.getUTCDay(), h: d.getUTCHours() + d.getUTCMinutes() / 60 };
}
