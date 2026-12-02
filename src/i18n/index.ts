/**
 * Language setup.
 *
 * English is live. To add Papiamento, Spanish or Dutch:
 *   1. Copy src/i18n/en.ts to e.g. src/i18n/pap.ts and translate the text.
 *   2. Import it below and add it to `dictionaries`.
 *   3. Add the language code to `enabledLocales`.
 *   4. Optionally add translated names in src/data/site.ts ({ en: '…', pap: '…' }).
 * The new language then builds automatically under /pap/, /es/ or /nl/.
 */
import en from './en';

export type Locale = 'en' | 'pap' | 'es' | 'nl';
export type Localized = Partial<Record<Locale, string>> & { en: string };
export type Dictionary = typeof en;

export const defaultLocale: Locale = 'en';

/** Languages that are built and shown in the language switcher. */
export const enabledLocales: Locale[] = ['en'];

export const localeNames: Record<Locale, string> = {
  en: 'English',
  pap: 'Papiamento',
  es: 'Español',
  nl: 'Nederlands',
};

/** HTML lang attributes */
export const htmlLang: Record<Locale, string> = { en: 'en', pap: 'pap', es: 'es', nl: 'nl' };

const dictionaries: Partial<Record<Locale, Dictionary>> = { en };

export function useStrings(locale: Locale): Dictionary {
  return dictionaries[locale] ?? en;
}

/** Pick the right language from a { en, es, … } value, falling back to English. */
export function l(value: Localized, locale: Locale): string {
  return value[locale] ?? value.en;
}

/** Page keys and their URL slugs. Slugs can be translated per language later. */
export const routes = {
  home: '',
  whatWeDo: 'what-we-do',
  categories: 'categories',
  brands: 'brands',
  foodservice: 'restaurants-hotels',
  retail: 'supermarkets',
  cashcarry: 'cash-and-carry',
  contact: 'contact',
} as const;

export type RouteKey = keyof typeof routes;

export function path(locale: Locale, key: RouteKey, hash = ''): string {
  const slug = routes[key];
  const prefix = locale === defaultLocale ? '' : `/${locale}`;
  const p = `${prefix}/${slug}${slug ? '/' : ''}`;
  return (p === '' ? '/' : p) + (hash ? `#${hash}` : '');
}
