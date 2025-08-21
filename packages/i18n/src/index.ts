export type Locale = 'en' | 'es';

export const fallbackLocale: Locale = 'en';

export async function loadDictionary(
  locale: Locale
): Promise<Record<string, string>> {
  switch (locale) {
    case 'en':
      return (await import('./locales/en.json')).default as Record<
        string,
        string
      >;
    case 'es':
      return (await import('./locales/es.json')).default as Record<
        string,
        string
      >;
    default:
      return (await import('./locales/en.json')).default as Record<
        string,
        string
      >;
  }
}
