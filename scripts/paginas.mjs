// Gera creditos/index.html a partir de src/fotos.json (autor, link e licença de cada foto original).
import fs from 'node:fs';
const meta = JSON.parse(fs.readFileSync('src/fotos.json', 'utf8'));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const vistos = new Map();
for (const [k, v] of Object.entries(meta)) if (v.credit && !vistos.has(v.id)) vistos.set(v.id, [k, v]);
const lista = [...vistos.values()].sort((a, b) => a[1].by.localeCompare(b[1].by, 'pt')).map(([k, v]) =>
  `<li><a class="cr__thumb" href="${v.url}" target="_blank" rel="noopener noreferrer"><img src="/img/${k}-${v.widths[0]}.webp" alt="${esc(v.alt)}" width="${v.widths[0]}" height="${Math.round(v.widths[0] * v.h / v.w)}" loading="lazy" decoding="async"></a><p><b>${esc(v.by)}</b><br>${esc(v.alt)}<br><a href="${v.url}" target="_blank" rel="noopener noreferrer">Foto no Unsplash</a> · <a href="https://unsplash.com/license" target="_blank" rel="noopener noreferrer">Licença Unsplash</a></p></li>`).join('\n');
const head = (t, d) => `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${t} | Alinhavo (marca fictícia)</title>
<meta name="description" content="${d}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<script src="/boot.js"></script>
<script type="module" src="/src/page.ts"></script>
</head>
<body>
<header class="top"><a class="brand" href="/" aria-label="Alinhavo, voltar à loja"><svg viewBox="0 0 28 28" width="26" height="26" aria-hidden="true"><path d="M3 24 14 4l11 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M7.5 17h13" fill="none" stroke="#1a4be0" stroke-width="2.2" stroke-dasharray="3 3"/></svg><span>Alinhavo</span></a><a class="lnk" href="/"><span aria-hidden="true">&larr;</span> Voltar à loja</a></header>
<main class="page">`;
const foot = `</main>
<footer class="foot"><p class="foot__warn" style="padding-bottom:32px">Marca fictícia de portfólio, desenvolvida por Cassiano Jorge.</p></footer>
</body>
</html>
`;
fs.mkdirSync('creditos', { recursive: true });
fs.writeFileSync('creditos/index.html', head('Créditos das fotos', 'Autor, link e licença de cada foto usada no site de demonstração da Alinhavo.') + `
<p class="num">Créditos</p>
<h1>Créditos das fotos</h1>
<p>Todas as fotos deste site de demonstração vêm do <a href="https://unsplash.com/" target="_blank" rel="noopener noreferrer">Unsplash</a> e podem ser usadas livremente sob a <a href="https://unsplash.com/license" target="_blank" rel="noopener noreferrer">Licença Unsplash</a> (uso comercial e sem pedir permissão). Aqui estão o autor e o link de cada uma. Algumas fotos aparecem também recortadas, como detalhe da própria peça.</p>
<p>As fotos são imagens substitutas de banco livre: as pessoas e as peças que aparecem não são clientes nem produtos de uma loja real. Alinhavo é uma marca fictícia.</p>
<ul class="cr">
${lista}
</ul>
` + foot);
fs.mkdirSync('privacidade', { recursive: true });
fs.writeFileSync('privacidade/index.html', head('Privacidade', 'Como o site de demonstração da Alinhavo trata os seus dados: a sacola fica só no seu navegador e não há rastreamento.') + `
<p class="num">Privacidade</p>
<h1>Privacidade</h1>
<p>Este é um site de demonstração de portfólio. Ele foi feito para mostrar como uma loja pequena pode vender pelo WhatsApp, e por isso guarda o mínimo possível.</p>
<h2>O que fica no seu aparelho</h2>
<ul>
<li>A <b>sacola</b> (peças, cores, tamanhos e a forma de receber) fica salva só no seu navegador, no armazenamento local. Nada é enviado a um servidor.</li>
<li>O <b>último tamanho</b> da calculadora também fica só no seu navegador, para já vir marcado na escolha da peça.</li>
</ul>
<p>Você pode apagar tudo limpando os dados do site no navegador.</p>
<h2>O que não existe aqui</h2>
<ul>
<li>Não há cadastro, formulário, conta nem pagamento.</li>
<li>Não há cookies de rastreamento, análise de visitas nem anúncios.</li>
<li>Nenhum pedido é enviado a uma loja real: o número de WhatsApp do site é fictício.</li>
</ul>
<h2>Ao pedir pelo WhatsApp</h2>
<p>O botão apenas abre o WhatsApp com a mensagem pronta. O que acontece depois é entre você e o WhatsApp. Como o número é de demonstração, não há destinatário real.</p>
<h2>Contato</h2>
<p>Dúvidas sobre este projeto de portfólio: fale com quem o desenvolveu, Cassiano Jorge.</p>
` + foot);
console.log('páginas ok');
