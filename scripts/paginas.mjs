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
<meta name="theme-color" content="#1C1A17">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<script src="/boot.js"></script>
<script type="module" src="/src/page.ts"></script>
</head>
<body>
<header class="top"><a class="brand" href="/" aria-label="Alinhavo, voltar à loja"><svg class="logo" viewBox="-760 60 11794 1900" aria-hidden="true" focusable="false"><defs><mask id="lg-p" maskUnits="userSpaceOnUse" x="-760" y="-600" width="11794" height="2800"><path class="lg-draw" d="M-640 487H1180C1400 487 1641 440 1641 220V70C1641 -70 1720 -160 1900 -160H9291" pathLength="1" fill="none" stroke="#fff" stroke-width="420" stroke-dasharray="1"/></mask></defs><g transform="matrix(1 0 0 -1 0 1700)"><path class="lg-thread" d="M-640 487H1180C1400 487 1641 440 1641 220V70C1641 -70 1720 -160 1900 -160H9291" fill="none" stroke-width="104" stroke-dasharray="170 118" mask="url(#lg-p)"/><path class="lg-ndl" d="M9100 -88 L10136 136 L10938 265 L10161 30 L9132 -224ZM9206 -100 L9361 -64 A34 34 0 0 1 9377 -130 L9221 -166 A34 34 0 0 1 9206 -100Z" fill-rule="evenodd"/><g class="lg-ink" stroke-width="36" stroke-linejoin="miter"><path transform="translate(0 0)" d="M854.9 1529 1371.2 39H1526.3V0H881.3V39H1068.3L689.7 1209.2L280.7 39H492.7V0H52.1V39H235.4L760.6 1529Z"/><path transform="translate(1698 0)" d="M471.5 1500V39H644.5V0H58.3V39H232.3V1461H58.3V1500Z"/><path transform="translate(2401 0)" d="M441.5 920V39H575.2V0H68.6V39H201.6V881H68.6V920Z"/><path transform="translate(3035 0)" d="M428.7 920V39H543.0V0H58.3V39H192.3V881H58.3V920ZM1038.7 639V39H1172.4V0H686.5V39H801.6V611.9Q801.6 695.9 794.4 752.6Q787.2 809.2 764.3 837.8Q741.5 866.4 694.5 866.4Q628.2 866.4 578.4 826.9Q528.5 787.4 495.3 724.1Q462.1 660.9 445.4 588.0Q428.7 515.1 428.7 447.8L400.7 444.2Q400.7 513.5 417.6 598.5Q434.5 683.4 474.8 761.0Q515.0 838.6 584.7 888.9Q654.4 939.2 760.7 939.2Q875.2 939.2 934.9 900.6Q994.5 862 1016.6 794.0Q1038.7 726 1038.7 639Z"/><path transform="translate(4264 0)" d="M58.3 0V39H192.3V1461H58.3V1500H431.5V39H546.5V0ZM686.5 0V39H801.6V611.9Q801.6 695.9 794.4 752.6Q787.2 809.2 764.3 837.8Q741.5 866.4 694.5 866.4Q628.2 866.4 578.7 826.9Q529.2 787.4 496.7 724.1Q464.2 660.9 447.9 588.0Q431.5 515.1 431.5 447.8L403.5 444.2Q403.5 513.5 420.4 598.5Q437.3 683.4 477.2 761.0Q517.1 838.6 586.1 888.9Q655.1 939.2 758.6 939.2Q872.4 939.2 932.8 900.6Q993.1 862 1015.9 794.0Q1038.7 726 1038.7 639V39H1172.4V0Z"/><path transform="translate(5493 0)" d="M872.0 -20Q814.5 -20 768.4 -2.3Q722.3 15.3 695.2 54.3Q668.1 93.2 668.1 156.4V609Q668.1 681 655.0 747.1Q642.0 813.2 602.3 855.2Q562.6 897.2 482.6 897.2Q439.4 897.2 390.7 887.5Q342.1 877.8 299.4 857.0Q256.7 836.2 229.6 803.9Q202.6 771.6 202.6 726.0H155.6Q155.6 783.8 197.3 818.9Q239.0 853.9 292.5 853.9Q349.0 853.9 392.8 821.9Q436.5 789.9 436.5 730.0Q436.5 663.4 391.8 630.7Q347.0 598.0 292.5 598.0Q233.0 598.0 193.3 631.7Q153.6 665.4 153.6 726.0Q153.6 778.4 185.6 817.6Q217.6 856.9 271.2 883.1Q324.8 909.3 390.9 922.6Q457.0 936 525.0 936Q672.0 936 754.5 891.1Q836.9 846.2 870.7 771.8Q904.5 697.4 904.5 609V123.8Q904.5 90.5 917.2 67.5Q929.9 44.5 966.9 44.5Q992.0 44.5 1025.3 64.8Q1058.6 85.1 1077.7 122.3L1099.4 92.6Q1071.9 41.7 1012.3 10.8Q952.6 -20 872.0 -20ZM368.6 -20Q238.6 -20 161.1 46.5Q83.6 113 83.6 227Q83.6 361 199.3 437.5Q315.1 514 528.1 514H761.1V480H566.4Q485.9 480 436.7 444.3Q387.5 408.6 365.1 356.0Q342.6 303.4 342.6 251.4Q342.6 202.9 356.3 160.9Q370.0 118.9 398.9 93.2Q427.7 67.4 472.2 67.4Q520.1 67.4 564.8 99.5Q609.5 131.6 638.8 197.7Q668.1 263.8 668.1 364.5H692.2Q692.2 248.7 653.7 162.3Q615.1 75.9 542.8 27.9Q470.6 -20 368.6 -20Z"/><path transform="translate(6607 0)" d="M1091.0 920V881H961.2L596.3 -20H512.3L142.3 881H20.1V920H559.9V881H405.9L649.7 225.3L914.8 881H735.2V920Z"/><path transform="translate(7725 0)" d="M565.2 -20Q418.3 -20 311.4 46.0Q204.5 112 146.5 221.0Q88.6 330 88.6 460Q88.6 590 146.5 699.0Q204.5 808 311.4 873.6Q418.3 939.2 565.2 939.2Q712.2 939.2 818.8 873.6Q925.3 808 982.9 699.0Q1040.5 590 1040.5 460Q1040.5 330 982.9 221.0Q925.3 112 818.8 46.0Q712.2 -20 565.2 -20ZM565.2 19Q630.7 19 672.7 56.6Q714.8 94.2 738.4 157.7Q762.1 221.3 771.4 299.9Q780.8 378.6 780.8 460Q780.8 542.0 771.4 620.3Q762.1 698.6 738.4 762.2Q714.8 825.7 672.7 863.3Q630.7 901 565.2 901Q499.8 901 457.8 863.3Q415.7 825.7 392.1 762.2Q368.4 698.6 359.1 620.3Q349.7 542.0 349.7 460Q349.7 378.6 359.1 299.9Q368.4 221.3 392.1 157.7Q415.7 94.2 457.8 56.6Q499.8 19 565.2 19Z"/></g><g class="lg-pinw"><circle class="lg-pin" cx="2723" cy="1366" r="139"/><circle cx="2678" cy="1414" r="33" fill="#fff" opacity=".38"/></g></g></svg></a><a class="lnk" href="/"><span aria-hidden="true">&larr;</span> Voltar à loja</a></header>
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
