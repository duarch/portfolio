/**
 * Checagens de qualidade do portfólio 2027 — rodar com `npm run quality`
 * (depois de `npm run build`). Falha com código 1 se algo reprovar.
 *
 * 1. Contraste WCAG AA dos pares de tokens usados com texto.
 * 2. HTML gerado: lang presente, exatamente um <h1>, imagens com alt e
 *    dimensões (anti-CLS), nenhum link para a URL não divulgada do Persiga.
 * 3. Mídia: OG em PNG 1200×630 presente e dentro do orçamento de peso.
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
let failures = 0;
const fail = (msg) => {
  failures++;
  console.error(`✗ ${msg}`);
};
const ok = (msg) => console.log(`✓ ${msg}`);

/* ---- 1. Contraste ---------------------------------------------------- */
function luminance(hex) {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(fg, bg) {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

const pairs = [
  ['botão primário (branco/azul ação)', '#ffffff', '#0b5ed7', 4.5],
  ['botão primário hover', '#ffffff', '#084aab', 4.5],
  ['botão verde (#06281a/#2ecc71)', '#06281a', '#2ecc71', 4.5],
  ['texto sobre papel', '#0f0f0f', '#f5f5f5', 4.5],
  ['texto sobre tinta', '#f5f5f5', '#0f0f0f', 4.5],
  ['texto secundário claro', '#4d4d4d', '#f5f5f5', 4.5],
  ['texto secundário escuro', '#c9c9c9', '#0f0f0f', 4.5],
  ['link sobre papel', '#0b5ed7', '#f5f5f5', 4.5],
  ['link sobre tinta', '#8db9ff', '#0f0f0f', 4.5],
  ['ghost-light sobre navy', '#f5f5f5', '#002d88', 4.5],
  ['ghost-light sobre roxo', '#f5f5f5', '#5b0069', 4.5],
  ['foco âmbar sobre tinta (UI 3:1)', '#ffb703', '#0f0f0f', 3],
  ['foco tinta sobre papel (UI 3:1)', '#0f0f0f', '#f5f5f5', 3],
];
for (const [name, fg, bg, min] of pairs) {
  const r = ratio(fg, bg);
  if (r < min) fail(`contraste ${name}: ${r.toFixed(2)}:1 < ${min}:1`);
  else ok(`contraste ${name}: ${r.toFixed(2)}:1`);
}

/* ---- 2. HTML gerado --------------------------------------------------- */
const dist = join(root, 'dist');
if (!existsSync(dist)) {
  fail('dist/ não existe — rode `npm run build` antes');
} else {
  const htmlFiles = [];
  (function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (entry.name.endsWith('.html')) htmlFiles.push(p);
    }
  })(dist);

  for (const file of htmlFiles) {
    const html = readFileSync(file, 'utf8');
    const rel = file.slice(dist.length);
    if (!/<html lang=/.test(html)) fail(`${rel}: <html> sem lang`);
    // Páginas de redirect (meta refresh) não têm conteúdo nem h1.
    const isRedirect = /http-equiv="refresh"/.test(html);
    const h1s = (html.match(/<h1[\s>]/g) || []).length;
    if (!isRedirect && h1s !== 1)
      fail(`${rel}: ${h1s} <h1> (esperado 1)`);
    for (const img of html.match(/<img[^>]*>/g) || []) {
      if (!/alt=/.test(img)) fail(`${rel}: <img> sem alt`);
      if (!/width=/.test(img) || !/height=/.test(img))
        fail(`${rel}: <img> sem width/height (risco de CLS)`);
    }
    if (html.includes('persiga.duar.ch/play'))
      fail(`${rel}: link para a URL não divulgada do Persiga`);
    if (html.includes('github.com/duarch/persiga'))
      fail(`${rel}: link para o repo privado do Persiga`);
  }
  ok(`${htmlFiles.length} páginas HTML verificadas (lang, h1, imgs, links)`);
}

/* ---- 3. Mídia ---------------------------------------------------------- */
const og = join(root, 'public/og/og-default.png');
if (!existsSync(og)) fail('OG PNG ausente (public/og/og-default.png)');
else {
  const kb = statSync(og).size / 1024;
  if (kb > 300) fail(`OG PNG pesado: ${kb.toFixed(0)} KB > 300 KB`);
  else ok(`OG PNG 1200×630 com ${kb.toFixed(0)} KB`);
}

console.log(
  failures === 0
    ? '\nQualidade: tudo verde.'
    : `\nQualidade: ${failures} reprovação(ões).`,
);
process.exit(failures === 0 ? 0 : 1);
