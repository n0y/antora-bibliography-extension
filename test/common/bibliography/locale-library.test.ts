import { describe, expect, it } from 'vitest';
import { LocaleLibrary, NpmLocaleSource } from '@bibliography/locale-library';

describe('LocaleLibrary with the installed package @manuscripts/csl-locales (AE13)', () => {
  const library = new LocaleLibrary();

  it('finds the locales that citation-js does not bring', () => {
    for (const code of ['uk-UA', 'ru-RU', 'pl-PL', 'ja-JP']) {
      expect(library.find(code), code).toBeDefined();
    }
  });

  it('does not find a code that CSL does not have', () => {
    expect(library.find('ru-UA')).toBeUndefined();
    expect(library.find('xx-XX')).toBeUndefined();
  });

  it('does not find a language code without region, because only dialects are registered', () => {
    expect(library.find('uk')).toBeUndefined();
  });
});

describe('NpmLocaleSource', () => {
  it('reads the locales of the package once and gives the same data again', () => {
    const source = new NpmLocaleSource();
    expect(source.get('uk-UA')).toBeDefined();
    expect(source.get('uk-UA')).toBe(source.get('uk-UA'));
  });

  it('has no locales if the package is not installed', () => {
    const source = new NpmLocaleSource('no-such-package-for-locales');
    expect(source.get('uk-UA')).toBeUndefined();
    expect(source.get('de-DE')).toBeUndefined();
  });

  it('does not take a name from the prototype of the locales object', () => {
    expect(new NpmLocaleSource().get('constructor')).toBeUndefined();
    expect(new NpmLocaleSource().get('__proto__')).toBeUndefined();
  });
});

describe('LocaleLibrary with another source', () => {
  it('takes the data from the source it is given', () => {
    const data = { name: 'locale' };
    const library = new LocaleLibrary({ get: (code) => (code === 'xx-XX' ? data : undefined) });
    expect(library.find('xx-XX')).toBe(data);
    expect(library.find('uk-UA')).toBeUndefined();
  });
});
