import { describe, expect, it } from 'vitest';
import { convert } from '@test/helpers';

describe('AE1: citation cite:[<identifier>]', () => {
  it('renders a citation inside a sentence', () => {
    const { html, warnings } = convert('= Page\n\nAs shown by cite:[Aa2017], this works.');
    expect(html).toContain('As shown by (Aa, 2017), this works.');
    expect(warnings).toEqual([]);
  });

  it('renders several citations in one paragraph', () => {
    const { html } = convert('= Page\n\nFirst cite:[Aa2017] and second cite:[Bb2018].');
    expect(html).toContain('First (Aa, 2017) and second (Bb &#38; Cc, 2018).');
  });

  it('accepts identifiers with underscores and hyphens', () => {
    const { html } = convert('= Page\n\ncite:[newell_motor_1991] and cite:[gabbett_game-based_2009]');
    expect(html).toContain('(Newell, 1991) and (Gabbett, 2009)');
  });

  it('trims whitespace around the identifier', () => {
    const { html } = convert('= Page\n\ncite:[ Aa2017 ]');
    expect(html).toContain('(Aa, 2017)');
  });

  it('renders a citation at the start of a line (as in the book partials)', () => {
    const { html } = convert('= Page\n\ncite:[Aa2017]\n');
    expect(html).toContain('<p>(Aa, 2017)</p>');
  });

  it('does not touch text without a citation', () => {
    const { html } = convert('= Page\n\nNothing to cite here.');
    expect(html).toContain('<p>Nothing to cite here.</p>');
  });

  it('does not render an escaped citation', () => {
    const { html } = convert('= Page\n\n\\cite:[Aa2017]');
    expect(html).toContain('cite:[Aa2017]');
    expect(html).not.toContain('(Aa, 2017)');
  });

  it('renders a visible placeholder and logs a warning for an unknown identifier instead of failing', () => {
    const { html, warnings } = convert('= Page\n\nSee cite:[Nope2020].');
    expect(html).toContain('Nope2020');
    expect(html).not.toContain('(Nope2020');
    expect(warnings.some((warning) => warning.includes('Nope2020'))).toBe(true);
  });
});

describe('AE2: citation with a locator cite:[<identifier>, <locator>=<value>]', () => {
  it('renders a page locator', () => {
    const { html, warnings } = convert('= Page\n\nSee cite:[Aa2017, page=42].');
    expect(html).toContain('See (Aa, 2017, p. 42).');
    expect(warnings).toEqual([]);
  });

  it.each([
    ['chapter', 'Chapter 3'],
    ['book', 'Book 3'],
    ['part', 'Part 3'],
    ['line', 'Line 3'],
  ])('renders the locator %s', (label, rendered) => {
    const { html } = convert(`= Page\n\ncite:[Aa2017, ${label}=3]`);
    expect(html).toContain(`(Aa, 2017, ${rendered})`);
  });

  it('renders the locator in the language of the locale', () => {
    const { html } = convert('= Page\n\ncite:[Aa2017, page=42]', { attributes: { 'bibliography-locale': 'de-DE' } });
    expect(html).toContain('(Aa, 2017, S. 42)');
  });

  it('renders a range as a locator', () => {
    const { html } = convert('= Page\n\ncite:[Aa2017, page=12-15]');
    expect(html).toContain('(Aa, 2017, pp. 12–15)');
  });

  it('accepts spaces around the comma and the equals sign', () => {
    const { html } = convert('= Page\n\ncite:[Aa2017 ,  page = 42 ]');
    expect(html).toContain('(Aa, 2017, p. 42)');
  });

  it('passes the identifier and the locator to the renderer', () => {
    const { renderedItems } = convert('= Page\n\ncite:[Aa2017, page=42]');
    expect(renderedItems).toEqual([[{ id: 'Aa2017', locator: { label: 'page', value: '42' } }]]);
  });

  it('warns about an unsupported locator and renders the citation without it', () => {
    const { html, warnings } = convert('= Page\n\ncite:[Aa2017, chapterr=3]');
    expect(html).toContain('(Aa, 2017)');
    expect(warnings.some((warning) => warning.includes('chapterr'))).toBe(true);
  });

  it('warns about an addition that is not a locator and renders the citation without it', () => {
    const { html, warnings } = convert('= Page\n\ncite:[Aa2017, 42]');
    expect(html).toContain('(Aa, 2017)');
    expect(warnings).toHaveLength(1);
  });
});

