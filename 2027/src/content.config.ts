import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Coleção de case studies (MDX trilíngue).
// Frontmatter inválido quebra o build — não a produção (decisão da Fase 0).
// Cada case existe em /pt, /en e /es, ligados pelo mesmo translationKey.
const cases = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/cases' }),
  schema: z.object({
    title: z.string(),
    /** Resumo curto: meta description e card da home. */
    description: z.string().max(200),
    lang: z.enum(['pt', 'en', 'es']),
    /** Liga as três versões do mesmo case (hreflang e seletor de idioma). */
    translationKey: z.string(),
    /** Ordem na home: Persiga → Siglas → Canindé → bbdv. */
    order: z.number(),
    /** Papel do André no projeto (dupla leitura: recrutador e cliente). */
    role: z.string(),
    year: z.number(),
    stack: z.array(z.string()),
    /** Linhas de resultado em linguagem de negócio + engenharia. */
    results: z.array(z.string()),
    links: z
      .object({
        live: z.url().optional(),
        repo: z.url().optional(),
        appStore: z.url().optional(),
        googlePlay: z.url().optional(),
        npm: z.url().optional(),
        marketplace: z.url().optional(),
      })
      .default({}),
    /** true = peça de verso (case anonimizado de trabalho sigiloso). */
    confidential: z.boolean().default(false),
    /** Métricas sempre com fonte declarada — dataviz é prova, não enfeite. */
    metrics: z
      .array(
        z.object({
          value: z.string(),
          label: z.string(),
          source: z.string(),
        }),
      )
      .default([]),
    ogImage: z.string().optional(),
    /** 'stub' = case em produção; a página avisa com transparência. */
    status: z.enum(['published', 'stub']).default('published'),
  }),
});

export const collections = { cases };
