import { describe, expect, it } from 'vitest';
import { CitationParser } from '@macro-cite/citation-parser';

describe('CitationParser: single citation (AE1)', () => {
  it('reads one identifier', () => {
    expect(CitationParser.parse('Aa2017')).toEqual({ items: [{ id: 'Aa2017' }], problems: [] });
  });

  it('trims whitespace around the identifier', () => {
    expect(CitationParser.parse('  Aa2017 ').items).toEqual([{ id: 'Aa2017' }]);
  });
});

describe('CitationParser: locators (AE2)', () => {
  it('reads a locator as <locator>=<value>', () => {
    expect(CitationParser.parse('Aa2017, page=42')).toEqual({
      items: [{ id: 'Aa2017', locator: { label: 'page', value: '42' } }],
      problems: [],
    });
  });

  it.each(['book', 'chapter', 'part', 'page', 'line'])('supports the locator %s', (label) => {
    expect(CitationParser.parse(`Aa2017, ${label}=3`).items).toEqual([{ id: 'Aa2017', locator: { label, value: '3' } }]);
  });

  it.each(['column', 'figure', 'folio', 'issue', 'note', 'opus', 'paragraph', 'section', 'sub-verbo', 'verse', 'volume'])(
    'passes the CSL locator %s on',
    (label) => {
      expect(CitationParser.parse(`Aa2017, ${label}=3`).items[0]?.locator).toEqual({ label, value: '3' });
    },
  );

  it('accepts spaces around the equals sign and the comma', () => {
    expect(CitationParser.parse('Aa2017 ,  page = 42 ').items).toEqual([{ id: 'Aa2017', locator: { label: 'page', value: '42' } }]);
  });

  it('keeps a range as the value', () => {
    expect(CitationParser.parse('Aa2017, page=12-15').items[0]?.locator).toEqual({ label: 'page', value: '12-15' });
  });

  it('reports an unsupported locator and keeps the citation without it', () => {
    const { items, problems } = CitationParser.parse('Aa2017, chapterr=3');
    expect(items).toEqual([{ id: 'Aa2017' }]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('chapterr');
  });

  it('reports an addition that is not <locator>=<value> and keeps the citation without it', () => {
    const { items, problems } = CitationParser.parse('Aa2017, 42');
    expect(items).toEqual([{ id: 'Aa2017' }]);
    expect(problems[0]).toContain('42');
  });

  it('uses the first locator and reports further locators', () => {
    const { items, problems } = CitationParser.parse('Aa2017, page=42, chapter=3');
    expect(items).toEqual([{ id: 'Aa2017', locator: { label: 'page', value: '42' } }]);
    expect(problems[0]).toContain('chapter');
  });
});

describe('CitationParser: citation groups (AE3)', () => {
  it('splits a group at ]+[', () => {
    expect(CitationParser.parse('Aa2017]+[Bb2018').items).toEqual([{ id: 'Aa2017' }, { id: 'Bb2018' }]);
  });

  it('splits a group at the marker that protects it from Asciidoctor', () => {
    expect(CitationParser.parse('Aa2017]\u0001[Bb2018]\u0001[Dd2019').items.map(({ id }) => id)).toEqual(['Aa2017', 'Bb2018', 'Dd2019']);
  });

  it('splits a group at the entity that Asciidoctor writes for +', () => {
    expect(CitationParser.parse('Aa2017]&#43;[Bb2018').items.map(({ id }) => id)).toEqual(['Aa2017', 'Bb2018']);
  });

  it('reads a locator for each member of a group', () => {
    expect(CitationParser.parse('Aa2017, page=1]+[Bb2018]+[Dd2019, chapter=3').items).toEqual([
      { id: 'Aa2017', locator: { label: 'page', value: '1' } },
      { id: 'Bb2018' },
      { id: 'Dd2019', locator: { label: 'chapter', value: '3' } },
    ]);
  });

  it('reports an empty member of a group', () => {
    const { items, problems } = CitationParser.parse('Aa2017]+[');
    expect(items).toEqual([{ id: 'Aa2017' }]);
    expect(problems).toHaveLength(1);
  });
});
