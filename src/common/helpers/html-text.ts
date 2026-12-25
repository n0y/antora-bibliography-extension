/** Text for HTML output. */
export abstract class HtmlText {
  /** Escapes the characters that HTML treats specially. `&` becomes `&#38;`, as citation-js writes it. */
  static escape(text: string): string {
    return text.replaceAll('&', '&#38;').replaceAll('<', '&#60;').replaceAll('>', '&#62;');
  }
}
