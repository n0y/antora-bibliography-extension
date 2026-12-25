import type { Entry } from 'citation-js';

/** Sorts the entries of a bibliography alphabetically by author. */
export abstract class BibliographySorter {
  static readonly #COLLATOR = new Intl.Collator('und', { sensitivity: 'base', numeric: true });

  /** The name that an entry is sorted by: the family name of the first author, or the organization, or the title. */
  static #authorOf(entry: Entry): string {
    const author = entry.author?.[0];
    return author?.family ?? author?.literal ?? entry.title ?? entry.id;
  }

  static #givenNameOf(entry: Entry): string {
    return entry.author?.[0]?.given ?? '';
  }

  static #yearOf(entry: Entry): number {
    return entry.issued?.['date-parts']?.[0]?.[0] ?? 0;
  }

  static #compare(a: Entry, b: Entry): number {
    const collator = BibliographySorter.#COLLATOR;
    return (
      collator.compare(BibliographySorter.#authorOf(a), BibliographySorter.#authorOf(b)) ||
      collator.compare(BibliographySorter.#givenNameOf(a), BibliographySorter.#givenNameOf(b)) ||
      BibliographySorter.#yearOf(a) - BibliographySorter.#yearOf(b) ||
      collator.compare(a.title ?? '', b.title ?? '') ||
      collator.compare(a.id, b.id)
    );
  }

  /** The identifiers of the entries, sorted by author, then given name, year and title. The entries are not changed. */
  static sortedIds(entries: readonly Entry[]): string[] {
    return entries.toSorted((a, b) => BibliographySorter.#compare(a, b)).map(({ id }) => id);
  }
}
