/**
 * Scoped Asciidoctor extension (`asciidoc.extensions` in the playbook). Registers `cite:[]` and `bibliography::[]`.
 *
 * Antora only accepts the exported `register` function if its source starts with `function ...(registry`. A method
 * shorthand such as `register(registry, context)` is skipped with a warning, and the first parameter must be named
 * `registry`. The function therefore only creates the class that does the work.
 */
import { type BibliographyCatalog, sharedCatalog } from '@bibliography/bibliography-catalog';
import { CitationRenderer, type CitationRendering } from '@bibliography/citation-renderer';
import { BibliographyPageResolver } from '@page/bibliography-page-resolver';
import { PageStates } from '@page/page-states';
import { SettingsResolver } from '@page/settings-resolver';
import { BibliographyMacro } from '@macro-bibliography/bibliography-macro';
import { CiteGroupGuard } from '@macro-cite/cite-group-guard';
import { CiteMacro } from '@macro-cite/cite-macro';
import type { AsciidoctorExtensionContext, AsciidoctorRegistry, ContentCatalog } from '@typings/antora-types';

export interface CitationExtensionOptions {
  /** The component version of the page that is converted. */
  component: string;
  version: string;
  /** The module of the page. Default: ROOT. */
  module?: string;
  /** The URL that the page is published at. Citations link relative to it. */
  pageUrl?: string;
  /** The content catalog of Antora, to find the bibliography page. */
  contentCatalog?: ContentCatalog;
  /** The attributes of the component (`asciidoc.attributes` of `antora.yml` merged with the playbook). */
  componentAttributes?: Record<string, unknown>;
  catalog?: BibliographyCatalog;
  renderer?: CitationRendering;
}

/** The processors of one page conversion. Antora creates one per page. */
export class CitationExtension {
  readonly #pages = new PageStates();
  readonly #guard = new CiteGroupGuard();
  readonly #cite: CiteMacro;
  readonly #bibliography: BibliographyMacro;

  constructor({
    component,
    version,
    module = 'ROOT',
    pageUrl,
    contentCatalog,
    componentAttributes,
    catalog = sharedCatalog,
    renderer = new CitationRenderer(),
  }: CitationExtensionOptions) {
    const pages = this.#pages;
    const settings = new SettingsResolver({
      componentAttributes,
      module,
      renderer,
      pages,
      bibliographyPages: new BibliographyPageResolver(contentCatalog, component, version),
    });
    this.#cite = new CiteMacro({ component, version, pageUrl, catalog, renderer, pages, settings });
    this.#bibliography = new BibliographyMacro({ component, version, catalog, renderer, pages, settings });
  }

  register(registry: AsciidoctorRegistry): void {
    const pages = this.#pages;
    registry.preprocessor(function () {
      this.process((document, reader) => pages.readHeader(document, reader));
    });
    this.#guard.register(registry);
    this.#cite.register(registry);
    this.#bibliography.register(registry);
  }
}

export function register(registry: AsciidoctorRegistry, context: AsciidoctorExtensionContext): void {
  const { component, version, module } = context.file.src;
  new CitationExtension({
    component,
    version,
    module,
    pageUrl: context.file.pub?.url,
    contentCatalog: context.contentCatalog,
    componentAttributes: context.config.attributes,
  }).register(registry);
}
