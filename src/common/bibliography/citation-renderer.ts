import Cite, {type Bibliography} from "citation-js";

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
    /** Renders one citation (the entries with these identifiers) as HTML. Throws if an identifier or the style is unknown. */
    render(bibliography: Bibliography, ids: string[], options: RenderOptions): string;
}

/** The only place that calls citation-js to format. */
export class CitationRenderer implements CitationRendering {
    static readonly DEFAULT_STYLE = "apa";
    static readonly DEFAULT_LOCALE = "en-US";

    isKnownLocale(locale: string): boolean {
        return Cite.plugins.config.get("@csl").locales.has(locale);
    }

    render(bibliography: Bibliography, ids: string[], {style, locale}: RenderOptions): string {
        return bibliography.format("citation", {format: "html", template: style, lang: locale, entry: ids});
    }
}
