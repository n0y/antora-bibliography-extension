/** A reference to a part of a source, for example `page` and `42`. */
export interface Locator {
  /** A CSL locator term, see {@link CslLocators}. */
  label: string;
  value: string;
}

/** One source of a citation: its identifier in the bibliography and, optionally, where in the source. */
export interface CitationItem {
  id: string;
  locator?: Locator;
}

/** The locator terms of CSL. How a locator is rendered depends on the citation style. */
export abstract class CslLocators {
  static readonly LABELS: readonly string[] = [
    'book',
    'chapter',
    'column',
    'figure',
    'folio',
    'issue',
    'line',
    'note',
    'opus',
    'page',
    'paragraph',
    'part',
    'section',
    'sub-verbo',
    'verse',
    'volume',
  ];

  static isSupported(label: string): boolean {
    return CslLocators.LABELS.includes(label);
  }
}
