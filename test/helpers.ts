/* oxlint-disable typescript/no-unsafe-type-assertion -- Asciidoctor.js has no types for the extension registry and the converted document */
import {readFileSync} from "node:fs";
import {join} from "node:path";
import asciidoctorFactory from "@asciidoctor/core";
import {vi} from "vitest";
import {CitationExtension} from "../src/asciidoctor-extension";
import {BibliographyCatalog} from "@bibliography/bibliography-catalog";
import {CitationRenderer, type RenderOptions} from "@bibliography/citation-renderer";

const asciidoctor = asciidoctorFactory();

export const fixturePath = (name: string): string => join(__dirname, "fixtures", name);

export const sampleBibliography = readFileSync(fixturePath("bibliography.bib"), "utf8");

export interface ConvertOptions {
    /** Attributes of the component (`asciidoc.attributes` in antora.yml), as Antora passes them. */
    attributes?: Record<string, string>;
    component?: string;
    version?: string;
    /** BibTeX of the component. Default: the sample bibliography. Use `null` for a component without bibliography. */
    bibliography?: string | null;
}

export interface ConvertResult {
    html: string;
    /** Messages that the extension logged through the Asciidoctor logger (what Antora forwards to its own logger). */
    warnings: string[];
    /** The options with which the extension called the renderer, one entry per rendered citation. */
    renderOptions: RenderOptions[];
}

/** Converts an AsciiDoc page the way Antora does: the extension is registered per page with the Antora context. */
export function convert(source: string, options: ConvertOptions = {}): ConvertResult {
    const {attributes = {}, component = "test", version = "1.0", bibliography = sampleBibliography} = options;
    const catalog = new BibliographyCatalog();
    if (bibliography !== null) catalog.set(component, version, bibliography);

    const renderer = new CitationRenderer();
    const render = vi.spyOn(renderer, "render");

    const memoryLogger = asciidoctor.MemoryLogger.create();
    asciidoctor.LoggerManager.setLogger(memoryLogger);

    const registry = asciidoctor.Extensions.create();
    new CitationExtension({component, version, componentAttributes: attributes, catalog, renderer}).register(registry as never);
    const html = asciidoctor.convert(source, {
        extension_registry: registry,
        attributes,
        safe: "safe",
    }) as string;
    const warnings = memoryLogger.getMessages().map((message) => message.getText());
    return {html, warnings, renderOptions: render.mock.calls.map(([, , renderOptions]) => renderOptions)};
}
