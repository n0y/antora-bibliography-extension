import type { BibliographyCatalog } from '@bibliography/bibliography-catalog';
import type { CitationRendering } from '@bibliography/citation-renderer';
import type { PageStates } from '@page/page-states';
import type { SettingsResolver } from '@page/settings-resolver';
import type { AsciidoctorNode, AsciidoctorRegistry, BlockMacroDsl } from '@typings/antora-types';

export interface BibliographyMacroOptions {
  /** The component version of the page that is converted. */
  component: string;
  version: string;
  catalog: BibliographyCatalog;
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
    const { component, version, catalog, renderer, pages, settings } = this.#options;
    const document = parent.getDocument();
    if (target !== '') {
      pages.warnOnce(document, `bibliography::${target}[] is not supported, a target is ignored and the whole bibliography is rendered`);
    }
    const bibliography = catalog.get(component, version);
    if (!bibliography) {
      pages.warnOnce(document, `Cannot render bibliography::[]: there is no bibliography for component ${component}`);
      return dsl.createBlock(parent, 'pass', '');
    }
    return dsl.createBlock(parent, 'pass', renderer.renderBibliography(bibliography, settings.resolve(document)));
  }
}
