import {FilePaths} from "@helpers/file-paths";
import type {AntoraLogger, ContentBucket} from "@typings/antora-types";
import type {BibliographyCatalog} from "./bibliography-catalog";

/** Antora attributes as they come from `antora.yml` or the playbook. */
export type Attributes = Record<string, unknown>;

/** Reads the bibliography of every component version from the aggregated content files into the catalog. */
export class BibliographyLoader {
    static readonly DEFAULT_DATABASE = "bibliography.bib";

    readonly #catalog: BibliographyCatalog;
    readonly #logger: AntoraLogger;

    constructor(catalog: BibliographyCatalog, logger: AntoraLogger) {
        this.#catalog = catalog;
        this.#logger = logger;
    }

    static #nonEmptyString(value: unknown): string | undefined {
        return typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
    }

    /**
     * The path of the bibliography file, relative to the Antora repository.
     * The attribute of the component wins over the attribute of the playbook. The default is `bibliography.bib`.
     */
    static databasePathOf(componentAttributes: Attributes | undefined, playbookAttributes: Attributes | undefined): string {
        const configured =
            BibliographyLoader.#nonEmptyString(componentAttributes?.["bibliography-database"]) ??
            BibliographyLoader.#nonEmptyString(playbookAttributes?.["bibliography-database"]);
        if (configured === undefined) return BibliographyLoader.DEFAULT_DATABASE;
        // A trailing @ makes an attribute soft-set in Asciidoctor. It is not part of the value.
        return FilePaths.normalize(configured.replace(/@$/, ""));
    }

    load(contentAggregate: ContentBucket[], playbookAttributes: Attributes | undefined): void {
        for (const bucket of contentAggregate) {
            const database = BibliographyLoader.databasePathOf(bucket.asciidoc?.attributes, playbookAttributes);
            const description = `component ${bucket.name}${bucket.version ? ` version ${bucket.version}` : ""}`;
            const file = bucket.files.find((candidate) => FilePaths.normalize(candidate.path) === database);
            if (!file) {
                this.#logger.warn(`Bibliography file ${database} not found in ${description}`);
                continue;
            }
            try {
                this.#catalog.set(bucket.name, bucket.version, file.contents.toString("utf8"));
            } catch (error) {
                this.#logger.warn(`Bibliography file ${database} of ${description} cannot be read: ${error instanceof Error ? error.message : String(error)}`);
            }
        }
    }
}
