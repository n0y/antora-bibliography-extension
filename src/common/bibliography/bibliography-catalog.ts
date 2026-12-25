import Cite, {type Bibliography} from "citation-js";

/** The parsed bibliography of every component version. Filled in `contentAggregated`, read when a page is converted. */
export class BibliographyCatalog {
    readonly #bibliographies = new Map<string, Bibliography>();

    /** Parses BibTeX into a bibliography. Throws if the text cannot be parsed. */
    static parse(bibtex: string): Bibliography {
        return new Cite(bibtex);
    }

    static #keyOf(component: string, version: string): string {
        return `${component}@${version}`;
    }

    /** Parses the BibTeX and stores it for the component version. Throws if the text cannot be parsed. */
    set(component: string, version: string, bibtex: string): void {
        this.#bibliographies.set(BibliographyCatalog.#keyOf(component, version), BibliographyCatalog.parse(bibtex));
    }

    get(component: string, version: string): Bibliography | undefined {
        return this.#bibliographies.get(BibliographyCatalog.#keyOf(component, version));
    }

    clear(): void {
        this.#bibliographies.clear();
    }
}

/**
 * The catalog that the Antora extension fills and the Asciidoctor extension reads.
 *
 * Antora loads the two extensions separately, but both are loaded from this package, so they share this module and
 * with it this instance. The classes take the catalog as a constructor argument, so tests can use their own.
 */
export const sharedCatalog = new BibliographyCatalog();
