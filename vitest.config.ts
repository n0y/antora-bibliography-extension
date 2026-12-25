import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {defineConfig} from "vitest/config";

/** The import aliases of tsconfig.json (`paths`), so that tests and the compiler resolve imports the same way. */
function aliasesOfTsconfig(): {find: RegExp; replacement: string}[] {
    const tsconfig: {compilerOptions: {paths: Record<string, string[]>}} = JSON.parse(readFileSync(resolve(__dirname, "tsconfig.json"), "utf8"));
    return Object.entries(tsconfig.compilerOptions.paths).map(([alias, [target]]) => ({
        find: new RegExp(`^${alias.replace("/*", "")}/`),
        replacement: `${resolve(__dirname, target.replace("/*", ""))}/`.replaceAll("\\", "/"),
    }));
}

export default defineConfig({
    resolve: {alias: aliasesOfTsconfig()},
    test: {
        include: ["test/**/*.test.ts"],
        environment: "node",
        globalSetup: ["test/global-setup.ts"],
    // The first citation of a test file starts citeproc, which takes a few seconds on a busy machine.
    testTimeout: 20_000,
    },
});
