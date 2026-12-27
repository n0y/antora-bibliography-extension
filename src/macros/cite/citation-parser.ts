import { type CitationItem, CslLocators, type Locator } from '@bibliography/citation-item';

export interface ParsedCitation {
  /** The source of the citation. Undefined if the citation has no identifier. */
  item: CitationItem | undefined;
  /** What could not be read. The citation is rendered without it. */
  problems: string[];
}

/**
 * Reads the attributes of `cite:[...]` as Asciidoctor parses them: the identifier is the first positional attribute
 * (`Aa2017`), and a locator is a named attribute (`page=42`, also quoted: `page="1, 3"`).
 */
export abstract class CitationParser {
  /** The key under which Asciidoctor.js passes the positional attributes of a macro. */
  static readonly #POSITIONAL = '$positional';

  static parse(attributes: Readonly<Record<string, unknown>>): ParsedCitation {
    const problems: string[] = [];
    const [identifier = '', ...others] = CitationParser.#positional(attributes);
    if (identifier === '') {
      problems.push('Empty citation: cite:[] needs the identifier of a source');
      return { item: undefined, problems };
    }
    for (const other of others) {
      problems.push(`Cannot read '${other}' in the citation of '${identifier}', expected <locator>=<value>`);
    }
    const locator = CitationParser.#locatorOf(identifier, attributes, problems);
    return { item: locator ? { id: identifier, locator } : { id: identifier }, problems };
  }

  static #positional(attributes: Readonly<Record<string, unknown>>): string[] {
    const positional = attributes[CitationParser.#POSITIONAL];
    return Array.isArray(positional) ? positional.map((value) => String(value).trim()) : [];
  }

  /**
   * The first usable locator, in the order of the text. Every named attribute that is not usable, and every further
   * locator, is a problem. Asciidoctor keeps only the last value of a name that is given twice.
   */
  static #locatorOf(identifier: string, attributes: Readonly<Record<string, unknown>>, problems: string[]): Locator | undefined {
    let locator: Locator | undefined;
    for (const [label, rawValue] of Object.entries(attributes)) {
      if (label === CitationParser.#POSITIONAL) {
        continue;
      }
      const value = String(rawValue).trim();
      if (!CslLocators.isSupported(label)) {
        problems.push(`Unsupported locator '${label}' in the citation of '${identifier}', supported are ${CslLocators.LABELS.join(', ')}`);
      } else if (value === '') {
        problems.push(`The locator '${label}' in the citation of '${identifier}' has no value`);
      } else if (locator) {
        problems.push(`Only one locator per citation is supported, ignoring '${label}' in the citation of '${identifier}'`);
      } else {
        locator = { label, value };
      }
    }
    return locator;
  }
}
