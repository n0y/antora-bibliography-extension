import type {BibliographyCatalog} from "@bibliography/bibliography-catalog";
import {CitationRenderer, type CitationRendering} from "@bibliography/citation-renderer";
import {HtmlText} from "@helpers/html-text";
import type {PageStates} from "@page/page-states";
import {Settings} from "@page/settings";
import type {AsciidoctorNode, AsciidoctorRegistry, InlineMacroDsl} from "@typings/antora-types";

export interface CiteMacroOptions {
    /** The component version of the page that is converted. */
    component: string;
    version: string;
    /** The attributes of the component (`asciidoc.attributes` of `antora.yml` merged with the playbook). */
    componentAttributes: Record<string, unknown> | undefined;
    catalog: BibliographyCatalog;
    renderer: CitationRendering;
    pages: PageStates;
}

/** The inline macro `cite:[<identifier>]`. */
export class CiteMacro {
    /** `cite:[<content>]`. The empty group stands for the target (`cite:target[...]`), which is not supported. */
    static readonly #CITE_RX = /\\?cite:()\[([^\]]*)\]/;

    /** A BibTeX key: no whitespace, comma, equals sign, brackets, braces, quotes, hash, percent, tilde or backslash. */
    static readonly #IDENTIFIER_RX = /^[^\s,=[\]{}"'#%~\\()]+$/;

    readonly #options: CiteMacroOptions;

    constructor(options: CiteMacroOptions) {
        this.#options = options;
    }

    register(registry: AsciidoctorRegistry): void {
        const render = (dsl: InlineMacroDsl, parent: AsciidoctorNode, content: string) => this.#render(dsl, parent, content);
        registry.inlineMacro("cite", function () {
            this.match(CiteMacro.#CITE_RX);
            this.parseContentAs("text");
            this.process((parent, _target, attributes) => render(this, parent, attributes.text ?? ""));
        });
    }

    #render(dsl: InlineMacroDsl, parent: AsciidoctorNode, content: string): unknown {
        const {component, version, componentAttributes, catalog, renderer, pages} = this.#options;
        const document = parent.getDocument();
        const identifier = content.trim();
        const placeholder = (): unknown => dsl.createInline(parent, "quoted", `<span class="cite-unknown">[${HtmlText.escape(identifier)}?]</span>`);

        let settings = Settings.resolve(componentAttributes, pages.headerOf(document));
        if (!renderer.isKnownLocale(settings.locale)) {
            pages.warnOnce(document, `Unknown bibliography-locale '${settings.locale}', using ${CitationRenderer.DEFAULT_LOCALE}`);
            settings = settings.withLocale(CitationRenderer.DEFAULT_LOCALE);
        }

        const bibliography = catalog.get(component, version);
        if (!bibliography) {
            pages.warnOnce(document, `Cannot render cite:[${identifier}]: there is no bibliography for this component`);
            return placeholder();
        }
        if (!CiteMacro.#IDENTIFIER_RX.test(identifier) || !bibliography.data.some((entry) => entry.id === identifier)) {
            pages.warnOnce(document, `Unknown citation identifier '${identifier}'`);
            return placeholder();
        }
        return dsl.createInline(parent, "quoted", renderer.render(bibliography, [identifier], settings));
    }
}
