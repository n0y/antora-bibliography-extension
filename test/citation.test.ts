import {describe, expect, it} from "vitest";
import {BibliographyCatalog} from "@bibliography/bibliography-catalog";
import {CitationRenderer} from "@bibliography/citation-renderer";
import {convert, sampleBibliography} from "./helpers";

describe("AE1: citation cite:[<identifier>]", () => {
    it("renders a citation inside a sentence", () => {
        const {html, warnings} = convert("= Page\n\nAs shown by cite:[Aa2017], this works.");
        expect(html).toContain("As shown by (Aa, 2017), this works.");
        expect(warnings).toEqual([]);
    });

    it("renders several citations in one paragraph", () => {
        const {html} = convert("= Page\n\nFirst cite:[Aa2017] and second cite:[Bb2018].");
        expect(html).toContain("First (Aa, 2017) and second (Bb &#38; Cc, 2018).");
    });

    it("accepts identifiers with underscores and hyphens", () => {
        const {html} = convert("= Page\n\ncite:[newell_motor_1991] and cite:[gabbett_game-based_2009]");
        expect(html).toContain("(Newell, 1991) and (Gabbett, 2009)");
    });

    it("trims whitespace around the identifier", () => {
        const {html} = convert("= Page\n\ncite:[ Aa2017 ]");
        expect(html).toContain("(Aa, 2017)");
    });

    it("renders a citation at the start of a line (as in the book partials)", () => {
        const {html} = convert("= Page\n\ncite:[Aa2017]\n");
        expect(html).toContain("<p>(Aa, 2017)</p>");
    });

    it("does not touch text without a citation", () => {
        const {html} = convert("= Page\n\nNothing to cite here.");
        expect(html).toContain("<p>Nothing to cite here.</p>");
    });

    it("does not render an escaped citation", () => {
        const {html} = convert("= Page\n\n\\cite:[Aa2017]");
        expect(html).toContain("cite:[Aa2017]");
        expect(html).not.toContain("(Aa, 2017)");
    });

    it("renders a visible placeholder and logs a warning for an unknown identifier instead of failing", () => {
        const {html, warnings} = convert("= Page\n\nSee cite:[Nope2020].");
        expect(html).toContain("Nope2020");
        expect(html).not.toContain("(Nope2020");
        expect(warnings.some((warning) => warning.includes("Nope2020"))).toBe(true);
    });
});

describe("AE5: APA is the default style", () => {
    it("formats authors and year in APA (two authors joined with an ampersand)", () => {
        const {html} = convert("= Page\n\ncite:[Bb2018]");
        expect(html).toContain("(Bb &#38; Cc, 2018)");
    });

    it("abbreviates three authors with et al. in APA", () => {
        const {html} = convert("= Page\n\ncite:[Dd2019]");
        expect(html).toContain("(Dd et al., 2019)");
    });

    it("passes apa and the default locale to the renderer", () => {
        const {renderOptions} = convert("= Page\n\ncite:[Aa2017]");
        expect(renderOptions).toEqual([{style: "apa", locale: "en-US"}]);
    });
});

describe("AE10: bibliography-locale", () => {
    it("uses en-US without configuration", () => {
        expect(convert("= Page\n\ncite:[Aa2017]").renderOptions[0]).toMatchObject({locale: "en-US"});
    });

    it("uses the locale from the component attributes (antora.yml)", () => {
        const {renderOptions, warnings} = convert("= Page\n\ncite:[Aa2017]", {attributes: {"bibliography-locale": "de-DE"}});
        expect(renderOptions[0]).toMatchObject({locale: "de-DE"});
        expect(warnings).toEqual([]);
    });

    it("lets the page header override the component locale without a soft-set marker", () => {
        const {renderOptions} = convert("= Page\n:bibliography-locale: fr-FR\n\ncite:[Aa2017]", {attributes: {"bibliography-locale": "de-DE"}});
        expect(renderOptions[0]).toMatchObject({locale: "fr-FR"});
    });

    it("applies a locale set only in the page header", () => {
        expect(convert("= Page\n:bibliography-locale: de-DE\n\ncite:[Aa2017]").renderOptions[0]).toMatchObject({locale: "de-DE"});
    });

    it("ignores a locale attribute that appears after the page header", () => {
        expect(convert("= Page\n\n:bibliography-locale: de-DE\n\ncite:[Aa2017]").renderOptions[0]).toMatchObject({locale: "en-US"});
    });

    it("warns once about an unknown locale and falls back to en-US", () => {
        const {html, warnings, renderOptions} = convert("= Page\n\ncite:[Aa2017] and cite:[Bb2018]", {attributes: {"bibliography-locale": "xx-XX"}});
        expect(html).toContain("(Aa, 2017)");
        expect(warnings.filter((warning) => warning.includes("xx-XX"))).toHaveLength(1);
        expect(renderOptions.map(({locale}) => locale)).toEqual(["en-US", "en-US"]);
    });

    it("is applied by the renderer: the conjunction of authors is written in the language of the locale", () => {
        const renderer = new CitationRenderer();
        const bibliography = BibliographyCatalog.parse(sampleBibliography);
        expect(renderer.render(bibliography, ["Bb2018"], {style: "harvard1", locale: "en-US"})).toContain("Bb and Cc");
        expect(renderer.render(bibliography, ["Bb2018"], {style: "harvard1", locale: "de-DE"})).toContain("Bb und Cc");
    });
});
