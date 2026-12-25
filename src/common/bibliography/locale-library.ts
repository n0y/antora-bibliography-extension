import { createRequire } from 'node:module';

/** Where the data of the locales that citation-js does not bring comes from. */
export interface LocaleSource {
  /** The data of the locale (in the format that citation-js registers), or undefined if the source does not have it. */
  get(code: string): unknown;
}

/**
 * The locales of the optional package `@manuscripts/csl-locales`. The package is an optional dependency of this
 * extension: without it, only the locales that citation-js brings are available.
 */
export class NpmLocaleSource implements LocaleSource {
  static readonly PACKAGE = '@manuscripts/csl-locales';

  readonly #packageName: string;
  /** The locales by code. Undefined until they are first needed, null if the package is not installed. */
  #locales: object | null | undefined;

  /** @param packageName - the package that has the locales, by code, as its main file (JSON) */
  constructor(packageName: string = NpmLocaleSource.PACKAGE) {
    this.#packageName = packageName;
  }

  #load(): object | null {
    if (this.#locales === undefined) {
      try {
        // The package is optional: when it is not installed, require throws and the library is empty.
        const loaded: unknown = createRequire(__filename)(this.#packageName);
        this.#locales = typeof loaded === 'object' ? loaded : null;
      } catch {
        this.#locales = null;
      }
    }
    return this.#locales;
  }

  get(code: string): unknown {
    const locales = this.#load();
    return locales !== null && Object.hasOwn(locales, code) ? Reflect.get(locales, code) : undefined;
  }
}

/** The locales that are not part of citation-js, from a source. */
export class LocaleLibrary {
  readonly #source: LocaleSource;

  constructor(source: LocaleSource = new NpmLocaleSource()) {
    this.#source = source;
  }

  /** The data of the locale with this code (for example `uk-UA`), or undefined if the library does not have it. */
  find(code: string): unknown {
    return this.#source.get(code);
  }
}
