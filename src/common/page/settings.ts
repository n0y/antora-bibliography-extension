import {CitationRenderer} from "@bibliography/citation-renderer";
import type {PageHeader} from "./page-header";

/** The settings for one page. */
export class Settings {
    readonly style: string;
    readonly locale: string;

    private constructor(style: string, locale: string) {
        this.style = style;
        this.locale = locale;
    }

    /** An attribute value without the soft-set marker (`@`). Undefined for values that are not a non-empty string. */
    static #valueOf(attribute: unknown): string | undefined {
        if (typeof attribute !== "string") return undefined;
        const value = attribute.trim().replace(/@$/, "").trim();
        return value === "" ? undefined : value;
    }

    /**
     * The page header wins over the attributes of the component (`antora.yml` or playbook), and these win over the
     * defaults.
     */
    static resolve(componentAttributes: Record<string, unknown> | undefined, header: PageHeader): Settings {
        return new Settings(
            CitationRenderer.DEFAULT_STYLE,
            Settings.#valueOf(header.get("bibliography-locale")) ??
                Settings.#valueOf(componentAttributes?.["bibliography-locale"]) ??
                CitationRenderer.DEFAULT_LOCALE,
        );
    }

    withLocale(locale: string): Settings {
        return new Settings(this.style, locale);
    }
}
