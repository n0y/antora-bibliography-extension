/** The parts of the Antora and Asciidoctor.js APIs that the extension uses. Extended when a package needs more. */

export interface AntoraLogger {
    info(message: string): void;
    warn(message: string): void;
    error(message: string): void;
}

/** `this` of the `register` function of an Antora (generator) extension. */
export interface AntoraExtensionContext {
    getLogger(name: string): AntoraLogger;
    on<Event extends AntoraEventName>(eventName: Event, listener: AntoraListener<Event>): void;
    once<Event extends AntoraEventName>(eventName: Event, listener: AntoraListener<Event>): void;
}

/** The parts of the playbook that the extension reads or changes. */
export interface Playbook {
    asciidoc?: {attributes?: Record<string, unknown>; extensions?: string[]};
}

/** The part of a component version bucket (`contentAggregate` in the event `contentAggregated`) that is used here. */
export interface ContentBucket {
    name: string;
    version: string;
    asciidoc?: {attributes?: Record<string, unknown>};
    files: {path: string; contents: Buffer}[];
}

/** The variables that Antora passes to the listeners of the events that the extension listens to. */
export interface AntoraEvents {
    playbookBuilt: {playbook: Playbook};
    contentAggregated: {playbook: Playbook; contentAggregate: ContentBucket[]};
}

export type AntoraEventName = keyof AntoraEvents;

export type AntoraListener<Event extends AntoraEventName> = (variables: AntoraEvents[Event]) => void | Promise<void>;

/** A node of the Asciidoctor document (the document itself, a block or an inline node). */
export interface AsciidoctorNode {
    getDocument(): AsciidoctorNode;
    getLogger(): AntoraLogger;
}

export interface AsciidoctorReader {
    getLines(): string[];
}

/** `this` of the block that defines a macro (the Asciidoctor extension DSL). */
export interface InlineMacroDsl {
    match(pattern: RegExp): void;
    parseContentAs(contentModel: "text" | "attributes" | "raw"): void;
    process(handler: (parent: AsciidoctorNode, target: string, attributes: Record<string, string>) => unknown): void;
    createInline(parent: AsciidoctorNode, context: "quoted" | "anchor", text: string, options?: Record<string, unknown>): unknown;
}

export interface PreprocessorDsl {
    process(handler: (document: AsciidoctorNode, reader: AsciidoctorReader) => AsciidoctorReader | undefined): void;
}

/** The registry of Asciidoctor.js to which the extension adds its processors. */
export interface AsciidoctorRegistry {
    inlineMacro(name: string, block: (this: InlineMacroDsl) => void): unknown;
    preprocessor(block: (this: PreprocessorDsl) => void): unknown;
}

/** The context that Antora passes to `register(registry, context)` of a scoped Asciidoctor extension. */
export interface AsciidoctorExtensionContext {
    file: {src: {component: string; version: string; module: string; family: string; relative: string}};
    contentCatalog?: unknown;
    config: {attributes?: Record<string, unknown>};
}
