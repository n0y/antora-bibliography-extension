import type { Bibliography } from 'citation-js';
import { AttributeValue } from '@helpers/attribute-value';
import { FilePaths } from '@helpers/file-paths';
import type { PageStates } from '@page/page-states';
import type { AsciidoctorNode } from '@typings/antora-types';
import type { BibliographyCatalog } from './bibliography-catalog';

export interface BibliographySelectorOptions {
  /** The component version of the page that is converted. */
  component: string;
  version: string;
  /** The attributes of the component (`asciidoc.attributes` of `antora.yml` merged with the playbook). */
  componentAttributes: Record<string, unknown> | undefined;
  catalog: BibliographyCatalog;
  pages: PageStates;
}

/** The bibliography that a macro uses, and whether it is the one of the component or one that the page names. */
export interface SelectedBibliography {
  bibliography?: Bibliography;
  source: 'page' | 'component';
}

/**
 * Chooses the bibliography for the document at the position of a macro. Asciidoctor decides which value of
 * `bibliography-database` the document has there (hard and soft set, attribute entries in the body). If the value
 * differs from the one of the component, the page names its own file, relative to the component.
 */
export class BibliographySelector {
  readonly #options: BibliographySelectorOptions;

  constructor(options: BibliographySelectorOptions) {
    this.#options = options;
  }

  static #sameFile(a: string | undefined, b: string | undefined): boolean {
    return a !== undefined && b !== undefined && FilePaths.normalize(a) === FilePaths.normalize(b);
  }

  /**
   * The bibliography for the document. A file of the page that does not exist or cannot be parsed is reported once per
   * page, and no bibliography is returned. A missing bibliography of the component is left to the caller to report.
   */
  select(document: AsciidoctorNode): SelectedBibliography {
    const { component, version, componentAttributes, catalog, pages } = this.#options;
    const database = AttributeValue.text(document.getAttribute('bibliography-database'));
    const ofComponent = AttributeValue.text(componentAttributes?.['bibliography-database']);
    if (database === undefined || BibliographySelector.#sameFile(database, ofComponent)) {
      return { bibliography: catalog.get(component, version), source: 'component' };
    }
    try {
      const bibliography = catalog.getFile(component, version, database);
      if (!bibliography) {
        pages.warnOnce(document, `bibliography-database '${database}' of this page not found`);
      }
      return { bibliography, source: 'page' };
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      pages.warnOnce(document, `bibliography-database '${database}' of this page cannot be parsed: ${reason}`);
      return { source: 'page' };
    }
  }
}
