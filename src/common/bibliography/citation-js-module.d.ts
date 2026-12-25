/** The parts of citation-js that this extension uses. citation-js ships no usable type declarations. */
declare module "citation-js" {
    interface Entry {
        id: string;
    }

    /** A parsed bibliography (an instance of `Cite`). */
    interface Bibliography {
        data: Entry[];
        format(type: "citation" | "bibliography", options: Record<string, unknown>): string;
    }

    interface CiteStatic {
        new (data?: string): Bibliography;
        plugins: {config: {get(name: "@csl"): {locales: {has(locale: string): boolean}}}};
    }

    const Cite: CiteStatic;
    export default Cite;
    export type {Bibliography, Entry};
}
