/* oxlint-disable oxc/no-this-in-exported-function -- Antora calls `register` with the extension context as `this`. */
/**
 * Antora extension entry point (listed under `antora.extensions` in the playbook).
 *
 * - `playbookBuilt`: adds the Asciidoctor extension (`cite:[]`, `bibliography::[]`) to `asciidoc.extensions`.
 * - `contentAggregated`: reads the bibliography file of every component version from the aggregated files.
 */
import type { AntoraExtensionContext, AntoraLogger } from '@typings/antora-types';
import { type BibliographyCatalog, sharedCatalog } from '@bibliography/bibliography-catalog';
import { BibliographyLoader } from '@bibliography/bibliography-loader';
import { FilePaths } from '@helpers/file-paths';
import { BibliographyPageChecker } from '@page/bibliography-page-checker';

export interface BibliographyExtensionConfig {
  [option: string]: unknown;
}

export class BibliographyAntoraExtension {
  /** The name of the package in order to give the Antora logger a useful name. */
  static readonly PACKAGE_NAME = 'antora-bibliography-extension';

  /** The compiled Asciidoctor extension next to this file. Antora loads it by this absolute path (`require`). */
  static readonly #ASCIIDOCTOR_EXTENSION_PATH = `${__dirname}/asciidoctor-extension.js`;

  readonly #context: AntoraExtensionContext;
  readonly #catalog: BibliographyCatalog;
  readonly #logger: AntoraLogger;

  /** @throws Error if the configuration contains an option that the extension does not know. */
  constructor(context: AntoraExtensionContext, config: BibliographyExtensionConfig = {}, catalog: BibliographyCatalog = sharedCatalog) {
    const unknownOptions = Object.keys(config);
    if (unknownOptions.length > 0) {
      throw new Error(
        `Unrecognized option${unknownOptions.length > 1 ? 's' : ''} specified for ${BibliographyAntoraExtension.PACKAGE_NAME}: ${unknownOptions.join(', ')}`,
      );
    }
    this.#context = context;
    this.#catalog = catalog;
    this.#logger = context.getLogger(BibliographyAntoraExtension.PACKAGE_NAME);
  }

  /** Subscribes to the Antora events. */
  activate(): void {
    const loader = new BibliographyLoader(this.#catalog, this.#logger);
    const pageChecker = new BibliographyPageChecker(this.#logger);
    const extensionPath = FilePaths.normalize(BibliographyAntoraExtension.#ASCIIDOCTOR_EXTENSION_PATH);

    this.#context.on('playbookBuilt', ({ playbook }) => {
      const asciidoc = (playbook.asciidoc ??= {});
      const extensions = (asciidoc.extensions ??= []);
      if (!extensions.some((extension) => FilePaths.normalize(extension) === extensionPath)) {
        extensions.push(BibliographyAntoraExtension.#ASCIIDOCTOR_EXTENSION_PATH);
      }
    });

    this.#context.on('contentAggregated', ({ playbook, contentAggregate }) => {
      loader.load(contentAggregate, playbook.asciidoc?.attributes);
    });

    this.#context.on('contentClassified', ({ contentCatalog }) => {
      pageChecker.check(contentCatalog);
    });
  }
}

export function register(this: AntoraExtensionContext, { config = {} }: { config?: BibliographyExtensionConfig } = {}): void {
  new BibliographyAntoraExtension(this, config).activate();
}
