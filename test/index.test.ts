/* oxlint-disable typescript/no-unsafe-type-assertion -- the test double for the Antora context stores listeners of different events together */
import {describe, expect, it, vi} from "vitest";
import {register} from "../src/index";
import {sharedCatalog} from "@bibliography/bibliography-catalog";
import type {AntoraEventName, AntoraEvents, AntoraExtensionContext, AntoraListener, Playbook} from "@typings/antora-types";
import {sampleBibliography} from "./helpers";

function createContext() {
    const listeners = new Map<AntoraEventName, AntoraListener<AntoraEventName>[]>();
    const logger = {info: vi.fn(), warn: vi.fn(), error: vi.fn()};
    const add: AntoraExtensionContext["on"] = (eventName, listener) => {
        listeners.set(eventName, [...(listeners.get(eventName) ?? []), listener as AntoraListener<AntoraEventName>]);
    };
    const context: AntoraExtensionContext = {getLogger: () => logger, on: add, once: add};
    const emit = async <Event extends AntoraEventName>(eventName: Event, variables: AntoraEvents[Event]): Promise<void> => {
        for (const listener of listeners.get(eventName) ?? []) await listener(variables);
    };
    return {context, emit, logger};
}

describe("Antora extension", () => {
    it("adds the Asciidoctor extension to the playbook when the playbook is built", async () => {
        const {context, emit} = createContext();
        register.call(context, {config: {}});
        const playbook: Playbook = {asciidoc: {attributes: {}, extensions: ["some-other-extension"]}};
        await emit("playbookBuilt", {playbook});
        expect(playbook.asciidoc?.extensions).toHaveLength(2);
        expect(playbook.asciidoc?.extensions?.[0]).toBe("some-other-extension");
        expect(playbook.asciidoc?.extensions?.[1]).toMatch(/asciidoctor-extension\.js$/);
    });

    it("creates the asciidoc section of the playbook if it does not exist", async () => {
        const {context, emit} = createContext();
        register.call(context, {config: {}});
        const playbook: Playbook = {};
        await emit("playbookBuilt", {playbook});
        expect(playbook.asciidoc?.extensions).toHaveLength(1);
    });

    it("does not add the Asciidoctor extension twice", async () => {
        const {context, emit} = createContext();
        register.call(context, {config: {}});
        const playbook: Playbook = {asciidoc: {extensions: []}};
        await emit("playbookBuilt", {playbook});
        await emit("playbookBuilt", {playbook});
        expect(playbook.asciidoc?.extensions).toHaveLength(1);
    });

    it("loads the bibliography of each component when the content is aggregated", async () => {
        sharedCatalog.clear();
        const {context, emit} = createContext();
        register.call(context, {config: {}});
        await emit("contentAggregated", {
            playbook: {asciidoc: {attributes: {}}},
            contentAggregate: [{name: "book", version: "1.0", files: [{path: "bibliography.bib", contents: Buffer.from(sampleBibliography)}]}],
        });
        expect(sharedCatalog.get("book", "1.0")).toBeDefined();
    });

    it("warns when the bibliography file of a component is missing", async () => {
        sharedCatalog.clear();
        const {context, emit, logger} = createContext();
        register.call(context, {config: {}});
        await emit("contentAggregated", {playbook: {}, contentAggregate: [{name: "book", version: "1.0", files: []}]});
        expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining("bibliography.bib"));
        expect(sharedCatalog.get("book", "1.0")).toBeUndefined();
    });
});
