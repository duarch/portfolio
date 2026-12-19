import type { Locale } from '../i18n/ui';
import { bcp47 } from '../i18n/utils';

export const SITE_URL = 'https://duar.ch';

/** OG placeholder absoluto (respeita a base do preview). TODO(Fase 5): PNG por case. */
// PNG 1200×630 (SVG não é renderizado por vários scrapers sociais).
export const DEFAULT_OG_IMAGE = `${SITE_URL}${import.meta.env.BASE_URL.replace(/\/$/, '')}/og/og-default.png`;

const personId = `${SITE_URL}/#andre-duarch`;

/** JSON-LD Person — identidade pública verificada (currículo público). */
export function personJsonLd(lang: Locale) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': personId,
    name: 'André Duarch',
    url: `${SITE_URL}/${lang}/`,
    jobTitle: 'Full-stack developer',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Brasília',
      addressRegion: 'DF',
      addressCountry: 'BR',
    },
    knowsLanguage: ['pt-BR', 'en', 'es'],
    // TODO(André): adicionar LinkedIn quando confirmar a URL pública.
    sameAs: ['https://github.com/duarch'],
  };
}

/** JSON-LD CreativeWork para a página de um case. */
export function caseJsonLd(opts: {
  lang: Locale;
  title: string;
  description: string;
  url: string;
  year: number;
  stack: string[];
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: opts.title,
    description: opts.description,
    url: opts.url,
    inLanguage: bcp47[opts.lang],
    datePublished: String(opts.year),
    author: { '@id': personId },
    keywords: opts.stack.join(', '),
  };
}
