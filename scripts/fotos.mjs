// Baixa as originais do Unsplash, recorta e gera os WebP em public/img + src/fotos.json + página de créditos.
import fs from 'node:fs'; import path from 'node:path';
import sharp from 'sharp';
import { FOTOS } from './fotos-manifesto.mjs';
const out = 'public/img', cache = '.cache';
fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(cache, { recursive: true });
const meta = {};
const orig = async (id) => {
  const f = path.join(cache, id + '.jpg');
  if (!fs.existsSync(f)) {
    const r = await fetch(`https://images.unsplash.com/photo-${id}?w=1800&q=85&fm=jpg`);
    if (!r.ok) throw new Error(id + ' ' + r.status);
    fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
  }
  return f;
};
for (const p of FOTOS) {
  const so = process.env.ONLY && !process.env.ONLY.split(',').includes(p.k);
  const src = await orig(p.id);
  const im = sharp(src); const m = await im.metadata();
  let pipe = sharp(src);
  if (p.c) pipe = pipe.extract({ left: Math.round(p.c[0] * m.width), top: Math.round(p.c[1] * m.height), width: Math.round(p.c[2] * m.width), height: Math.round(p.c[3] * m.height) });
  const buf = await pipe.toBuffer();
  const wmax = Math.max(...p.widths);
  if (!so) for (const w of p.widths) {
    const h = Math.round((w * p.ratio[1]) / p.ratio[0]);
    await sharp(buf).resize(w, h, { fit: 'cover', position: p.pos || 'attention' }).webp({ quality: p.q ?? 74, effort: 5 }).toFile(`${out}/${p.k}-${w}.webp`);
  }
  meta[p.k] = { w: wmax, h: Math.round((wmax * p.ratio[1]) / p.ratio[0]), widths: p.widths, alt: p.alt, by: p.by, id: p.id, url: 'https://unsplash.com/photos/' + p.slug, credit: p.credit !== false };
  console.log('ok', p.k);
}
fs.writeFileSync('src/fotos.json', JSON.stringify(meta, null, 1));
// créditos (uma linha por foto original)
const seen = new Map();
for (const [k, v] of Object.entries(meta)) if (v.credit && !seen.has(v.id)) seen.set(v.id, v);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const items = [...seen.values()].map((v) => `<li><a class="cr__thumb" href="${v.url}" rel="noopener noreferrer" target="_blank"><img src="/img/${Object.keys(meta).find((k) => meta[k] === v)}-${v.widths[0]}.webp" alt="${esc(v.alt)}" width="${v.widths[0]}" height="${Math.round(v.widths[0] * v.h / v.w)}" loading="lazy" decoding="async"></a><p><b>${esc(v.by)}</b><br><span>${esc(v.alt)}</span><br><a href="${v.url}" rel="noopener noreferrer" target="_blank">Ver no Unsplash</a> · <a href="https://unsplash.com/license" rel="noopener noreferrer" target="_blank">Licença Unsplash</a></p></li>`).join('\n');
fs.writeFileSync('.cache/creditos-lista.html', items);
console.log('fotos únicas creditadas:', seen.size);
