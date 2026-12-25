/**
 * Access to the text of a node of the Asciidoctor document before Asciidoctor applies the substitutions to it.
 *
 * Asciidoctor.js is Asciidoctor (Ruby) compiled by Opal. Opal stores the instance variables of a Ruby object as
 * properties of the JavaScript object: `@lines` of a paragraph is `node.lines`, `@text` of a list item or a table cell
 * is `node.text`, and `@subs` is `node.subs`. Asciidoctor.js has no API to change them, and this class is the only
 * place that relies on that.
 */
export abstract class OpalNode {
  /** Whether Asciidoctor will process the macros in the text of the node. Verbatim blocks do not. */
  static #appliesMacros(node: object): boolean {
    const { subs } = node as { subs?: unknown };
    return Array.isArray(subs) && subs.includes('macros');
  }

  /**
   * Replaces the text of the node (the lines of a block, the text of a list item or a table cell) with the result of
   * `rewrite`, unless the node does not process macros.
   */
  static rewriteText(node: object, rewrite: (text: string) => string): void {
    if (!OpalNode.#appliesMacros(node)) return;
    const content = node as { lines?: unknown; text?: unknown };
    if (Array.isArray(content.lines)) {
      content.lines = content.lines.map((line: unknown) => (typeof line === 'string' ? rewrite(line) : line));
    } else if (typeof content.text === 'string') {
      content.text = rewrite(content.text);
    }
  }
}
