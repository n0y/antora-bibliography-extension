import Cite, { type Bibliography } from 'citation-js';
import { FilePaths } from '@helpers/file-paths';

/**
 * The bibliographies of every component version. Filled in `contentAggregated`, read when a page is converted.
 *
 * Each component version has its bibliography (`bibliography-database` of the component), which is parsed at once.
 * The other BibTeX files of the component are kept as text, because a page can name one of them. They are parsed the
 * first time a page asks for them.
 */
export class BibliographyCatalog {
  readonly #bibliographies = new Map<string, Bibliography>();
  readonly #files = new Map<string, string>();
  readonly #parsedFiles = new Map<string, Bibliography>();

  /** Parses BibTeX into a bibliography. Throws if the text cannot be parsed. */
  static parse(bibtex: string): Bibliography {
    return new Cite(bibtex);
  }

  static #keyOf(component: string, version: string): string {
    return `${component}@${version}`;
  }

  static #fileKeyOf(component: string, version: string, path: string): string {
    return `${BibliographyCatalog.#keyOf(component, version)}:${FilePaths.normalize(path)}`;
  }

  /** Parses the BibTeX and stores it as the bibliography of the component version. Throws if it cannot be parsed. */
  set(component: string, version: string, bibtex: string): void {
    this.#bibliographies.set(BibliographyCatalog.#keyOf(component, version), BibliographyCatalog.parse(bibtex));
  }

  /** The bibliography of the component version. */
  get(component: string, version: string): Bibliography | undefined {
    return this.#bibliographies.get(BibliographyCatalog.#keyOf(component, version));
  }

  /** Keeps a BibTeX file of the component version, by its path relative to the component. */
  addFile(component: string, version: string, path: string, bibtex: string): void {
    this.#files.set(BibliographyCatalog.#fileKeyOf(component, version, path), bibtex);
  }

  /**
   * The bibliography in a BibTeX file of the component version, by its path relative to the component.
   *
   * @returns undefined if the component version has no such file
   * @throws Error if the file cannot be parsed
   */
  getFile(component: string, version: string, path: string): Bibliography | undefined {
    const key = BibliographyCatalog.#fileKeyOf(component, version, path);
    const parsed = this.#parsedFiles.get(key);
    if (parsed) {
      return parsed;
    }
    const bibtex = this.#files.get(key);
    if (bibtex === undefined) {
      return undefined;
    }
    const bibliography = BibliographyCatalog.parse(bibtex);
    this.#parsedFiles.set(key, bibliography);
    return bibliography;
  }

  clear(): void {
    this.#bibliographies.clear();
    this.#files.clear();
    this.#parsedFiles.clear();
  }
}

/**
 * The catalog that the Antora extension fills and the Asciidoctor extension reads.
 *
 * Antora loads the two extensions separately, but both are loaded from this package, so they share this module and
 * with it this instance. The classes take the catalog as a constructor argument, so tests can use their own.
 */
export const sharedCatalog = new BibliographyCatalog();
