import type {AsciidoctorNode, AsciidoctorReader} from "@typings/antora-types";
import {PageHeader} from "./page-header";

/** What is known about one page that is converted: its header and the problems that were already reported. */
class PageState {
    header = PageHeader.EMPTY;
    readonly reported = new Set<string>();
}

/**
 * The state of the pages that are converted at the moment, by Asciidoctor document.
 * One instance serves the processors of one page conversion.
 */
export class PageStates {
    readonly #states = new WeakMap<object, PageState>();

    #stateOf(document: AsciidoctorNode): PageState {
        let state = this.#states.get(document);
        if (!state) {
            state = new PageState();
            this.#states.set(document, state);
        }
        return state;
    }

    /** The header of the page. It is empty until `readHeader` has run for the page. */
    headerOf(document: AsciidoctorNode): PageHeader {
        return this.#stateOf(document).header;
    }

    /** Preprocessor step: remembers the header of the page. Returns the reader unchanged. */
    readHeader(document: AsciidoctorNode, reader: AsciidoctorReader | undefined): AsciidoctorReader | undefined {
        this.#stateOf(document).header = PageHeader.parse(reader?.getLines() ?? []);
        return reader;
    }

    /** Logs a problem once per page, however often it occurs. */
    warnOnce(document: AsciidoctorNode, message: string): void {
        const {reported} = this.#stateOf(document);
        if (reported.has(message)) return;
        reported.add(message);
        document.getLogger().warn(message);
    }
}
