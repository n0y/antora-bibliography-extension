import { AttributeValue } from '@helpers/attribute-value';
import { FilePaths } from '@helpers/file-paths';
import type { AntoraLogger, ContentBucket } from '@typings/antora-types';
import type { BibliographyCatalog } from './bibliography-catalog';

/** Antora attributes as they come from `antora.yml` or the playbook. */
export type Attributes = Record<string, unknown>;

/**
 * Reads the bibliography of every component version from the aggregated content files into the catalog, and keeps the
 * other BibTeX files of the component, which a page can name.
 */
export class BibliographyLoader {
  static readonly DEFAULT_DATABASE = 'bibliography.bib';

  /** The files that a page can name as its bibliography. */
  static readonly #BIBTEX_RX = /\.(?:bib|bibtex)$/i;

  readonly #catalog: BibliographyCatalog;
  readonly #logger: AntoraLogger;

  constructor(catalog: BibliographyCatalog, logger: AntoraLogger) {
    this.#catalog = catalog;
    this.#logger = logger;
  }

  /**
   * The path of the bibliography file, relative to the Antora repository.
   * The attribute of the component wins over the attribute of the playbook. The default is `bibliography.bib`.
   */
  static databasePathOf(componentAttributes: Attributes | undefined, playbookAttributes: Attributes | undefined): string {
    const configured =
      AttributeValue.text(componentAttributes?.['bibliography-database']) ?? AttributeValue.text(playbookAttributes?.['bibliography-database']);
    return configured === undefined ? BibliographyLoader.DEFAULT_DATABASE : FilePaths.normalize(configured);
  }

  load(contentAggregate: ContentBucket[], playbookAttributes: Attributes | undefined): void {
    for (const bucket of contentAggregate) {
      for (const file of bucket.files) {
        if (BibliographyLoader.#BIBTEX_RX.test(file.path)) {
          this.#catalog.addFile(bucket.name, bucket.version, file.path, file.contents.toString('utf8'));
        }
      }
      const database = BibliographyLoader.databasePathOf(bucket.asciidoc?.attributes, playbookAttributes);
      const description = `component ${bucket.name}${bucket.version ? ` version ${bucket.version}` : ''}`;
      const file = bucket.files.find((candidate) => FilePaths.normalize(candidate.path) === database);
      if (!file) {
        this.#logger.warn(`Bibliography file ${database} not found in ${description}`);
        continue;
      }
      try {
        this.#catalog.set(bucket.name, bucket.version, file.contents.toString('utf8'));
      } catch (error) {
        this.#logger.warn(`Bibliography file ${database} of ${description} cannot be read: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }
}
