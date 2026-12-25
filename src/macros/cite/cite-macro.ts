import type { BibliographyCatalog } from '@bibliography/bibliography-catalog';
import type { CitationItem } from '@bibliography/citation-item';
import { CitationRenderer, type CitationRendering } from '@bibliography/citation-renderer';
import { PubUrls } from '@helpers/pub-urls';
import type { PageStates } from '@page/page-states';
import type { SettingsResolver } from '@page/settings-resolver';
import type { AsciidoctorNode, AsciidoctorRegistry, InlineMacroDsl } from '@typings/antora-types';
import { CiteGroupGuard } from './cite-group-guard';
import { CitationLinker } from './citation-linker';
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

/** The inline macro `cite:[<identifier>]`, with a locator and as a group of sources. */
export class CiteMacro {
  /**
   * `cite:[<content>]`, where the content is one source or a group of sources separated by `]+[`. The separator is a
   * plus sign, its entity (Asciidoctor replaces a plus sign by the entity in some places) or the control character of
   * the group guard. The empty group stands for the target (`cite:target[...]`), which is not supported.
   */
  static readonly #CITE_RX = new RegExp(String.raw`\\?cite:()\[([^\]]*(?:\](?:\+|&#43;|${CiteGroupGuard.SEPARATOR})\[[^\]]*)*)\]`);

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
    const render = (dsl: InlineMacroDsl, parent: AsciidoctorNode, content: string) => this.#render(dsl, parent, content);
    registry.inlineMacro('cite', function () {
      this.match(CiteMacro.#CITE_RX);
      this.parseContentAs('text');
      this.process((parent, _target, attributes) => render(this, parent, attributes.text ?? ''));
    });
  }

  #render(dsl: InlineMacroDsl, parent: AsciidoctorNode, content: string): unknown {
    const { component, version, catalog, pages } = this.#options;
    const document = parent.getDocument();
    const { items, problems } = CitationParser.parse(content);
    for (const problem of problems) pages.warnOnce(document, problem);

    const bibliography = catalog.get(component, version);
    if (!bibliography) {
      pages.warnOnce(document, `Cannot render citations: there is no bibliography for component ${component}`);
      return dsl.createInline(parent, 'quoted', items.map(({ id }) => CiteMacro.#placeholder(id)).join(' '));
    }

    const known: CitationItem[] = [];
    const placeholders: string[] = [];
    for (const item of items) {
      if (CiteMacro.#IDENTIFIER_RX.test(item.id) && bibliography.data.some((entry) => entry.id === item.id)) {
        known.push(item);
      } else {
        pages.warnOnce(document, `Unknown citation identifier '${item.id}'`);
        placeholders.push(CiteMacro.#placeholder(item.id));
      }
    }
    const rendered = known.length > 0 ? [this.#renderKnown(document, known)] : [];
    return dsl.createInline(parent, 'quoted', [...rendered, ...placeholders].join(' '));
  }

  /** The citation of sources that exist in the bibliography. A link to the bibliography page is added if there is one. */
  #renderKnown(document: AsciidoctorNode, known: CitationItem[]): string {
    const { component, version, catalog, renderer, settings, pageUrl } = this.#options;
    const bibliography = catalog.get(component, version);
    if (!bibliography) return '';
    const resolved = settings.resolve(document);
    const citation = renderer.render(bibliography, known, resolved);
    const target = resolved.bibliographyPageUrl;
    if (target === undefined) return citation;
    const hrefOf = (identifier: string): string => `${PubUrls.relative(pageUrl, target)}#${CitationRenderer.anchorOf(identifier)}`;
    return new CitationLinker(hrefOf, (item) => renderer.render(bibliography, [item], resolved)).link(citation, known);
  }
}
