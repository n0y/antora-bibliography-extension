import { type CitationItem, CslLocators, type Locator } from '@bibliography/citation-item';
import { CiteGroupGuard } from './cite-group-guard';

export interface ParsedCitation {
  /** The sources of the citation, in the order of the text. A group has several. */
  items: CitationItem[];
  /** What could not be read. The citation is rendered without it. */
  problems: string[];
}

/**
 * Reads the text between the brackets of `cite:[...]`.
 *
 * `Aa2017`, `Aa2017, page=42` and groups: `Aa2017]+[Bb2018, chapter=3` (the text between the first `[` and the last
 * `]` of `cite:[Aa2017]+[Bb2018, chapter=3]`).
 */
export abstract class CitationParser {
  /**
   * The separator between the sources of a group: `]+[`. Asciidoctor may have replaced the plus sign by its entity,
   * and the group guard replaces it by a control character (see `CiteGroupGuard`).
   */
  static readonly SEPARATOR_RX = new RegExp(String.raw`\]\s*(?:\+|&#43;|${CiteGroupGuard.SEPARATOR})\s*\[`);

  static parse(content: string): ParsedCitation {
    const items: CitationItem[] = [];
    const problems: string[] = [];
    for (const member of content.split(CitationParser.SEPARATOR_RX)) {
      const [identifier = '', ...additions] = member.split(',').map((part) => part.trim());
      if (identifier === '') {
        problems.push(`Empty source in citation 'cite:[${content}]'`);
        continue;
      }
      const locator = CitationParser.#locatorOf(identifier, additions, problems);
      items.push(locator ? { id: identifier, locator } : { id: identifier });
    }
    return { items, problems };
  }

  /** The first usable locator. Every addition that is not usable, and every further locator, is a problem. */
  static #locatorOf(identifier: string, additions: string[], problems: string[]): Locator | undefined {
    let locator: Locator | undefined;
    for (const addition of additions) {
      const match = /^([\w-]+)\s*=\s*(.+)$/.exec(addition);
      if (!match) {
        problems.push(`Cannot read '${addition}' in the citation of '${identifier}', expected <locator>=<value>`);
        continue;
      }
      const [, label, value] = match;
      if (!CslLocators.isSupported(label)) {
        problems.push(`Unsupported locator '${label}' in the citation of '${identifier}', supported are ${CslLocators.LABELS.join(', ')}`);
      } else if (locator) {
        problems.push(`Only one locator per source is supported, ignoring '${label}' in the citation of '${identifier}'`);
      } else {
        locator = { label, value: value.trim() };
      }
    }
    return locator;
  }
}
