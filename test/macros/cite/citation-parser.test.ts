import { describe, expect, it } from 'vitest';
import { CitationParser } from '@macro-cite/citation-parser';

/** The attributes as Asciidoctor.js passes them to the macro: the positional ones in `$positional`, then the named ones. */
const attributes = (positional: string[], named: Record<string, string> = {}): Record<string, unknown> => ({ ...named, $positional: positional });

describe('CitationParser: single citation (AE1)', () => {
  it('reads one identifier', () => {
    expect(CitationParser.parse(attributes(['Aa2017']))).toEqual({ item: { id: 'Aa2017' }, problems: [] });
  });

  it('trims whitespace around the identifier', () => {
    expect(CitationParser.parse(attributes(['  Aa2017 '])).item).toEqual({ id: 'Aa2017' });
  });

  it('reports an empty citation', () => {
    const { item, problems } = CitationParser.parse({});
    expect(item).toBeUndefined();
    expect(problems).toHaveLength(1);
  });

  it('reports a citation with only a locator as empty', () => {
    const { item, problems } = CitationParser.parse(attributes([], { page: '42' }));
    expect(item).toBeUndefined();
    expect(problems).toHaveLength(1);
  });
});

describe('CitationParser: locators (AE2)', () => {
  it('reads a locator from a named attribute', () => {
    expect(CitationParser.parse(attributes(['Aa2017'], { page: '42' }))).toEqual({
      item: { id: 'Aa2017', locator: { label: 'page', value: '42' } },
      problems: [],
    });
  });

  it.each(['book', 'chapter', 'part', 'page', 'line'])('supports the locator %s', (label) => {
    expect(CitationParser.parse(attributes(['Aa2017'], { [label]: '3' })).item).toEqual({ id: 'Aa2017', locator: { label, value: '3' } });
  });

  it.each(['column', 'figure', 'folio', 'issue', 'note', 'opus', 'paragraph', 'section', 'sub-verbo', 'verse', 'volume'])(
    'passes the CSL locator %s on',
    (label) => {
      expect(CitationParser.parse(attributes(['Aa2017'], { [label]: '3' })).item?.locator).toEqual({ label, value: '3' });
    },
  );

  it('trims the value', () => {
    expect(CitationParser.parse(attributes(['Aa2017'], { page: ' 42 ' })).item?.locator).toEqual({ label: 'page', value: '42' });
  });

  it('reports an unsupported locator and keeps the citation without it', () => {
    const { item, problems } = CitationParser.parse(attributes(['Aa2017'], { chapterr: '3' }));
    expect(item).toEqual({ id: 'Aa2017' });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('chapterr');
  });

  it('reports an empty value and keeps the citation without it', () => {
    const { item, problems } = CitationParser.parse(attributes(['Aa2017'], { page: '' }));
    expect(item).toEqual({ id: 'Aa2017' });
    expect(problems[0]).toContain('page');
  });

  it('reports a further positional attribute, which is not <locator>=<value>, and keeps the citation without it', () => {
    const { item, problems } = CitationParser.parse(attributes(['Aa2017', '42']));
    expect(item).toEqual({ id: 'Aa2017' });
    expect(problems[0]).toContain('42');
  });

  it('uses the first locator and reports further locators', () => {
    const { item, problems } = CitationParser.parse(attributes(['Aa2017'], { page: '42', chapter: '3' }));
    expect(item).toEqual({ id: 'Aa2017', locator: { label: 'page', value: '42' } });
    expect(problems[0]).toContain('chapter');
  });
});
