/**
 * Scoped Asciidoctor extension (`asciidoc.extensions` in the playbook). Registers `cite:[]` and `bibliography::[]`.
 *
 * Antora only accepts the exported `register` function if its source starts with `function ...(registry`. A method
 * shorthand such as `register(registry, context)` is skipped with a warning, and the first parameter must be named
 * `registry`. The function therefore only creates the class that does the work.
 */
import {type BibliographyCatalog, sharedCatalog} from "@bibliography/bibliography-catalog";
import {CitationRenderer, type CitationRendering} from "@bibliography/citation-renderer";
import {CiteMacro} from "@macro-cite/cite-macro";
import {PageStates} from "@page/page-states";
import type {AsciidoctorExtensionContext, AsciidoctorRegistry} from "@typings/antora-types";

export interface CitationExtensionOptions {
    /** The component version of the page that is converted. */
    component: string;
    version: string;
    /** The attributes of the component (`asciidoc.attributes` of `antora.yml` merged with the playbook). */
    componentAttributes?: Record<string, unknown>;
    catalog?: BibliographyCatalog;
    renderer?: CitationRendering;
}

/** The processors of one page conversion. Antora creates one per page. */
export class CitationExtension {
    readonly #pages = new PageStates();
    readonly #cite: CiteMacro;

    constructor({component, version, componentAttributes, catalog = sharedCatalog, renderer = new CitationRenderer()}: CitationExtensionOptions) {
        this.#cite = new CiteMacro({component, version, componentAttributes, catalog, renderer, pages: this.#pages});
    }

    register(registry: AsciidoctorRegistry): void {
        const pages = this.#pages;
        registry.preprocessor(function () {
            this.process((document, reader) => pages.readHeader(document, reader));
        });
        this.#cite.register(registry);
    }
}

export function register(registry: AsciidoctorRegistry, context: AsciidoctorExtensionContext): void {
    const {component, version} = context.file.src;
    new CitationExtension({component, version, componentAttributes: context.config.attributes}).register(registry);
}
