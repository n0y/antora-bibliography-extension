import { posix as path } from 'node:path';

/** The URLs that pages are published at (`pub.url` of a page in the content catalog, relative to the root of the site). */
export abstract class PubUrls {
  /**
   * The path from the page at `from` to the page at `to`, so that the link works wherever the site is hosted. It is
   * empty for the same page (a link with only a fragment). Without `from` (the page is not known) it is `to` as it is.
   */
  static relative(from: string | undefined, to: string): string {
    if (from === undefined) {
      return to;
    }
    if (from === to) {
      return '';
    }
    const fromDirectory = from.endsWith('/') ? from.slice(0, -1) : path.dirname(from);
    const relative = path.relative(fromDirectory, to);
    return to.endsWith('/') && relative !== '' ? `${relative}/` : relative;
  }
}
