# duar.ch — Portfólio 2027 (Fase 3 concluída; próxima: Fase 4)

Portfólio 2027 de André Duarch: Astro SSG + islands React + TypeScript,
i18n por rotas, case studies em MDX validados por schema e o hero
"Duarch" montável em 3D (peças clássicas sólidas, montagem contínua por
rolagem, Geom auto-hospedada), no ar como preview em duar.ch/2027.

Estudo e decisões que originaram este código:
`~/workspace/research_notes/portfolio-2027/report.md` (Fase 0 encerrada em
2026-12-18; prazo = ciclo 2027 com meta interna flexível).

## Como rodar

Pré-requisito: Node ≥ 20 (desenvolvido com Node 24).

```bash
npm install     # instala dependências
npm run dev     # desenvolvimento em http://localhost:4321
npm run build   # build estático em dist/
npm run preview # serve o build para conferência
npm run check   # astro check (tipos + diagnósticos)
```

Rotas: `/` redireciona para `/pt/`; homes em `/pt/`, `/en/`, `/es/`; cases
em `/pt/projetos/<slug>/`, `/en/projects/<slug>/`, `/es/proyectos/<slug>/`.

## Estrutura

```
src/
  content.config.ts        Coleção `cases` (MDX) com schema Zod
  content/cases/{pt,en,es}/  Case studies por idioma (translationKey liga os três)
  i18n/ui.ts               Dicionários PT/EN/ES tipados (chave faltando = erro)
  i18n/utils.ts            hreflang, caminhos localizados, idioma da URL
  layouts/BaseLayout.astro Head/SEO/OG/JSON-LD, skip link, header/footer
  layouts/CaseLayout.astro Página de case (métricas com fonte, resultados, links)
  components/HomePage.astro  Home compartilhada pelos três idiomas
  components/HeroWord.tsx    Hero 3D: palavra montável (Three.js)
  components/SectionPuzzle.tsx  Montagem por seção (buraco + peça)
  lib/puzzle.ts            Geometria determinística das peças (2D hoje, 3D depois)
  lib/seo.ts               JSON-LD Person + CreativeWork
  styles/tokens.css        Identidade preservada (cores, fontes, raio, motion)
  styles/global.css        Base acessível (foco visível, reduced-motion)
public/                    favicon, OG placeholder, robots.txt
```

## Decisões aplicadas (Fase 0)

- **Objetivo duplo** (emprego + clientes): CTAs "Ver projetos", "Currículo"
  e "Tenho um projeto"; seção "Como trabalho" em 4 passos; cases com linha
  de resultado em linguagem de negócio.
- **Astro aprovado**: SSG, React só em islands, TypeScript estrito.
- **Persiga**: só lojas + landing (repo privado intencional; a URL web não
  divulgada não aparece em lugar nenhum). Case PT/EN completo com o framing
  "nasceu clone web, app reescrito do zero".
- **Siglas**: publicado como "em curadoria", com transparência no texto.
- **Canindé**: tema já publicado (Marketplace/Open VSX) linkado no case;
  polígonos em conclusão assumidos no texto.
- **bbdv**: roadmap de expansão anunciado no case (família de validadores:
  Caixa → Itaú → Bradesco → Santander), sem bloquear o lançamento.
- **Sigilo**: o schema já suporta `confidential: true` (peças de verso);
  cases anonimizados entram na Fase 4.
- **Idiomas**: PT/EN/ES completos na interface e nas rotas; cases EN/ES de
  Siglas, bbdv e Canindé são stubs marcados (`status: 'stub'`) até a
  narrativa completa.

## Acessibilidade e qualidade (fundação)

- Skip link, foco visível (anel âmbar), alvos ≥ 44px, H1 em HTML (LCP).
- `prefers-reduced-motion`: sem transições decorativas; o tabuleiro nasce
  montado e encaixa instantaneamente.
- Tabuleiro operável por teclado (Tab + Enter/Espaço), `aria-pressed` e
  progresso anunciado via `aria-live`.
