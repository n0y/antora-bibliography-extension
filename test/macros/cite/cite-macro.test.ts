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
