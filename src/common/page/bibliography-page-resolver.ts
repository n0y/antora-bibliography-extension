import type { ContentCatalog } from '@typings/antora-types';

/** Finds the page that a `bibliography-page` setting names in the content catalog of Antora. */
export class BibliographyPageResolver {
  readonly #contentCatalog: ContentCatalog | undefined;
  readonly #component: string;
  readonly #version: string;

  /**
   * @param contentCatalog - undefined if Antora gives none (then no page is found)
   * @param component - the component of the page that is converted, for a resource ID without component
   * @param version - the version of that component
   */
  constructor(contentCatalog: ContentCatalog | undefined, component: string, version: string) {
    this.#contentCatalog = contentCatalog;
    this.#component = component;
    this.#version = version;
  }

  /**
   * The URL of the page that the resource ID resolves to, or undefined if there is no such page or the resource ID is
   * not valid. A resource ID without module is resolved in `module`, one without component in the component of the page.
   */
  urlOf(reference: string, module: string): string | undefined {
    try {
      return this.#contentCatalog?.resolvePage(reference, { component: this.#component, version: this.#version, module })?.pub?.url;
    } catch {
      // Antora throws for a resource ID with invalid syntax. It is reported like a page that does not exist.
      return undefined;
    }
  }
}
