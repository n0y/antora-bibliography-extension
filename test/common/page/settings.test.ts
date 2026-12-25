import { describe, expect, it } from 'vitest';
import { PageHeader } from '@page/page-header';
import { Settings } from '@page/settings';

const header = (...lines: string[]): PageHeader => PageHeader.parse(lines);

describe('Settings.resolve', () => {
  it('uses apa, en-US and no bibliography page without configuration', () => {
    const settings = Settings.resolve(undefined, PageHeader.EMPTY, 'ROOT');
    expect(settings.style).toBe('apa');
    expect(settings.locale).toBe('en-US');
    expect(settings.bibliographyPage).toBeUndefined();
  });

  it('takes style and locale from the attributes of the component', () => {
    const settings = Settings.resolve({ 'bibliography-style': 'harvard1', 'bibliography-locale': 'de-DE' }, PageHeader.EMPTY, 'ROOT');
    expect(settings).toMatchObject({ style: 'harvard1', locale: 'de-DE' });
  });

  it('lets the page header win over the attributes of the component', () => {
    const settings = Settings.resolve(
      { 'bibliography-style': 'harvard1', 'bibliography-locale': 'de-DE' },
      header(':bibliography-style: vancouver', ':bibliography-locale: fr-FR'),
      'ROOT',
    );
    expect(settings).toMatchObject({ style: 'vancouver', locale: 'fr-FR' });
  });

  it('ignores the soft-set marker @ and values that are not a non-empty string', () => {
    const settings = Settings.resolve({ 'bibliography-style': 'harvard1@', 'bibliography-locale': false }, PageHeader.EMPTY, 'ROOT');
    expect(settings).toMatchObject({ style: 'harvard1', locale: 'en-US' });
  });

  it('resolves the bibliography page of the component in the module ROOT, whatever the module of the page', () => {
    const settings = Settings.resolve({ 'bibliography-page': 'bibliography.adoc' }, PageHeader.EMPTY, 'guide');
    expect(settings.bibliographyPage).toEqual({ reference: 'bibliography.adoc', module: 'ROOT', source: 'component' });
  });

  it('resolves the bibliography page of the page header in the module of the page', () => {
    const settings = Settings.resolve({ 'bibliography-page': 'bibliography.adoc' }, header(':bibliography-page: other.adoc'), 'guide');
    expect(settings.bibliographyPage).toEqual({ reference: 'other.adoc', module: 'guide', source: 'header' });
  });

  it('keeps the other settings when one is replaced', () => {
    const settings = Settings.resolve({ 'bibliography-style': 'harvard1', 'bibliography-page': 'b.adoc' }, PageHeader.EMPTY, 'ROOT');
    expect(settings.withLocale('de-DE')).toMatchObject({ style: 'harvard1', locale: 'de-DE', bibliographyPage: { reference: 'b.adoc' } });
    expect(settings.withStyle('apa')).toMatchObject({ style: 'apa', locale: 'en-US', bibliographyPage: { reference: 'b.adoc' } });
    expect(settings.withBibliographyPageUrl('/c/v/b.html').bibliographyPageUrl).toBe('/c/v/b.html');
  });
});
