import type { CitationItem } from '@bibliography/citation-item';
import { HtmlText } from '@helpers/html-text';

/**
 * Turns a rendered citation into links to the entries of the bibliography.
 *
 * A citation of one source is one link. A group is rendered by the style as one text, `(Aa, 2017; Bb, 2018)`, and every
 * source gets its own link inside the brackets: `(<a>Aa, 2017</a>; <a>Bb, 2018</a>)`. To find the text of a source in the
 * group, the linker renders each source alone and looks for it in the group. If a source cannot be found, for example
 * because a numeric style merges the sources into `[1-3]`, the whole citation links to the first source.
 */
export class CitationLinker {
  readonly #hrefOf: (identifier: string) => string;
  readonly #renderOf: (item: CitationItem) => string;

  /**
   * @param hrefOf - the link to the entry of the bibliography with this identifier
   * @param renderOf - the citation of one source alone, as the renderer returns it
   */
  constructor(hrefOf: (identifier: string) => string, renderOf: (item: CitationItem) => string) {
    this.#hrefOf = hrefOf;
    this.#renderOf = renderOf;
  }

  /** The text of a citation without the brackets around it: `(Aa, 2017)` becomes `Aa, 2017`. */
  static #withoutBrackets(citation: string): string {
    const pair = [
      ['(', ')'],
      ['[', ']'],
    ].find(([open, close]) => citation.startsWith(open) && citation.endsWith(close));
    return pair ? citation.slice(1, -1) : citation;
  }

  link(citation: string, items: CitationItem[]): string {
    const [first, ...others] = items;
    if (!first) return citation;
    if (others.length === 0) return this.#anchor(first.id, citation);

    let linked = '';
    let position = 0;
    for (const item of items) {
      const text = CitationLinker.#withoutBrackets(this.#renderOf(item));
      const index = text === '' ? -1 : citation.indexOf(text, position);
      if (index < 0) return this.#anchor(first.id, citation);
      linked += citation.slice(position, index) + this.#anchor(item.id, text);
      position = index + text.length;
    }
    return linked + citation.slice(position);
  }

  #anchor(identifier: string, text: string): string {
    return `<a href="${HtmlText.escapeAttribute(this.#hrefOf(identifier))}" class="xref page">${text}</a>`;
  }
}
