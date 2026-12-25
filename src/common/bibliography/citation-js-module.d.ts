/** The parts of citation-js that this extension uses. citation-js ships no usable type declarations. */
declare module 'citation-js' {
  /** An entry of the bibliography in CSL JSON. Only the fields that are used are declared. */
  interface Entry {
    id: string;
    title?: string;
    author?: { family?: string; given?: string; literal?: string }[];
    issued?: { 'date-parts'?: number[][] };
  }

  /** What `format` accepts. `entry` selects the entries (and their order). */
  interface FormatOptions {
    format: 'html' | 'text';
    template: string;
    lang: string;
    entry?: (string | { id: string; label?: string; locator?: string })[];
    asEntryArray?: boolean;
  }

  /** A parsed bibliography (an instance of `Cite`). */
  interface Bibliography {
    data: Entry[];
    format(type: 'citation', options: FormatOptions): string;
    format(type: 'bibliography', options: FormatOptions & { asEntryArray: true }): [id: string, html: string][];
    format(type: 'bibliography', options: FormatOptions): string;
  }

  interface CiteStatic {
    new (data?: string): Bibliography;
    plugins: {
      config: {
        get(name: '@csl'): { locales: { has(locale: string): boolean; add(locale: string, data: unknown): void }; styles: { has(style: string): boolean } };
      };
    };
  }

  const Cite: CiteStatic;
  export default Cite;
  export type { Bibliography, Entry };
}
