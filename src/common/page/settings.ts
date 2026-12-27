import { CitationRenderer } from '@bibliography/citation-renderer';
import { AttributeValue } from '@helpers/attribute-value';
import { FilePaths } from '@helpers/file-paths';

/** The bibliography page that is configured, and where the setting comes from. */
export interface BibliographyPageSetting {
  /** The resource ID of the page, as written in the setting. It may leave out the module and the component. */
  reference: string;
  /** The module that a reference without module is resolved in. */
  module: string;
  source: 'page' | 'component';
}

/** The attributes of the document that is converted, as Asciidoctor has them when a macro runs. */
export interface DocumentAttributes {
  getAttribute(name: string): unknown;
}

/** The settings for one page. */
export class Settings {
  /** The path of a page relative to the component: the module and the path in the pages family. */
  static readonly #PAGE_PATH_RX = /^modules\/([^/]+)\/pages\/(.+)$/;

  readonly style: string;
  readonly locale: string;
  readonly bibliographyPage?: BibliographyPageSetting;
  /** The URL of the bibliography page, if it is configured and exists. Set by `withBibliographyPageUrl`. */
  readonly bibliographyPageUrl?: string;

  private constructor(style: string, locale: string, bibliographyPage?: BibliographyPageSetting, bibliographyPageUrl?: string) {
    this.style = style;
    this.locale = locale;
    this.bibliographyPage = bibliographyPage;
    this.bibliographyPageUrl = bibliographyPageUrl;
  }

  /**
   * The attributes of the document, then the defaults. Asciidoctor decides which value the document has: Antora passes
   * the attributes of the component (`antora.yml` or playbook) as hard-set attributes, which the page cannot change
   * unless the value ends with `@`. An attribute entry in the page applies from its position on.
   *
   * A bibliography page that the page sets is resolved in the module of the page. One of the component is resolved in
   * the module ROOT, because the setting belongs to the component and not to a page in one of its modules.
   */
  static resolve(document: DocumentAttributes, componentAttributes: Record<string, unknown> | undefined, pageModule: string): Settings {
    const page = Settings.#referenceOf(AttributeValue.text(document.getAttribute('bibliography-page')));
    let bibliographyPage: BibliographyPageSetting | undefined;
    if (page) {
      const ofComponent = page === Settings.#referenceOf(AttributeValue.text(componentAttributes?.['bibliography-page']));
      bibliographyPage = ofComponent ? { reference: page, module: 'ROOT', source: 'component' } : { reference: page, module: pageModule, source: 'page' };
    }
    return new Settings(
      AttributeValue.text(document.getAttribute('bibliography-style')) ?? CitationRenderer.DEFAULT_STYLE,
      AttributeValue.text(document.getAttribute('bibliography-locale')) ?? CitationRenderer.DEFAULT_LOCALE,
      bibliographyPage,
    );
  }

  /**
   * A bibliography page given as the path of a page in the component (`modules/<module>/pages/<page>`, as `{docfile}`
   * gives it) is converted to the resource ID `<module>:<page>`. Any other value is a resource ID already.
   */
  static #referenceOf(value: string | undefined): string | undefined {
    if (value === undefined) {
      return undefined;
    }
    const path = Settings.#PAGE_PATH_RX.exec(FilePaths.normalize(value));
    return path ? `${path[1]}:${path[2]}` : value;
  }

  withLocale(locale: string): Settings {
    return new Settings(this.style, locale, this.bibliographyPage, this.bibliographyPageUrl);
  }

  withStyle(style: string): Settings {
    return new Settings(style, this.locale, this.bibliographyPage, this.bibliographyPageUrl);
  }

  withBibliographyPageUrl(url: string): Settings {
    return new Settings(this.style, this.locale, this.bibliographyPage, url);
  }
}
