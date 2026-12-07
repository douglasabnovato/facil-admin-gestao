// Falha se o index.html, o style.css ou o readme.md apontarem para um arquivo local que não existe.
import { existsSync, readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const refs = [...html.matchAll(/(?:href|src)=["']([^"'#?]+)/gi)].map((m) => m[1]);
// srcset: "a.webp 480w, b.webp 900w"
for (const m of html.matchAll(/srcset=["']([^"']+)/gi)) {
  refs.push(...m[1].split(',').map((parte) => parte.trim().split(/\s+/)[0]));
}
// url() do CSS, relativo à raiz do site
for (const m of readFileSync('style.css', 'utf8').matchAll(/url\(["']?([^"')]+)/gi)) refs.push(m[1]);
// Imagens e links relativos do README: ![](caminho) e [](caminho), sem a âncora.
const readme = readFileSync('readme.md', 'utf8');
for (const m of readme.matchAll(/\]\(([^)#\s]+)/g)) refs.push(m[1]);
// As tabelas de telas usam <img src="...">: também conferidas (#50).
for (const m of readme.matchAll(/<img[^>]*\ssrc=["']([^"'#?]+)/gi)) refs.push(m[1]);
const locais = refs.filter((r) => !/^([a-z]+:|\/\/)/i.test(r));
const faltando = locais.filter((r) => !existsSync(decodeURIComponent(r).replace(/^\.?\//, '')));
if (faltando.length) {
  console.error('Referências quebradas:', faltando);
  process.exit(1);
}
console.log(`${locais.length} referências locais conferidas`);