- SEO: title/description por página, canonical, hreflang recíproco +
  x-default, OG/Twitter com imagem absoluta, JSON-LD Person + CreativeWork,
  sitemap com alternates i18n.

## O que falta (próximas fases)

### Fase 3 — Hero 3D e movimento ✅ (2026-12-21)
- Hero "Duarch" em Geom montável: tabuleiro completo de peças clássicas
  sólidas (face = snapshot da posição final), montagem contínua dirigida
  pela rolagem, toque/arrasto/teclado, fim sem placa e com varredura de
  luz. Protótipo v6 validado pelo André e integrado (PRs #16–#23).
- Tokens de motion (GSAP) nas seções; montagem por seção (buraco + peça).
- View Transitions nativas card → case (princípios da Marina Aísa).
- Geom auto-hospedada (Google Fonts); binários materializados no build.
- Pendente da fase: julgamento do André no aparelho (fps real — critério
  de 60fps ainda sem número medido) e ajustes finos.

### Fase 4 — Conteúdo e dataviz
- Promover Siglas, bbdv e Canindé de stub a case completo (PT/EN/ES).
- Dataviz: waffle das 206 siglas, tile map das 33 RAs, scatterplot
  Canindé, módulo 11 ao vivo, scrollytelling do Persiga, timeline-puzzle.
- Seção "peças sob sigilo" com cases anonimizados revisados.
- Pré-requisitos externos: polígonos do Canindé completos; LICENSE do
  Siglas; wordlist do Persiga (número defensável).

### Fase 5 — Qualidade e lançamento
- OG images PNG 1200×630 por case geradas no build (hoje: SVG placeholder).
- Lighthouse CI + axe como gates; teste manual de teclado/leitor de tela.
- Mapa de redirects das URLs antigas; arquivar 2026 em `/2026/`; cutover
  para Cloudflare Pages preservando `/support` e `/resume`.

### TODOs que dependem do André
- E-mail e LinkedIn reais (vagas) e WhatsApp (projetos) no contato —
  confirmar antes a compatibilidade de clientes avulsos com o vínculo
  empregatício.
- Formato de trabalho (remoto/híbrido) e agenda para projetos avulsos.
- Confirmar stack mobile do Persiga (React Native/Expo) para nomeá-la.
- Confirmar crédito/licença da foto do Canindé Explorer.

## Deploy: preview em duar.ch/2027

Decisão do André (2026-12-18): o 2027 nasce como preview público em
**https://duar.ch/2027**, com o site atual intacto na raiz. No cutover
(Fase 5), a v2026 é arquivada em `/2026/` e o 2027 ocupa a raiz.

- A base é controlada por `ASTRO_BASE`: `/2027` no preview, `/` no
  cutover. Todos os caminhos internos (i18n, canonical, hreflang, OG,
  favicon) respeitam a base; links para fora do app (`/2021/`, `/2023/`,
  `/resume/`) continuam absolutos na raiz, como deve ser.
- Com base ≠ `/`, todas as páginas levam `noindex, nofollow` — o
  preview não compete com o site atual nos buscadores. No cutover o
  noindex some sozinho.
- `.github/workflows/deploy.yml` (neste diretório) é o deploy combinado
  pronto para o repo: build legado na raiz + build Astro copiado para
  `dist/2027`. No PR, o app vai para a pasta `2027/` do repo e este
  workflow substitui o `deploy.yml` atual.
- Verificado localmente: build com `ASTRO_BASE=/2027` e preview
  respondendo 200 em `/2027/`, `/2027/pt/`, cases EN/ES; canonical e
  hreflang apontando para `https://duar.ch/2027/...`.

## Verificação desta entrega

- `npm run build` ✅ (17 páginas, sitemap gerado)
- `npm run check` ✅ (0 erros, 0 warnings, 0 hints)
- Preview com HTTP 200 em `/`, `/pt/`, `/en/`, `/es/` e nos cases
- HTML conferido: H1, hreflang recíproco + x-default, OG absoluto,
  JSON-LD Person/CreativeWork, skip link, island SSR com as 12 peças
- Nenhum link para a URL web não divulgada do Persiga nem para o repo 404
