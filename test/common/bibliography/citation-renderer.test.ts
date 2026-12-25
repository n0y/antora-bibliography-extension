import { describe, expect, it } from 'vitest';
import { BibliographyCatalog } from '@bibliography/bibliography-catalog';
import { CitationRenderer } from '@bibliography/citation-renderer';
import { LocaleLibrary } from '@bibliography/locale-library';
import { sampleBibliography } from '@test/helpers';

const renderer = new CitationRenderer();
const bibliography = BibliographyCatalog.parse(sampleBibliography);

describe('CitationRenderer', () => {
  it('knows the locales of citation-js', () => {
    expect(renderer.isKnownLocale('en-US')).toBe(true);
    expect(renderer.isKnownLocale('de-DE')).toBe(true);
    expect(renderer.isKnownLocale('xx-XX')).toBe(false);
  });

  it('renders the conjunction of authors in the language of the locale (AE10)', () => {
    expect(renderer.render(bibliography, [{ id: 'Bb2018' }], { style: 'harvard1', locale: 'en-US' })).toContain('Bb and Cc');
    expect(renderer.render(bibliography, [{ id: 'Bb2018' }], { style: 'harvard1', locale: 'de-DE' })).toContain('Bb und Cc');
  });

  it('renders a locator through the label of the item (AE2)', () => {
    const options = { style: 'apa', locale: 'en-US' };
    expect(renderer.render(bibliography, [{ id: 'Aa2017', locator: { label: 'page', value: '42' } }], options)).toBe('(Aa, 2017, p. 42)');
  });

  it('renders several items as one citation (AE3)', () => {
    expect(renderer.render(bibliography, [{ id: 'Aa2017' }, { id: 'Bb2018' }], { style: 'apa', locale: 'en-US' })).toBe('(Aa, 2017; Bb &#38; Cc, 2018)');
  });

  it('renders the bibliography sorted by author with an anchor per entry (AE6)', () => {
    const html = renderer.renderBibliography(bibliography, { style: 'apa', locale: 'en-US' });
    const ids = [...html.matchAll(/ id="cite-([^"]+)"/g)].map(([, id]) => id);
    expect(ids).toEqual(['Aa2017', 'Bb2018', 'Dd2019', 'gabbett_game-based_2009', 'newell_motor_1991']);
    expect(html.startsWith('<dl class="csl-bib-body">')).toBe(true);
    expect(html.endsWith('</dl>')).toBe(true);
  });

  it('renders each entry as a term (the citation) and a definition (the reference)', () => {
    const html = renderer.renderBibliography(bibliography, { style: 'apa', locale: 'en-US' });
    expect(html).toContain('<dt id="cite-Aa2017">(Aa, 2017)</dt>');
    expect(html).toContain('<dt id="cite-Bb2018">(Bb &#38; Cc, 2018)</dt>');
    expect(html).toContain('<dd data-csl-entry-id="Aa2017" class="csl-entry">Aa, A. (2017). <i>The First Book</i>. First Publisher.</dd>');
    expect(html).not.toContain('<div');
  });

  it('renders the term in the language of the locale', () => {
    const html = renderer.renderBibliography(bibliography, { style: 'harvard1', locale: 'de-DE' });
    expect(html).toContain('<dt id="cite-Bb2018">(Bb und Cc, 2018)</dt>');
  });

  it('renders nothing for a bibliography without entries', () => {
    expect(renderer.renderBibliography(BibliographyCatalog.parse(' '), { style: 'apa', locale: 'en-US' })).toBe('');
  });

  it('throws for an unknown style, as citation-js does', () => {
    expect(() => renderer.render(bibliography, [{ id: 'Aa2017' }], { style: 'no-such-style', locale: 'en-US' })).toThrow('no-such-style');
  });

  it('knows the styles of citation-js (AE8)', () => {
    expect(renderer.isKnownStyle('apa')).toBe(true);
    expect(renderer.isKnownStyle('harvard1')).toBe(true);
    expect(renderer.isKnownStyle('vancouver')).toBe(true);
    expect(renderer.isKnownStyle('no-such-style')).toBe(false);
  });

  describe('locales that citation-js does not bring (AE13)', () => {
    it('knows the five locales of citation-js without the library', () => {
      const withoutLibrary = new CitationRenderer(new LocaleLibrary({ get: () => undefined }));
      for (const code of ['en-US', 'de-DE', 'fr-FR', 'es-ES', 'nl-NL']) {
        expect(withoutLibrary.isKnownLocale(code), code).toBe(true);
      }
    });

    it('does not know a locale of the library without the library', () => {
      const withoutLibrary = new CitationRenderer(new LocaleLibrary({ get: () => undefined }));
      expect(withoutLibrary.isKnownLocale('ja-JP')).toBe(false);
    });

    it('knows a locale of the library and renders with it', () => {
      expect(renderer.isKnownLocale('uk-UA')).toBe(true);
      const options = { style: 'harvard1', locale: 'uk-UA' };
      expect(renderer.render(bibliography, [{ id: 'Bb2018' }], options)).toBe('(Bb і Cc, 2018)');
      expect(renderer.render(bibliography, [{ id: 'Aa2017', locator: { label: 'page', value: '4' } }], options)).toBe('(Aa, 2017, с. 4)');
    });

    it('renders the conjunction of authors in the language of the locale', () => {
      expect(renderer.isKnownLocale('ru-RU')).toBe(true);
      expect(renderer.render(bibliography, [{ id: 'Bb2018' }], { style: 'harvard1', locale: 'ru-RU' })).toBe('(Bb и Cc, 2018)');
    });

    it('does not know a code that CSL does not have', () => {
      expect(renderer.isKnownLocale('ru-UA')).toBe(false);
    });

    it('registers a locale once, however often it is asked', () => {
      expect(renderer.isKnownLocale('pl-PL')).toBe(true);
      expect(renderer.isKnownLocale('pl-PL')).toBe(true);
    });
  });
});
