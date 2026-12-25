/**
 * Antora extension entry point (listed under `antora.extensions` in the playbook).
 *
 * Packages 1 to 3 add the behaviour: reading the bibliography in `contentAggregated` and registering the Asciidoctor
 * extension in `playbookBuilt`. For now this only validates the configuration.
 */
import type {AntoraExtensionContext} from "./antora-types";

// The name of the package in order to give the Antora logger a useful name.
const packageName = "antora-bibliography-extension";

export interface BibliographyExtensionConfig {
    [option: string]: unknown;
}

export function register(this: AntoraExtensionContext, {config = {}}: {config?: BibliographyExtensionConfig} = {}): void {
    const unknownOptions = Object.keys(config);
    if (unknownOptions.length > 0) {
        throw new Error(
            `Unrecognized option${unknownOptions.length > 1 ? "s" : ""} specified for ${packageName}: ${unknownOptions.join(", ")}`,
        );
    }
    // Antora calls `register` with the extension context as `this`.
    // oxlint-disable-next-line oxc/no-this-in-exported-function
    this.getLogger(packageName);
}
