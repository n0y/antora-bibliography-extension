import { CitationRenderer, type CitationRendering } from '@bibliography/citation-renderer';
import type { AsciidoctorNode } from '@typings/antora-types';
import type { BibliographyPageResolver } from './bibliography-page-resolver';
import type { PageStates } from './page-states';
import { Settings } from './settings';

export interface SettingsResolverOptions {
  /** The attributes of the component (`asciidoc.attributes` of `antora.yml` merged with the playbook). */
  componentAttributes: Record<string, unknown> | undefined;
  /** The module of the page that is converted. */
  module: string;
  renderer: CitationRendering;
  pages: PageStates;
  bibliographyPages: BibliographyPageResolver;
}

/**
 * The settings of a page, checked: an unknown locale or style is reported once and replaced by the default, and the
 * bibliography page is looked up.
 */
export class SettingsResolver {
  readonly #options: SettingsResolverOptions;

  constructor(options: SettingsResolverOptions) {
    this.#options = options;
  }

  /** The settings for the page of the document. */
  resolve(document: AsciidoctorNode): Settings {
    const { componentAttributes, module, renderer, pages, bibliographyPages } = this.#options;
    let settings = Settings.resolve(componentAttributes, pages.headerOf(document), module);

    if (!renderer.isKnownLocale(settings.locale)) {
      pages.warnOnce(document, `Unknown bibliography-locale '${settings.locale}', using ${CitationRenderer.DEFAULT_LOCALE}`);
      settings = settings.withLocale(CitationRenderer.DEFAULT_LOCALE);
    }
    if (!renderer.isKnownStyle(settings.style)) {
      pages.warnOnce(document, `Unknown bibliography-style '${settings.style}', using ${CitationRenderer.DEFAULT_STYLE}`);
      settings = settings.withStyle(CitationRenderer.DEFAULT_STYLE);
    }

    const page = settings.bibliographyPage;
    if (page) {
      const url = bibliographyPages.urlOf(page.reference, page.module);
      if (url) {
        settings = settings.withBibliographyPageUrl(url);
      } else if (page.source === 'header') {
        // A page of the component that does not exist is reported once for the whole build (see BibliographyPageChecker).
        pages.warnOnce(document, `bibliography-page '${page.reference}' of this page not found`);
      }
    }
    return settings;
  }
}
