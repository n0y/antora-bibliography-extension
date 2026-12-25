import { describe, expect, it } from 'vitest';
import { BibliographySorter } from '@bibliography/bibliography-sorter';

const entry = (id: string, family: string | undefined, year: number, title = 'Title', given = 'X') => ({
  id,
  ...(family && { author: [{ family, given }] }),
  title,
  issued: { 'date-parts': [[year]] },
});

describe('BibliographySorter (AE6: alphabetical by author)', () => {
  it('sorts by the family name of the first author', () => {
    expect(BibliographySorter.sortedIds([entry('c', 'Cc', 2000), entry('a', 'Aa', 2000), entry('b', 'Bb', 2000)])).toEqual(['a', 'b', 'c']);
  });

  it('ignores case', () => {
    expect(BibliographySorter.sortedIds([entry('b', 'bb', 2000), entry('a', 'Aa', 2000), entry('c', 'CC', 2000)])).toEqual(['a', 'b', 'c']);
  });

  it('sorts accented letters next to their base letters', () => {
    expect(BibliographySorter.sortedIds([entry('z', 'Zeuwts', 2000), entry('o', 'Östberg', 2000), entry('p', 'Pinder', 2000)])).toEqual(['o', 'p', 'z']);
  });

  it('sorts the same author by given name, then year, then title', () => {
    const sorted = BibliographySorter.sortedIds([
      entry('late', 'Aa', 2020, 'T', 'Anna'),
      entry('beta', 'Aa', 2010, 'B', 'Anna'),
      entry('alpha', 'Aa', 2010, 'A', 'Anna'),
      entry('berta', 'Aa', 1999, 'T', 'Berta'),
    ]);
    expect(sorted).toEqual(['alpha', 'beta', 'late', 'berta']);
  });

  it('uses the title for an entry without author', () => {
    expect(BibliographySorter.sortedIds([entry('z', 'Zz', 2000), entry('t', undefined, 2000, 'Handbook'), entry('a', 'Aa', 2000)])).toEqual(['a', 't', 'z']);
  });

  it('uses a literal (organization) name as author', () => {
    const organization = { id: 'org', author: [{ literal: 'World Health Organization' }], title: 'T', issued: { 'date-parts': [[2000]] } };
    expect(BibliographySorter.sortedIds([entry('z', 'Zz', 2000), organization, entry('a', 'Aa', 2000)])).toEqual(['a', 'org', 'z']);
  });

  it('does not change the entries it is given', () => {
    const entries = [entry('b', 'Bb', 2000), entry('a', 'Aa', 2000)];
    BibliographySorter.sortedIds(entries);
    expect(entries.map(({ id }) => id)).toEqual(['b', 'a']);
  });
});
