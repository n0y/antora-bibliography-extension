import { CitationRenderer } from '@bibliography/citation-renderer';
import { AttributeValue } from '@helpers/attribute-value';
import type { PageHeader } from './page-header';

/** The bibliography page that is configured, and where the setting comes from. */
export interface BibliographyPageSetting {
  /** The resource ID of the page, as written in the setting. It may leave out the module and the component. */
  reference: string;
  /** The module that a reference without module is resolved in. */
  module: string;
  source: 'header' | 'component';
}

/** The settings for one page. */
export class Settings {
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
   * The page header wins over the attributes of the component (`antora.yml` or playbook), and these win over the
   * defaults.
   *
   * A bibliography page in the page header is resolved in the module of the page. One in the attributes of the component
   * is resolved in the module ROOT, because the setting belongs to the component and not to a page in one of its modules.
   */
  static resolve(componentAttributes: Record<string, unknown> | undefined, header: PageHeader, pageModule: string): Settings {
    const fromHeader = AttributeValue.text(header.get('bibliography-page'));
    const fromComponent = AttributeValue.text(componentAttributes?.['bibliography-page']);
    let bibliographyPage: BibliographyPageSetting | undefined;
    if (fromHeader) bibliographyPage = { reference: fromHeader, module: pageModule, source: 'header' };
    else if (fromComponent) bibliographyPage = { reference: fromComponent, module: 'ROOT', source: 'component' };

    return new Settings(
      AttributeValue.text(header.get('bibliography-style')) ??
        AttributeValue.text(componentAttributes?.['bibliography-style']) ??
        CitationRenderer.DEFAULT_STYLE,
      AttributeValue.text(header.get('bibliography-locale')) ??
        AttributeValue.text(componentAttributes?.['bibliography-locale']) ??
        CitationRenderer.DEFAULT_LOCALE,
      bibliographyPage,
    );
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
