import { AttributeValue } from '@helpers/attribute-value';
import type { AntoraLogger, ContentCatalog } from '@typings/antora-types';
import { BibliographyPageResolver } from './bibliography-page-resolver';

/**
 * Checks once for the whole build that the bibliography page of every component version exists, so that a missing page is
 * reported once and not on every page that cites.
 */
export class BibliographyPageChecker {
  readonly #logger: AntoraLogger;

  constructor(logger: AntoraLogger) {
    this.#logger = logger;
  }

  /** Warns for every component version whose `bibliography-page` (a resource ID in the module ROOT) does not exist. */
  check(contentCatalog: ContentCatalog): void {
    for (const { name, versions } of contentCatalog.getComponents()) {
      for (const { version, asciidoc } of versions) {
        const reference = AttributeValue.text(asciidoc?.attributes?.['bibliography-page']);
        if (!reference) {
          continue;
        }
        if (!new BibliographyPageResolver(contentCatalog, name, version).urlOf(reference, 'ROOT')) {
          this.#logger.warn(`Bibliography page '${reference}' of component ${name}${version ? ` version ${version}` : ''} not found`);
        }
      }
    }
  }
}
