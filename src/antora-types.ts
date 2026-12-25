/** The parts of the Antora APIs that this extension uses. Extended when a package needs more. */

export interface AntoraLogger {
    info(message: string): void;
    warn(message: string): void;
    error(message: string): void;
}

/** `this` of the `register` function of an Antora (generator) extension. */
export interface AntoraExtensionContext {
    getLogger(name: string): AntoraLogger;
    on(eventName: string, listener: (variables: Record<string, unknown>) => void | Promise<void>): void;
    once(eventName: string, listener: (variables: Record<string, unknown>) => void | Promise<void>): void;
}

/** The registry of Asciidoctor.js to which the extension adds its processors. */
export interface AsciidoctorRegistry {
    inlineMacro(name: string, block: (this: unknown) => void): unknown;
    blockMacro(name: string, block: (this: unknown) => void): unknown;
    preprocessor(block: (this: unknown) => void): unknown;
}

/** The context that Antora passes to `register(registry, context)` of a scoped Asciidoctor extension. */
export interface AsciidoctorExtensionContext {
    file: {src: {component: string; version: string; module: string; family: string; relative: string}};
    contentCatalog?: unknown;
    config: {attributes?: Record<string, string | boolean | null>};
}
