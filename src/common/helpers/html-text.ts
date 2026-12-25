/** Text for HTML output. */
export class HtmlText {
    private constructor() {}

    /** Escapes the characters that HTML treats specially. `&` becomes `&#38;`, as citation-js writes it. */
    static escape(text: string): string {
        return text.replaceAll("&", "&#38;").replaceAll("<", "&#60;").replaceAll(">", "&#62;");
    }
}
