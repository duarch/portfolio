// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

// Portfólio duar.ch — versão 2027 (Fase 2: fundação).
// Decisões aplicadas (Fase 0, 2026-12-18): Astro SSG + islands React,
// i18n por rotas /pt /en /es com PT como idioma padrão prefixado,
// case studies em MDX com schema validado no build.
export default defineConfig({
  site: 'https://duar.ch',
  // Deploy em duas etapas (decisão do André, 2026-12-18):
  // preview público em https://duar.ch/2027 (ASTRO_BASE=/2027) enquanto a
  // v2026 segue na raiz; no cutover, base volta para '/' e a v2026 é
  // arquivada em /2026/, ao lado de /2021/ e /2023/.
  base: process.env.ASTRO_BASE ?? '/',
  output: 'static',
  trailingSlash: 'always',
  integrations: [
    react(),
    mdx(),
    sitemap({
      // Sitemap com alternates por idioma (hreflang também no HTML).
      i18n: {
        defaultLocale: 'pt',
        locales: { pt: 'pt-BR', en: 'en', es: 'es' },
      },
    }),
  ],
  i18n: {
    defaultLocale: 'pt',
    locales: ['pt', 'en', 'es'],
    routing: {
      // Todas as línguas têm prefixo (/pt/, /en/, /es/): URLs simétricas
      // e indexáveis, sem redirect automático por idioma do navegador.
      prefixDefaultLocale: true,
      // A raiz (src/pages/index.astro) faz o redirect para /pt/ com
      // meta refresh + hreflang x-default; sem redirect do framework.
      redirectToDefaultLocale: false,
    },
  },
  build: {
    // Assets com hash e CSS em arquivo próprio: cache longo no deploy.
    inlineStylesheets: 'auto',
  },
});
