import { describe, expect, it } from 'vitest';
import { CitationLinker } from '@macro-cite/citation-linker';

const hrefOf = (id: string): string => `bibliography.html#cite-${id}`;
const link = (id: string, text: string): string => `<a href="${hrefOf(id)}" class="xref page">${text}</a>`;

describe('CitationLinker', () => {
  it('links the whole citation of a single source', () => {
    const linker = new CitationLinker(hrefOf, () => {
      throw new Error('a single source needs no separate rendering');
    });
    expect(linker.link('(Aa, 2017)', [{ id: 'Aa2017' }])).toBe(link('Aa2017', '(Aa, 2017)'));
  });

  it('links each source of a group inside the brackets', () => {
    const single: Record<string, string> = { Aa2017: '(Aa, 2017)', Bb2018: '(Bb &#38; Cc, 2018)' };
    const linker = new CitationLinker(hrefOf, ({ id }) => single[id] ?? '');
    expect(linker.link('(Aa, 2017; Bb &#38; Cc, 2018)', [{ id: 'Aa2017' }, { id: 'Bb2018' }])).toBe(
      `(${link('Aa2017', 'Aa, 2017')}; ${link('Bb2018', 'Bb &#38; Cc, 2018')})`,
    );
  });

  it('links the locator together with its source', () => {
    const single: Record<string, string> = { Aa2017: '(Aa, 2017, p. 1)', Bb2018: '(Bb, 2018)' };
    const linker = new CitationLinker(hrefOf, ({ id }) => single[id] ?? '');
    expect(linker.link('(Aa, 2017, p. 1; Bb, 2018)', [{ id: 'Aa2017' }, { id: 'Bb2018' }])).toBe(
      `(${link('Aa2017', 'Aa, 2017, p. 1')}; ${link('Bb2018', 'Bb, 2018')})`,
    );
  });

  it('links the whole citation to the first source if a source cannot be found in it', () => {
    const linker = new CitationLinker(hrefOf, () => '(something else)');
    expect(linker.link('(Aa, 2017; Bb, 2018)', [{ id: 'Aa2017' }, { id: 'Bb2018' }])).toBe(link('Aa2017', '(Aa, 2017; Bb, 2018)'));
  });

  it('links the sources in the order of the citation, also if two sources look alike', () => {
    const linker = new CitationLinker(hrefOf, () => '(Cc, 2020)');
    expect(linker.link('(Cc, 2020; Cc, 2020)', [{ id: 'one' }, { id: 'two' }])).toBe(`(${link('one', 'Cc, 2020')}; ${link('two', 'Cc, 2020')})`);
  });

  it('escapes the reference in the link', () => {
    const linker = new CitationLinker(
      () => 'page.html#cite-a"b',
      () => '',
    );
    const linked = linker.link('(A, 2000)', [{ id: 'a"b' }]);
    expect(linked).toContain('#cite-a&#34;b" class="xref page">(A, 2000)</a>');
    expect(linked).not.toContain('a"b');
  });

  it('returns the citation unchanged if there are no sources', () => {
    expect(new CitationLinker(hrefOf, () => '').link('()', [])).toBe('()');
  });
});
