import {execFileSync} from "node:child_process";
import {join} from "node:path";

/**
 * The integration tests let Antora load the extension from lib/, so lib/ must be up to date before the tests run.
 * Same steps as `pnpm run build`: compile, then replace the import aliases in lib/ by relative paths.
 */
export default function setup(): void {
    const projectDirectory = join(__dirname, "..");
    const tsc = join(projectDirectory, "node_modules", "typescript", "bin", "tsc");
    const tscAlias = join(projectDirectory, "node_modules", "tsc-alias", "dist", "bin", "index.js");
    for (const script of [tsc, tscAlias]) {
        execFileSync(process.execPath, [script, "-p", "tsconfig.build.json"], {cwd: projectDirectory, stdio: "inherit"});
    }
}
