// Falha se o index.html, o privacidade.html, o style.css ou o readme.md apontarem para um arquivo local que não existe.
import { existsSync, readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const refs = [...html.matchAll(/(?:href|src)=["']([^"'#?]+)/gi)].map((m) => m[1]);
// Página de privacidade (#26)
const privacidade = readFileSync('privacidade.html', 'utf8');
refs.push(...[...privacidade.matchAll(/(?:href|src)=["']([^"'#?]+)/gi)].map((m) => m[1]));
// srcset: "a.webp 480w, b.webp 900w"
for (const m of html.matchAll(/srcset=["']([^"']+)/gi)) {
  refs.push(...m[1].split(',').map((parte) => parte.trim().split(/\s+/)[0]));
}
// url() do CSS, relativo à raiz do site
for (const m of readFileSync('style.css', 'utf8').matchAll(/url\(["']?([^"')]+)/gi)) refs.push(m[1]);
// Imagens e links relativos do README: ![](caminho) e [](caminho), sem a âncora.
// Blocos de código (```) e comentários HTML não são links de verdade: saem antes da busca (R19 do #59).
const readme = readFileSync('readme.md', 'utf8')
  .replace(/```[\s\S]*?```/g, '')
  .replace(/<!--[\s\S]*?-->/g, '');
for (const m of readme.matchAll(/\]\(([^)#\s]+)/g)) refs.push(m[1]);
// As tabelas de telas usam <img src="...">: também conferidas (#50).
// Com aspas simples, duplas ou sem aspas (src=foto.jpg).
for (const m of readme.matchAll(/<img[^>]*\ssrc=(?:"([^"#?]+)|'([^'#?]+)|([^\s>"'#?]+))/gi)) {
  refs.push(m[1] ?? m[2] ?? m[3]);
}
const locais = refs.filter((r) => !/^([a-z]+:|\/\/)/i.test(r));
// Um % malformado vira referência quebrada, com o nome, em vez de parar com a pilha do URIError.
const decodificar = (r) => {
  try {
    return decodeURIComponent(r);
  } catch {
    return null;
  }
};
const faltando = locais.filter((r) => {
  const caminho = decodificar(r);
  return caminho === null || !existsSync(caminho.replace(/^\.?\//, ''));
});
if (faltando.length) {
  console.error('Referências quebradas:', faltando);
  process.exit(1);
}
console.log(`${locais.length} referências locais conferidas`);
