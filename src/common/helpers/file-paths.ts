import {posix as path} from "node:path";

/** Paths of files in the virtual file system of Antora (always with forward slashes). */
export class FilePaths {
    private constructor() {}

    /** Normalizes the path (`./a/../b.bib` to `b.bib`) and converts backslashes to forward slashes. */
    static normalize(file: string): string {
        return path.normalize(file.replaceAll("\\", "/"));
    }
}
