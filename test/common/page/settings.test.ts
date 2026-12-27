import { describe, expect, it } from 'vitest';
import { Settings } from '@page/settings';

/** The attributes of the document, as Asciidoctor has them when a macro runs. */
const document = (attributes: Record<string, unknown> = {}) => ({ getAttribute: (name: string): unknown => attributes[name] });

describe('Settings.resolve', () => {
  it('uses apa, en-US and no bibliography page without configuration', () => {
    const settings = Settings.resolve(document(), undefined, 'ROOT');
    expect(settings.style).toBe('apa');
    expect(settings.locale).toBe('en-US');
    expect(settings.bibliographyPage).toBeUndefined();
  });

  it('takes style and locale from the attributes of the document', () => {
    const settings = Settings.resolve(document({ 'bibliography-style': 'harvard1', 'bibliography-locale': 'de-DE' }), undefined, 'ROOT');
    expect(settings).toMatchObject({ style: 'harvard1', locale: 'de-DE' });
  });

  it('ignores values that are not a non-empty string', () => {
    const settings = Settings.resolve(document({ 'bibliography-style': ' ', 'bibliography-locale': false }), undefined, 'ROOT');
    expect(settings).toMatchObject({ style: 'apa', locale: 'en-US' });
  });

  it('resolves the bibliography page of the component in the module ROOT, whatever the module of the page', () => {
    const attributes = { 'bibliography-page': 'bibliography.adoc' };
    const settings = Settings.resolve(document(attributes), attributes, 'guide');
    expect(settings.bibliographyPage).toEqual({ reference: 'bibliography.adoc', module: 'ROOT', source: 'component' });
  });

  it('treats a soft-set bibliography page of the component that the page does not change as the one of the component', () => {
    const settings = Settings.resolve(document({ 'bibliography-page': 'bibliography.adoc' }), { 'bibliography-page': 'bibliography.adoc@' }, 'guide');
    expect(settings.bibliographyPage).toEqual({ reference: 'bibliography.adoc', module: 'ROOT', source: 'component' });
  });

  it('resolves a bibliography page that the page sets in the module of the page', () => {
    const settings = Settings.resolve(document({ 'bibliography-page': 'other.adoc' }), { 'bibliography-page': 'bibliography.adoc@' }, 'guide');
    expect(settings.bibliographyPage).toEqual({ reference: 'other.adoc', module: 'guide', source: 'page' });
  });

  it('keeps the other settings when one is replaced', () => {
    const attributes = { 'bibliography-style': 'harvard1', 'bibliography-page': 'b.adoc' };
    const settings = Settings.resolve(document(attributes), attributes, 'ROOT');
    expect(settings.withLocale('de-DE')).toMatchObject({ style: 'harvard1', locale: 'de-DE', bibliographyPage: { reference: 'b.adoc' } });
    expect(settings.withStyle('apa')).toMatchObject({ style: 'apa', locale: 'en-US', bibliographyPage: { reference: 'b.adoc' } });
    expect(settings.withBibliographyPageUrl('/c/v/b.html').bibliographyPageUrl).toBe('/c/v/b.html');
  });
});
