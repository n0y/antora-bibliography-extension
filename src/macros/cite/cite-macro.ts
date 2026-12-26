import type { Bibliography } from 'citation-js';
import type { BibliographyCatalog } from '@bibliography/bibliography-catalog';
import type { CitationItem } from '@bibliography/citation-item';
import { CitationRenderer, type CitationRendering } from '@bibliography/citation-renderer';
import { HtmlText } from '@helpers/html-text';
import { PubUrls } from '@helpers/pub-urls';
import type { PageStates } from '@page/page-states';
import type { SettingsResolver } from '@page/settings-resolver';
import type { AsciidoctorNode, AsciidoctorRegistry, InlineMacroDsl } from '@typings/antora-types';
import { CitationParser } from './citation-parser';

export interface CiteMacroOptions {
  /** The component version of the page that is converted. */
  component: string;
  version: string;
  /** The URL that the page is published at. Citations link relative to it. Undefined if Antora does not give it. */
  pageUrl: string | undefined;
  catalog: BibliographyCatalog;
  renderer: CitationRendering;
  pages: PageStates;
  settings: SettingsResolver;
}

/** The inline macro `cite:[<identifier>]`, optionally with a locator. A citation names exactly one source. */
export class CiteMacro {
  /**
   * `cite:[<attributes>]`. Asciidoctor parses the attributes (identifier and locator). The empty group stands for the
   * target (`cite:target[...]`), which is not supported. A custom pattern is needed, because the short format of
   * Asciidoctor.js only accepts content without whitespace.
   */
  static readonly #CITE_RX = /\\?cite:()\[([^\]]*)\]/;

  /** A BibTeX key: no whitespace, comma, equals sign, brackets, braces, quotes, hash, percent, tilde or backslash. */
  static readonly #IDENTIFIER_RX = /^[^\s,=[\]{}"'#%~\\()]+$/;

  readonly #options: CiteMacroOptions;

  constructor(options: CiteMacroOptions) {
    this.#options = options;
  }

  /**
   * The placeholder for a source that cannot be rendered. The identifier is not escaped here: Asciidoctor has escaped the
   * special characters in the text of the page before the macro runs.
   */
  static #placeholder(identifier: string): string {
    return `<span class="cite-unknown">[${identifier}?]</span>`;
  }

  register(registry: AsciidoctorRegistry): void {
    const render = (dsl: InlineMacroDsl, parent: AsciidoctorNode, attributes: Record<string, unknown>) => this.#render(dsl, parent, attributes);
    registry.inlineMacro('cite', function () {
      this.match(CiteMacro.#CITE_RX);
      this.process((parent, _target, attributes) => render(this, parent, attributes));
    });
  }

  #render(dsl: InlineMacroDsl, parent: AsciidoctorNode, attributes: Record<string, unknown>): unknown {
    const { component, version, catalog, pages } = this.#options;
    const document = parent.getDocument();
    const { item, problems } = CitationParser.parse(attributes);
    for (const problem of problems) pages.warnOnce(document, problem);
    if (!item) return dsl.createInline(parent, 'quoted', CiteMacro.#placeholder(''));

    const bibliography = catalog.get(component, version);
    if (!bibliography) {
      pages.warnOnce(document, `Cannot render citations: there is no bibliography for component ${component}`);
      return dsl.createInline(parent, 'quoted', CiteMacro.#placeholder(item.id));
    }
    if (!CiteMacro.#IDENTIFIER_RX.test(item.id) || !bibliography.data.some((entry) => entry.id === item.id)) {
      pages.warnOnce(document, `Unknown citation identifier '${item.id}'`);
      return dsl.createInline(parent, 'quoted', CiteMacro.#placeholder(item.id));
    }
    return dsl.createInline(parent, 'quoted', this.#renderKnown(document, bibliography, item));
  }

  /** The citation of a source that exists in the bibliography, as a link to its entry if there is a bibliography page. */
  #renderKnown(document: AsciidoctorNode, bibliography: Bibliography, item: CitationItem): string {
    const { renderer, settings, pageUrl } = this.#options;
    const resolved = settings.resolve(document);
    const citation = renderer.render(bibliography, item, resolved);
    const target = resolved.bibliographyPageUrl;
    if (target === undefined) return citation;
    const href = `${PubUrls.relative(pageUrl, target)}#${CitationRenderer.anchorOf(item.id)}`;
    return `<a href="${HtmlText.escapeAttribute(href)}" class="xref page">${citation}</a>`;
  }
}
