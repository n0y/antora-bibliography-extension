/**
 * The `bibliography-*` attributes in the header of a page.
 *
 * Antora hands the attributes of `antora.yml` to Asciidoctor as hard-set API attributes. Asciidoctor therefore ignores
 * the same attribute in the page header, unless the value in `antora.yml` ends with `@`. The extension reads the page
 * header itself so that a page can override the setting of the component without that marker.
 */
export class PageHeader {
    static readonly #ATTRIBUTE_ENTRY_RX = /^:(!)?(bibliography-[\w-]+)(!)?:(?:[ \t]+(.*))?$/;

    static readonly EMPTY = new PageHeader({});

    readonly #attributes: Readonly<Record<string, string>>;

    private constructor(attributes: Record<string, string>) {
        this.#attributes = attributes;
    }

    /** Reads the attribute entries up to the first blank line. A later entry wins, `:name!:` unsets an attribute. */
    static parse(lines: readonly string[]): PageHeader {
        const attributes: Record<string, string> = {};
        for (const rawLine of lines) {
            const line = rawLine.replace(/\r$/, "").trim();
            // A blank line ends the header.
            if (line === "") break;
            if (line.startsWith("//")) continue;
            const match = PageHeader.#ATTRIBUTE_ENTRY_RX.exec(line);
            if (!match) continue;
            const [, unsetBefore, name, unsetAfter, value = ""] = match;
            if (unsetBefore || unsetAfter) delete attributes[name];
            else attributes[name] = value.trim();
        }
        return new PageHeader(attributes);
    }

    /** The value of the attribute, or undefined if the header does not set it. */
    get(name: string): string | undefined {
        return this.#attributes[name];
    }

    /** A copy of all attributes of the header. */
    get attributes(): Record<string, string> {
        return {...this.#attributes};
    }
}
