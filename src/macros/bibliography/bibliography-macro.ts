import type { BibliographySelector } from '@bibliography/bibliography-selector';
import type { CitationRendering } from '@bibliography/citation-renderer';
import type { PageStates } from '@page/page-states';
import type { SettingsResolver } from '@page/settings-resolver';
import type { AsciidoctorNode, AsciidoctorRegistry, BlockMacroDsl } from '@typings/antora-types';

export interface BibliographyMacroOptions {
  /** The component of the page that is converted. */
  component: string;
  bibliographies: BibliographySelector;
  renderer: CitationRendering;
  pages: PageStates;
  settings: SettingsResolver;
}

/** The block macro `bibliography::[]`. It renders the whole bibliography, sorted alphabetically by author. */
export class BibliographyMacro {
  readonly #options: BibliographyMacroOptions;

  constructor(options: BibliographyMacroOptions) {
    this.#options = options;
  }

  register(registry: AsciidoctorRegistry): void {
    const render = (dsl: BlockMacroDsl, parent: AsciidoctorNode, target: string) => this.#render(dsl, parent, target);
    registry.blockMacro(function () {
      this.named('bibliography');
      this.process((parent, target) => render(this, parent, target));
    });
  }

  #render(dsl: BlockMacroDsl, parent: AsciidoctorNode, target: string): unknown {
    const { component, bibliographies, renderer, pages, settings } = this.#options;
    const document = parent.getDocument();
    if (target !== '') {
      pages.warnOnce(document, `bibliography::${target}[] is not supported, a target is ignored and the whole bibliography is rendered`);
    }
    const { bibliography, source } = bibliographies.select(document);
    if (!bibliography) {
      if (source === 'component') {
        pages.warnOnce(document, `Cannot render bibliography::[]: there is no bibliography for component ${component}`);
      }
      return dsl.createBlock(parent, 'pass', '');
    }
    return dsl.createBlock(parent, 'pass', renderer.renderBibliography(bibliography, settings.resolve(document)));
  }
}
