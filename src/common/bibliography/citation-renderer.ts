import Cite, { type Bibliography } from 'citation-js';
import { HtmlText } from '@helpers/html-text';
import type { CitationItem } from './citation-item';
import { BibliographySorter } from './bibliography-sorter';

export interface RenderOptions {
  /** Name of a citation style that citation-js provides, for example `apa`. */
  style: string;
  /** Language of the citation, for example `en-US`. */
  locale: string;
}

/** What the Asciidoctor extension needs from a renderer. */
export interface CitationRendering {
  /** Whether the locale is known. citation-js itself silently falls back to en-US for an unknown locale. */
  isKnownLocale(locale: string): boolean;
  /** Whether the style is known. citation-js throws for an unknown style. */
  isKnownStyle(style: string): boolean;
  /** Renders one citation (all items together) as HTML. Throws if an identifier or the style is unknown. */
  render(bibliography: Bibliography, items: CitationItem[], options: RenderOptions): string;
  /** Renders all entries of the bibliography, sorted by author, as a definition list: the citation, then the reference. */
  renderBibliography(bibliography: Bibliography, options: RenderOptions): string;
}

/** The only place that calls citation-js to format. */
export class CitationRenderer implements CitationRendering {
  static readonly DEFAULT_STYLE = 'apa';
  static readonly DEFAULT_LOCALE = 'en-US';

  /** The id of the element of an entry in the rendered bibliography. A citation links to it (anchor). */
  static anchorOf(identifier: string): string {
    return `cite-${identifier}`;
  }

  isKnownLocale(locale: string): boolean {
    return Cite.plugins.config.get('@csl').locales.has(locale);
  }

  isKnownStyle(style: string): boolean {
    return Cite.plugins.config.get('@csl').styles.has(style);
  }

  render(bibliography: Bibliography, items: CitationItem[], { style, locale }: RenderOptions): string {
    const entry = items.map(({ id, locator }) => (locator ? { id, label: locator.label, locator: locator.value } : { id }));
    return bibliography.format('citation', { format: 'html', template: style, lang: locale, entry });
  }

  renderBibliography(bibliography: Bibliography, options: RenderOptions): string {
    const { style, locale } = options;
    const entry = BibliographySorter.sortedIds(bibliography.data);
    if (entry.length === 0) return '';
    const entries = bibliography.format('bibliography', { format: 'html', template: style, lang: locale, entry, asEntryArray: true });
    const html = entries
      .map(([id, entryHtml]) => {
        const anchor = HtmlText.escape(CitationRenderer.anchorOf(id));
        const citation = this.render(bibliography, [{ id }], options);
        return `<dt id="${anchor}">${citation}</dt>\n${CitationRenderer.#asDefinition(entryHtml)}`;
      })
      .join('\n');
    return `<dl class="csl-bib-body">\n${html}\n</dl>`;
  }

  /** The entry of citation-js is a `<div>` around the reference. It becomes the `<dd>` of the definition list. */
  static #asDefinition(entryHtml: string): string {
    const html = entryHtml.trim();
    const end = html.lastIndexOf('</div>');
    if (!html.startsWith('<div ') || end < 0) return `<dd>${html}</dd>`;
    return `<dd ${html.slice('<div '.length, end)}</dd>`;
  }
}