describe('AE3: citation groups cite:[<ref1>]+[<ref2>]+...+[<refN>]', () => {
  it('renders two sources as one citation', () => {
    const { html, warnings } = convert('= Page\n\nSee cite:[Aa2017]+[Bb2018].');
    expect(html).toContain('See (Aa, 2017; Bb &#38; Cc, 2018).');
    expect(warnings).toEqual([]);
  });

  it('renders three sources as one citation', () => {
    const { html } = convert('= Page\n\ncite:[Aa2017]+[Bb2018]+[Dd2019]');
    expect(html).toContain('<p>(Aa, 2017; Bb &#38; Cc, 2018; Dd et al., 2019)</p>');
  });

  it('renders each source with its own locator', () => {
    const { html } = convert('= Page\n\ncite:[Aa2017, page=1]+[Bb2018, chapter=3]+[Dd2019]');
    expect(html).toContain('(Aa, 2017, p. 1; Bb &#38; Cc, 2018, Chapter 3; Dd et al., 2019)');
  });

  it('renders the group with one call of the renderer', () => {
    const { renderedItems } = convert('= Page\n\ncite:[Aa2017]+[Bb2018]');
    expect(renderedItems).toEqual([[{ id: 'Aa2017' }, { id: 'Bb2018' }]]);
  });

  it('renders several groups with three or more sources in one paragraph (Asciidoctor would pair the plus signs)', () => {
    const { html, warnings } = convert(
      '= Page\n\nFirst cite:[Aa2017]+[Bb2018]+[Dd2019]+[newell_motor_1991] then cite:[Aa2017]+[Bb2018]+[Dd2019]+[newell_motor_1991] and cite:[Aa2017]+[Bb2018].',
    );
    const group = '(Aa, 2017; Bb &#38; Cc, 2018; Dd et al., 2019; Newell, 1991)';
    expect(html).toContain(`First ${group} then ${group} and (Aa, 2017; Bb &#38; Cc, 2018).`);
    expect(warnings).toEqual([]);
  });

  it('renders a group next to a hard line break', () => {
    const { html } = convert('= Page\n\nA group cite:[Aa2017]+[Bb2018] and a break +\nin the same paragraph cite:[Dd2019]+[Aa2017].');
    expect(html).toContain('A group (Aa, 2017; Bb &#38; Cc, 2018) and a break<br>');
    expect(html).toContain('in the same paragraph (Aa, 2017; Dd et al., 2019).');
  });

  it('renders a group in a list item, a table cell and an admonition', () => {
    const source = [
      '= Page',
      '',
      '* item cite:[Aa2017]+[Bb2018]+[Dd2019] end',
      '',
      '|===',
      '|cell cite:[Aa2017]+[Bb2018]+[Dd2019]',
      '|===',
      '',
      'NOTE: note cite:[Aa2017]+[Bb2018]+[Dd2019]',
    ].join('\n');
    const { html } = convert(source);
    expect(html.match(/\(Aa, 2017; Bb &#38; Cc, 2018; Dd et al\., 2019\)/g)).toHaveLength(3);
  });

  it('renders a group with two sources in a section title, where the group guard does not reach', () => {
    const { html } = convert('= Page\n\n== Title cite:[Aa2017]+[Bb2018]\n\nText.');
    expect(html).toContain('Title (Aa, 2017; Bb &#38; Cc, 2018)');
  });

  it('does not change a group in a listing block', () => {
    const { html } = convert('= Page\n\n----\ncite:[Aa2017]+[Bb2018]+[Dd2019]\n----');
    expect(html).toContain('cite:[Aa2017]+[Bb2018]+[Dd2019]');
    expect(html).not.toContain('Dd et al.');
  });

  it('does not render an escaped group', () => {
    const { html } = convert('= Page\n\n\\cite:[Aa2017]+[Bb2018]+[Dd2019]');
    expect(html).toContain('cite:[Aa2017]+[Bb2018]+[Dd2019]');
    expect(html).not.toContain('Dd et al.');
  });

  it('renders the known sources of a group and a placeholder for an unknown one', () => {
    const { html, warnings } = convert('= Page\n\ncite:[Aa2017]+[Nope2020]+[Bb2018]');
    expect(html).toContain('(Aa, 2017; Bb &#38; Cc, 2018) <span class="cite-unknown">[Nope2020?]</span>');
    expect(warnings.some((warning) => warning.includes('Nope2020'))).toBe(true);
  });
});

describe('AE5: APA is the default style', () => {
  it('formats authors and year in APA (two authors joined with an ampersand)', () => {
    const { html } = convert('= Page\n\ncite:[Bb2018]');
    expect(html).toContain('(Bb &#38; Cc, 2018)');
  });

  it('abbreviates three authors with et al. in APA', () => {
    const { html } = convert('= Page\n\ncite:[Dd2019]');
    expect(html).toContain('(Dd et al., 2019)');
  });

  it('passes apa and the default locale to the renderer', () => {
    const { renderOptions } = convert('= Page\n\ncite:[Aa2017]');
    expect(renderOptions).toEqual([{ style: 'apa', locale: 'en-US' }]);
  });
});

describe('AE10: bibliography-locale', () => {
  it('uses en-US without configuration', () => {
    expect(convert('= Page\n\ncite:[Aa2017]').renderOptions[0]).toMatchObject({ locale: 'en-US' });
  });

  it('uses the locale from the component attributes (antora.yml)', () => {
    const { renderOptions, warnings } = convert('= Page\n\ncite:[Aa2017]', { attributes: { 'bibliography-locale': 'de-DE' } });
    expect(renderOptions[0]).toMatchObject({ locale: 'de-DE' });
    expect(warnings).toEqual([]);
  });

  it('lets the page header override the component locale without a soft-set marker', () => {
    const { renderOptions } = convert('= Page\n:bibliography-locale: fr-FR\n\ncite:[Aa2017]', { attributes: { 'bibliography-locale': 'de-DE' } });
    expect(renderOptions[0]).toMatchObject({ locale: 'fr-FR' });
  });

  it('applies a locale set only in the page header', () => {
    expect(convert('= Page\n:bibliography-locale: de-DE\n\ncite:[Aa2017]').renderOptions[0]).toMatchObject({ locale: 'de-DE' });
  });

  it('ignores a locale attribute that appears after the page header', () => {
    expect(convert('= Page\n\n:bibliography-locale: de-DE\n\ncite:[Aa2017]').renderOptions[0]).toMatchObject({ locale: 'en-US' });
  });

  it('warns once about an unknown locale and falls back to en-US', () => {
    const { html, warnings, renderOptions } = convert('= Page\n\ncite:[Aa2017] and cite:[Bb2018]', { attributes: { 'bibliography-locale': 'xx-XX' } });
    expect(html).toContain('(Aa, 2017)');
    expect(warnings.filter((warning) => warning.includes('xx-XX'))).toHaveLength(1);
    expect(renderOptions.map(({ locale }) => locale)).toEqual(['en-US', 'en-US']);
  });
});

describe('AE8: bibliography-style', () => {
  it('uses the style from the component attributes (antora.yml)', () => {
    const { html, renderOptions, warnings } = convert('= Page\n\ncite:[Bb2018]', { attributes: { 'bibliography-style': 'harvard1' } });
    expect(renderOptions[0]).toMatchObject({ style: 'harvard1' });
    expect(html).toContain('(Bb and Cc, 2018)');
    expect(warnings).toEqual([]);
  });

  it('lets the page header override the style of the component without a soft-set marker', () => {
    const { html, renderOptions } = convert('= Page\n:bibliography-style: vancouver\n\ncite:[Bb2018]', { attributes: { 'bibliography-style': 'harvard1' } });
    expect(renderOptions[0]).toMatchObject({ style: 'vancouver' });
    expect(html).toContain('<p>(1)</p>');
  });

  it('applies a style set only in the page header', () => {
    const { html } = convert('= Page\n:bibliography-style: harvard1\n\ncite:[Bb2018]');
    expect(html).toContain('(Bb and Cc, 2018)');
  });

  it('ignores the soft-set marker @ at the end of the value', () => {
    expect(convert('= Page\n\ncite:[Aa2017]', { attributes: { 'bibliography-style': 'harvard1@' } }).renderOptions[0]).toMatchObject({ style: 'harvard1' });
  });

  it('ignores a style attribute that appears after the page header', () => {
    expect(convert('= Page\n\n:bibliography-style: harvard1\n\ncite:[Aa2017]').renderOptions[0]).toMatchObject({ style: 'apa' });
  });

  it('uses the style in the bibliography as well', () => {
    const { html, bibliographyOptions } = convert('= Page\n:bibliography-style: harvard1\n\nbibliography::[]');
    expect(bibliographyOptions[0]).toMatchObject({ style: 'harvard1' });
    expect(html).toContain('<dt id="cite-Bb2018">(Bb and Cc, 2018)</dt>');
  });

  it('warns once about an unknown style and uses apa instead', () => {
    const { html, warnings, renderOptions } = convert('= Page\n\ncite:[Aa2017] and cite:[Bb2018]', { attributes: { 'bibliography-style': 'no-such-style' } });
    expect(html).toContain('(Aa, 2017) and (Bb &#38; Cc, 2018)');
    expect(warnings.filter((warning) => warning.includes('no-such-style'))).toHaveLength(1);
    expect(renderOptions.map(({ style }) => style)).toEqual(['apa', 'apa']);
  });
});

const link = (id: string, text: string, href = 'bibliography.html'): string => `<a href="${href}#cite-${id}" class="xref page">${text}</a>`;

describe('AE9: bibliography-page links every citation to its entry', () => {
  const pages = { 'test:ROOT:bibliography.adoc': '/test/1.0/bibliography.html' };
  const attributes = { 'bibliography-page': 'bibliography.adoc' };

  it('links the citation to the entry on the bibliography page', () => {
    const { html, warnings } = convert('= Page\n\nSee cite:[Aa2017].', { attributes, pages });
    expect(html).toContain(`See ${link('Aa2017', '(Aa, 2017)')}.`);
    expect(warnings).toEqual([]);
  });

  it('does not link without the attribute', () => {
    const { html } = convert('= Page\n\nSee cite:[Aa2017].', { pages });
    expect(html).toContain('See (Aa, 2017).');
    expect(html).not.toContain('<a ');
  });

  it('links with a relative path from a page in another directory', () => {
    const { html } = convert('= Page\n\ncite:[Aa2017]', { attributes, pages, pageUrl: '/test/1.0/guide/chapter/page.html' });
    expect(html).toContain(link('Aa2017', '(Aa, 2017)', '../../bibliography.html'));
  });

  it('links to the entry on the same page with the fragment only', () => {
    const { html } = convert('= Bibliography\n\ncite:[Aa2017]', { attributes, pages, pageUrl: '/test/1.0/bibliography.html' });
    expect(html).toContain(link('Aa2017', '(Aa, 2017)', ''));
    expect(html).toContain('<a href="#cite-Aa2017"');
  });

  it('links a citation with a locator', () => {
    const { html } = convert('= Page\n\ncite:[Aa2017, page=42]', { attributes, pages });
    expect(html).toContain(link('Aa2017', '(Aa, 2017, p. 42)'));
  });

  it('links each source of a group to its own entry', () => {
    const { html } = convert('= Page\n\ncite:[Aa2017]+[Bb2018, chapter=3]+[Dd2019]', { attributes, pages });
    expect(html).toContain(`(${link('Aa2017', 'Aa, 2017')}; ${link('Bb2018', 'Bb &#38; Cc, 2018, Chapter 3')}; ${link('Dd2019', 'Dd et al., 2019')})`);
  });

  it('lets the page header set the bibliography page', () => {
    const { html } = convert('= Page\n:bibliography-page: other.adoc\n\ncite:[Aa2017]', {
      attributes,
      pages: { ...pages, 'test:ROOT:other.adoc': '/test/1.0/other.html' },
    });
    expect(html).toContain(link('Aa2017', '(Aa, 2017)', 'other.html'));
  });

  it('resolves the page of the component in the module ROOT, the page of the header in the module of the page', () => {
    const inGuide = { 'test:guide:other.adoc': '/test/1.0/guide/other.html' };
    const fromComponent = convert('= Page\n\ncite:[Aa2017]', { attributes, pages, module: 'guide', pageUrl: '/test/1.0/guide/page.html' });
    expect(fromComponent.html).toContain(link('Aa2017', '(Aa, 2017)', '../bibliography.html'));

    const fromHeader = convert('= Page\n:bibliography-page: other.adoc\n\ncite:[Aa2017]', {
      attributes,
      pages: { ...pages, ...inGuide },
      module: 'guide',
      pageUrl: '/test/1.0/guide/page.html',
    });
    expect(fromHeader.html).toContain(link('Aa2017', '(Aa, 2017)', 'other.html'));
  });

  it('accepts a module and a component in the resource ID', () => {
    const named = {
      'test:guide:bibliography.adoc': '/test/1.0/guide/bibliography.html',
      'other:ROOT:bibliography.adoc': '/other/1.0/bibliography.html',
    };
    const module = convert('= Page\n\ncite:[Aa2017]', { attributes: { 'bibliography-page': 'guide:bibliography.adoc' }, pages: named });
    expect(module.html).toContain(link('Aa2017', '(Aa, 2017)', 'guide/bibliography.html'));

    const component = convert('= Page\n\ncite:[Aa2017]', { attributes: { 'bibliography-page': 'other:ROOT:bibliography.adoc' }, pages: named });
    expect(component.html).toContain(link('Aa2017', '(Aa, 2017)', '../../other/1.0/bibliography.html'));
  });

  it('warns once about a bibliography page in the page header that does not exist and does not link', () => {
    const { html, warnings } = convert('= Page\n:bibliography-page: missing.adoc\n\ncite:[Aa2017] and cite:[Bb2018]', { attributes, pages });
    expect(html).toContain('(Aa, 2017) and (Bb &#38; Cc, 2018)');
    expect(html).not.toContain('<a ');
    expect(warnings.filter((warning) => warning.includes('missing.adoc'))).toHaveLength(1);
  });

  it('does not warn per page about a bibliography page of the component that does not exist (the build warns once)', () => {
    const { html, warnings } = convert('= Page\n\ncite:[Aa2017]', { attributes: { 'bibliography-page': 'missing.adoc' } });
    expect(html).toContain('(Aa, 2017)');
    expect(html).not.toContain('<a ');
    expect(warnings).toEqual([]);
  });

  it('does not link an unknown identifier', () => {
    const { html } = convert('= Page\n\ncite:[Nope2020]', { attributes, pages });
    expect(html).toContain('<span class="cite-unknown">[Nope2020?]</span>');
    expect(html).not.toContain('<a ');
  });

  it('links the known sources of a group and not the placeholder', () => {
    const { html } = convert('= Page\n\ncite:[Aa2017]+[Nope2020]', { attributes, pages });
    expect(html).toContain(`${link('Aa2017', '(Aa, 2017)')} <span class="cite-unknown">[Nope2020?]</span>`);
  });

  it('does not render the group source by source if no link is needed', () => {
    const { renderedItems } = convert('= Page\n\ncite:[Aa2017]+[Bb2018]', { pages });
    expect(renderedItems).toEqual([[{ id: 'Aa2017' }, { id: 'Bb2018' }]]);
  });
});

describe('AE12: unknown identifier', () => {
  it('renders a visible placeholder and logs a warning that names the identifier', () => {
    const { html, warnings } = convert('= Page\n\nSee cite:[Nope2020].');
    expect(html).toContain('See <span class="cite-unknown">[Nope2020?]</span>.');
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('Nope2020');
  });

  it('warns once per identifier and page, however often it is cited', () => {
    const { warnings } = convert('= Page\n\ncite:[Nope2020] and cite:[Nope2020] and cite:[Other2021]');
    expect(warnings.filter((warning) => warning.includes('Nope2020'))).toHaveLength(1);
    expect(warnings.filter((warning) => warning.includes('Other2021'))).toHaveLength(1);
  });

  it('keeps the known sources of a group and adds a placeholder for each unknown one', () => {
    const { html, warnings } = convert('= Page\n\ncite:[Aa2017]+[Nope2020]+[Bb2018]+[Other2021]');
    expect(html).toContain('(Aa, 2017; Bb &#38; Cc, 2018) <span class="cite-unknown">[Nope2020?]</span> <span class="cite-unknown">[Other2021?]</span>');
    expect(warnings).toHaveLength(2);
  });

  it('renders a placeholder for each source of a group when all are unknown, without calling the renderer', () => {
    const { html, renderedItems } = convert('= Page\n\ncite:[One]+[Two]');
    expect(html).toContain('<span class="cite-unknown">[One?]</span> <span class="cite-unknown">[Two?]</span>');
    expect(renderedItems).toEqual([]);
  });

  it('shows special characters of the identifier escaped once (Asciidoctor has escaped them already)', () => {
    const { html } = convert('= Page\n\ncite:[<b>&x]');
    expect(html).toContain('<span class="cite-unknown">[&lt;b&gt;&amp;x?]</span>');
  });

  it('does not accept an identifier with characters that BibTeX does not allow in a key', () => {
    const { html, warnings } = convert('= Page\n\ncite:[Aa 2017]');
    expect(html).toContain('[Aa 2017?]');
    expect(warnings).toHaveLength(1);
  });

  it('is an error of the page, not of the build: the other citations are rendered', () => {
    const { html } = convert('= Page\n\ncite:[Nope2020] then cite:[Aa2017]');
    expect(html).toContain('<span class="cite-unknown">[Nope2020?]</span> then (Aa, 2017)');
  });
});

describe('AE13: locales from @manuscripts/csl-locales', () => {
  it('renders with uk-UA from the attributes of the component without a warning', () => {
    const { html, warnings, renderOptions } = convert('= Page\n\ncite:[Aa2017, page=4]', { attributes: { 'bibliography-locale': 'uk-UA' } });
    expect(html).toContain('(Aa, 2017, с. 4)');
    expect(renderOptions[0]).toMatchObject({ locale: 'uk-UA' });
    expect(warnings).toEqual([]);
  });

  it('uses the language of the locale: the conjunction of authors is і in uk-UA and и in ru-RU', () => {
    const attributes = { 'bibliography-style': 'harvard1' };
    expect(convert('= Page\n:bibliography-locale: uk-UA\n\ncite:[Bb2018]', { attributes }).html).toContain('(Bb і Cc, 2018)');
    expect(convert('= Page\n:bibliography-locale: ru-RU\n\ncite:[Bb2018]', { attributes }).html).toContain('(Bb и Cc, 2018)');
  });

  it('uses the locale in the bibliography as well', () => {
    const { html, warnings } = convert('= Page\n:bibliography-locale: uk-UA\n:bibliography-style: harvard1\n\nbibliography::[]');
    expect(html).toContain('<dt id="cite-Bb2018">(Bb і Cc, 2018)</dt>');
    expect(warnings).toEqual([]);
  });

  it('still warns about a code that CSL does not have, such as ru-UA, and uses en-US', () => {
    const { html, warnings } = convert('= Page\n\ncite:[Aa2017, page=4]', { attributes: { 'bibliography-locale': 'ru-UA' } });
    expect(html).toContain('(Aa, 2017, p. 4)');
    expect(warnings.filter((warning) => warning.includes('ru-UA'))).toHaveLength(1);
  });
});

describe('AE11: a component without bibliography', () => {
  it('warns once per page and renders a placeholder for each citation', () => {
    const { html, warnings } = convert('= Page\n\ncite:[Aa2017] and cite:[Bb2018]', { bibliography: null });
    expect(html).toContain('<span class="cite-unknown">[Aa2017?]</span> and <span class="cite-unknown">[Bb2018?]</span>');
    expect(warnings.filter((warning) => warning.includes('no bibliography'))).toHaveLength(1);
  });
});
