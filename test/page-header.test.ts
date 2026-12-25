import {describe, expect, it} from "vitest";
import {PageHeader} from "@page/page-header";

const attributesOf = (lines: string[]): Record<string, string> => PageHeader.parse(lines).attributes;

describe("PageHeader", () => {
    it("reads bibliography attributes from the page header", () => {
        const lines = ["= Title", "Author Name", ":bibliography-locale: de-DE", ":bibliography-style: ieee", "", "Body"];
        expect(attributesOf(lines)).toEqual({"bibliography-locale": "de-DE", "bibliography-style": "ieee"});
    });

    it("returns the value of one attribute", () => {
        const header = PageHeader.parse([":bibliography-locale: de-DE"]);
        expect(header.get("bibliography-locale")).toBe("de-DE");
        expect(header.get("bibliography-style")).toBeUndefined();
    });

    it("ignores other attributes", () => {
        expect(attributesOf(["= Title", ":toc:", ":sectnums:", ":bibliography-locale: de-DE"])).toEqual({
            "bibliography-locale": "de-DE",
        });
    });

    it("stops at the first blank line (the end of the header)", () => {
        expect(attributesOf(["= Title", "", ":bibliography-locale: de-DE"])).toEqual({});
    });

    it("works for a page without a document title", () => {
        expect(attributesOf([":bibliography-locale: de-DE", "", "Body"])).toEqual({"bibliography-locale": "de-DE"});
    });

    it("skips comment lines in the header", () => {
        expect(attributesOf(["= Title", "// a comment", ":bibliography-locale: de-DE"])).toEqual({"bibliography-locale": "de-DE"});
    });

    it("trims the value and uses the last entry if an attribute is set twice", () => {
        expect(attributesOf([":bibliography-locale:   de-DE  ", ":bibliography-locale: fr-FR"])).toEqual({"bibliography-locale": "fr-FR"});
    });

    it("treats an attribute that is unset in the header (:name!: or :!name:) as not set by the page", () => {
        expect(attributesOf([":bibliography-locale: de-DE", ":bibliography-locale!:"])).toEqual({});
        expect(attributesOf([":bibliography-locale: de-DE", ":!bibliography-locale:"])).toEqual({});
    });

    it("handles Windows line endings", () => {
        expect(attributesOf("= Title\r\n:bibliography-locale: de-DE\r\n\r\nBody".split("\n"))).toEqual({"bibliography-locale": "de-DE"});
    });

    it("hides its state: changing the returned attributes does not change the header", () => {
        const header = PageHeader.parse([":bibliography-locale: de-DE"]);
        header.attributes["bibliography-locale"] = "fr-FR";
        expect(header.get("bibliography-locale")).toBe("de-DE");
    });

    it("has an empty header without attributes", () => {
        expect(PageHeader.EMPTY.attributes).toEqual({});
    });
});
