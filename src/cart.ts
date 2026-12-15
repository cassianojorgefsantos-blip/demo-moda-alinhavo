import { PECAS, WA_NUMBER, brl, peca } from './data';

export type Item = { id: string; cor: string; tam: string; qtd: number };
export type Entrega = 'loja' | 'entrega';
const KEY = 'alinhavo:sacola';
type Estado = { itens: Item[]; entrega: Entrega };

function carregar(): Estado {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!raw || !Array.isArray(raw.itens)) return { itens: [], entrega: 'loja' };
    const itens = (raw.itens as Item[]).filter((i) => {
      const p = PECAS.find((x) => x.id === i.id);
      return p && p.cores.some((c) => c.nome === i.cor) && p.tamanhos.includes(i.tam) && !p.esgotados.includes(i.tam) && Number.isInteger(i.qtd) && i.qtd > 0 && i.qtd <= 20;
    });
    return { itens, entrega: raw.entrega === 'entrega' ? 'entrega' : 'loja' };
  } catch { return { itens: [], entrega: 'loja' }; }
}
export const estado: Estado = carregar();
const ouvintes = new Set<() => void>();
export const aoMudar = (f: () => void) => { ouvintes.add(f); };
function salvar() {
  try { localStorage.setItem(KEY, JSON.stringify(estado)); } catch { /* sem armazenamento */ }
  ouvintes.forEach((f) => f());
}
export function adicionar(id: string, cor: string, tam: string, qtd = 1) {
  const i = estado.itens.find((x) => x.id === id && x.cor === cor && x.tam === tam);
  if (i) i.qtd = Math.min(20, i.qtd + qtd); else estado.itens.push({ id, cor, tam, qtd });
  salvar();
}
export function mudarQtd(idx: number, delta: number) {
  const i = estado.itens[idx]; if (!i) return;
  i.qtd += delta;
  if (i.qtd <= 0) estado.itens.splice(idx, 1); else i.qtd = Math.min(20, i.qtd);
  salvar();
}
export function remover(idx: number) { estado.itens.splice(idx, 1); salvar(); }
export function definirEntrega(e: Entrega) { estado.entrega = e; salvar(); }
export const totalQtd = () => estado.itens.reduce((s, i) => s + i.qtd, 0);
export const total = () => estado.itens.reduce((s, i) => s + peca(i.id).preco * i.qtd, 0);

export function mensagem() {
  const linhas = estado.itens.map((i) => {
    const p = peca(i.id);
    return `${i.qtd}x ${p.nome} · ${i.cor}${i.tam === 'Único' ? '' : ' · ' + i.tam} · ${brl(p.preco * i.qtd)}`;
  });
  const rec = estado.entrega === 'loja' ? 'Retirar na loja' : 'Entrega (Recife e região), combino o frete por aqui';
  return `Olá, Alinhavo! Quero pedir estas peças:\n\n${linhas.join('\n')}\n\nTotal: ${brl(total())}\nRecebimento: ${rec}`;
}
export const urlWhatsApp = () => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(mensagem())}`;
