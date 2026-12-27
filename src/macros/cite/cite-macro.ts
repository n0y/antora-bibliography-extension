import type { Bibliography } from 'citation-js';
import type { BibliographySelector } from '@bibliography/bibliography-selector';
import type { CitationItem } from '@bibliography/citation-item';
import { CitationRenderer, type CitationRendering } from '@bibliography/citation-renderer';
import { HtmlText } from '@helpers/html-text';
import { PubUrls } from '@helpers/pub-urls';
import type { PageStates } from '@page/page-states';
import type { SettingsResolver } from '@page/settings-resolver';
import type { AsciidoctorNode, AsciidoctorRegistry, InlineMacroDsl } from '@typings/antora-types';
import { CitationParser } from './citation-parser';

export interface CiteMacroOptions {
  /** The component of the page that is converted. */
  component: string;
  /** The URL that the page is published at. Citations link relative to it. Undefined if Antora does not give it. */
  pageUrl: string | undefined;
  bibliographies: BibliographySelector;
  renderer: CitationRendering;
  pages: PageStates;
  settings: SettingsResolver;
}

/** The inline macro `cite:[<identifier>]`, optionally with a locator. A citation names exactly one source. */
export class CiteMacro {
  /**
   * `cite:[<attributes>]`. Asciidoctor parses the attributes (identifier and locator). Asciidoctor.js takes the target
   * from group 1 and the attributes from group 2, so the empty group stands for the target (`cite:target[...]`), which
   * is not supported. Named groups do not work in Asciidoctor.js. A custom pattern is needed, because the short format
   * of Asciidoctor.js only accepts content without whitespace.
   */
  static readonly #CITE_RX = /\\?cite:()\[([^\]]*)]/;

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
    const { component, bibliographies, pages } = this.#options;
    const document = parent.getDocument();
    const { item, problems } = CitationParser.parse(attributes);
    for (const problem of problems) {
      pages.warnOnce(document, problem);
    }
    if (!item) {
      return dsl.createInline(parent, 'quoted', CiteMacro.#placeholder(''));
    }

    const { bibliography, source } = bibliographies.select(document);
    if (!bibliography) {
      if (source === 'component') {
        pages.warnOnce(document, `Cannot render citations: there is no bibliography for component ${component}`);
      }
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
    if (target === undefined) {
      return citation;
    }
    const href = `${PubUrls.relative(pageUrl, target)}#${CitationRenderer.anchorOf(item.id)}`;
    return `<a href="${HtmlText.escapeAttribute(href)}" class="xref page">${citation}</a>`;
  }
}
