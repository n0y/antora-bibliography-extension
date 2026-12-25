import { posix as path } from 'node:path';

/** Paths of files in the virtual file system of Antora (always with forward slashes). */
export abstract class FilePaths {
  /** Normalizes the path (`./a/../b.bib` to `b.bib`) and converts backslashes to forward slashes. */
  static normalize(file: string): string {
    return path.normalize(file.replaceAll('\\', '/'));
  }
}
