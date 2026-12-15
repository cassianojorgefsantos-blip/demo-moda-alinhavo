// Tabela de referência aproximada (cm). Feminino: Nuvemshop; masculino: tórax Nuvemshop, cintura completada por nós com uma referência consistente.
export type Genero = 'f' | 'm';
type Tabela = { campos: { k: string; nome: string; dica: string }[]; tamanhos: string[]; faixas: Record<string, [number, number][]>; extra: Record<string, string>; extraNome: string };

export const TABELAS: Record<Genero, Tabela> = {
  f: {
    campos: [
      { k: 'busto', nome: 'Busto', dica: 'na parte mais larga, com a fita paralela ao chão' },
      { k: 'cintura', nome: 'Cintura', dica: 'no ponto mais estreito, 2 a 3 cm acima do umbigo' },
      { k: 'quadril', nome: 'Quadril', dica: 'cerca de 20 cm abaixo da cintura, na parte mais larga' },
    ],
    tamanhos: ['PP', 'P', 'M', 'G', 'GG'],
    faixas: {
      busto: [[76, 85], [86, 93], [94, 101], [102, 110], [111, 115]],
      cintura: [[57, 66], [67, 74], [75, 82], [83, 91], [92, 96]],
      quadril: [[85, 94], [95, 102], [103, 110], [111, 119], [120, 124]],
    },
    extra: { PP: '34–36', P: '38–40', M: '42–44', G: '46–48', GG: '50' },
    extraNome: 'Manequim',
  },
  m: {
    campos: [
      { k: 'torax', nome: 'Tórax', dica: 'na parte mais larga do peito, com a fita paralela ao chão' },
      { k: 'cintura', nome: 'Cintura', dica: 'na altura do umbigo' },
    ],
    tamanhos: ['P', 'M', 'G', 'GG'],
    faixas: {
      torax: [[88, 92], [92, 100], [100, 108], [108, 112]],
      cintura: [[74, 80], [81, 88], [89, 96], [97, 104]],
    },
    extra: { P: '38', M: '40–42', G: '44–46', GG: '48' },
    extraNome: 'Numeração',
  },
};

/** Catálogo vai de P a GG: o PP da tabela feminina cai no P. */
export const MENOR_NA_LOJA = 'P';

export type Resultado =
  | { ok: true; tamanho: string; loja: string; linhas: { campo: string; valor: number; tam: string; fora: 'abaixo' | 'acima' | null }[]; decide: string; nota: string }
  | { ok: false; erro: string };

/** Cada medida cai numa faixa (limite superior inclusivo, então 85,5 já é da faixa seguinte); vale a maior, porque a peça aperta onde a medida é maior. */
export function calcular(g: Genero, medidas: Record<string, number>): Resultado {
  const t = TABELAS[g];
  const linhas: { campo: string; valor: number; tam: string; fora: 'abaixo' | 'acima' | null }[] = [];
  let maior = 0, acima = false;
  for (const c of t.campos) {
    const v = medidas[c.k];
    if (!Number.isFinite(v) || v < 40 || v > 200) return { ok: false, erro: `${c.nome}: digite um valor em centímetros, entre 40 e 200.` };
    const fx = t.faixas[c.k];
    let i = fx.findIndex(([, max]) => v <= max);
    let fora: 'abaixo' | 'acima' | null = null;
    if (i === -1) { i = fx.length - 1; fora = 'acima'; acima = true; }
    else if (v < fx[0][0]) fora = 'abaixo';
    linhas.push({ campo: c.nome, valor: v, tam: t.tamanhos[i], fora });
    maior = Math.max(maior, i);
  }
  const tam = t.tamanhos[maior];
  const decide = linhas.filter((l) => l.tam === tam).map((l) => l.campo.toLowerCase()).join(' e ');
  const loja = tam === 'PP' ? MENOR_NA_LOJA : tam;
  let nota = '';
  if (acima) nota = 'Alguma medida passa do nosso GG. Chame a loja no WhatsApp: podemos separar uma peça para você provar.';
  else if (tam === 'PP') nota = 'A tabela indica PP, mas nossas peças começam no P. O P é o mais próximo; veja o caimento na prova.';
  else if (linhas.some((l) => l.tam !== tam)) nota = `As medidas ficaram em tamanhos diferentes. Ficamos com o maior (${tam}), porque ele manda em ${decide}. Se a peça for justa, vale o tamanho abaixo.`;
  else nota = 'Todas as medidas caíram no mesmo tamanho.';
  return { ok: true, tamanho: tam, loja, linhas, decide, nota };
}

const KEY = 'alinhavo:tamanho';
export type Lembrado = { g: Genero; t: string };
export function lembrar(v: Lembrado | null) { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch { /* sem armazenamento */ } }
export function lembrado(): Lembrado | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    return v && (v.g === 'f' || v.g === 'm') && ['P', 'M', 'G', 'GG'].includes(v.t) ? v : null;
  } catch { return null; }
}
