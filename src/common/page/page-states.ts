import type { AsciidoctorNode } from '@typings/antora-types';

/**
 * The problems that were already reported, by Asciidoctor document, so that each is logged once per page.
 * One instance serves the processors of one page conversion.
 */
export class PageStates {
  readonly #reported = new WeakMap<object, Set<string>>();

  /** Logs a problem once per page, however often it occurs. */
  warnOnce(document: AsciidoctorNode, message: string): void {
    let reported = this.#reported.get(document);
    if (!reported) {
      reported = new Set<string>();
      this.#reported.set(document, reported);
    }
    if (reported.has(message)) {
      return;
    }
    reported.add(message);
    document.getLogger().warn(message);
  }
}
