import { caseSegment, defaultLocale, locales, ui, type Locale, type UIKey } from './ui';

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

/**
 * Prefixo de deploy sem barra final: '' na raiz (cutover) ou '/2027'
 * no preview. Todos os caminhos internos passam por aqui para o mesmo
 * código funcionar nos dois deploys.
 */
const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Idioma a partir do primeiro segmento após a base (/pt/..., /en/...). */
export function getLangFromUrl(url: URL): Locale {
  const path = base && url.pathname.startsWith(base) ? url.pathname.slice(base.length) : url.pathname;
  const [, lang] = path.split('/');
  return lang && isLocale(lang) ? lang : defaultLocale;
}

export function useTranslations(lang: Locale) {
  return function t(key: UIKey): string {
    return ui[lang][key] ?? ui[defaultLocale][key];
  };
}

/** Caminho da home de um idioma: /pt/, /en/, /es/ (com base no preview). */
export function homePath(lang: Locale): string {
  return `${base}/${lang}/`;
}

/** Caminho de um case: /pt/projetos/persiga/, /en/projects/persiga/… */
export function casePath(lang: Locale, slug: string): string {
  return `${base}/${lang}/${caseSegment[lang]}/${slug}/`;
}

/**
 * Alternates (hreflang) de um case a partir do slug compartilhado.
 * O slug é o mesmo nos três idiomas; só o segmento muda.
 */
export function caseAlternates(slug: string): Record<Locale, string> {
  return {
    pt: casePath('pt', slug),
    en: casePath('en', slug),
    es: casePath('es', slug),
  };
}

export function homeAlternates(): Record<Locale, string> {
  return { pt: homePath('pt'), en: homePath('en'), es: homePath('es') };
}

/** BCP-47 para <html lang> e hreflang. */
export const bcp47: Record<Locale, string> = {
  pt: 'pt-BR',
  en: 'en',
  es: 'es',
};

export const localeNames: Record<Locale, string> = {
  pt: 'Português',
  en: 'English',
  es: 'Español',
};
