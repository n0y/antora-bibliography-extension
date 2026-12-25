import { CitationRenderer, type CitationRendering } from '@bibliography/citation-renderer';
import type { AsciidoctorNode } from '@typings/antora-types';
import type { PageStates } from './page-states';
import { Settings } from './settings';

/** The settings of a page, checked: an unknown locale is reported once and replaced by the default. */
export class SettingsResolver {
  readonly #componentAttributes: Record<string, unknown> | undefined;
  readonly #renderer: CitationRendering;
  readonly #pages: PageStates;

  constructor(componentAttributes: Record<string, unknown> | undefined, renderer: CitationRendering, pages: PageStates) {
    this.#componentAttributes = componentAttributes;
    this.#renderer = renderer;
    this.#pages = pages;
  }

  /** The settings for the page of the document. */
  resolve(document: AsciidoctorNode): Settings {
    const settings = Settings.resolve(this.#componentAttributes, this.#pages.headerOf(document));
    if (this.#renderer.isKnownLocale(settings.locale)) return settings;
    this.#pages.warnOnce(document, `Unknown bibliography-locale '${settings.locale}', using ${CitationRenderer.DEFAULT_LOCALE}`);
    return settings.withLocale(CitationRenderer.DEFAULT_LOCALE);
  }
}
