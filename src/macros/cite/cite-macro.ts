import type { BibliographyCatalog } from '@bibliography/bibliography-catalog';
import type { CitationItem } from '@bibliography/citation-item';
import type { CitationRendering } from '@bibliography/citation-renderer';
import { HtmlText } from '@helpers/html-text';
import type { PageStates } from '@page/page-states';
import type { SettingsResolver } from '@page/settings-resolver';
import type { AsciidoctorNode, AsciidoctorRegistry, InlineMacroDsl } from '@typings/antora-types';
import { CiteGroupGuard } from './cite-group-guard';
import { CitationParser } from './citation-parser';

export interface CiteMacroOptions {
  /** The component version of the page that is converted. */
  component: string;
  version: string;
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

  static #placeholder(identifier: string): string {
    return `<span class="cite-unknown">[${HtmlText.escape(identifier)}?]</span>`;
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
    const { component, version, catalog, renderer, pages, settings } = this.#options;
    const document = parent.getDocument();
    const { items, problems } = CitationParser.parse(content);
    for (const problem of problems) pages.warnOnce(document, problem);

    const bibliography = catalog.get(component, version);
    if (!bibliography) {
      pages.warnOnce(document, `Cannot render cite:[${content}]: there is no bibliography for this component`);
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
    const rendered = known.length > 0 ? [renderer.render(bibliography, known, settings.resolve(document))] : [];
    return dsl.createInline(parent, 'quoted', [...rendered, ...placeholders].join(' '));
  }
}
