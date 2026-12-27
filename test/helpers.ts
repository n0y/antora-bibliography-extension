/* oxlint-disable typescript/no-unsafe-type-assertion -- Asciidoctor.js has no types for the extension registry and the converted document */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import asciidoctorFactory from '@asciidoctor/core';
import { vi } from 'vitest';
import { CitationExtension } from '../src/asciidoctor-extension';
import { BibliographyCatalog } from '@bibliography/bibliography-catalog';
import { CitationRenderer, type RenderOptions } from '@bibliography/citation-renderer';
import type { CitationItem } from '@bibliography/citation-item';
import type { ComponentInfo, ContentCatalog, PageFile, ResourceContext } from '@typings/antora-types';

const asciidoctor = asciidoctorFactory();

export const fixturePath = (name: string): string => join(__dirname, 'fixtures', name);

export const sampleBibliography = readFileSync(fixturePath('bibliography.bib'), 'utf8');

/**
 * A content catalog with a few pages. A page is registered with its resource ID in full (`component:module:page.adoc`)
 * and the URL that it is published at. The catalog resolves a reference the way Antora does: a missing module is the
 * module of the context, and a missing component is the component of the context.
 */
export class FakeContentCatalog implements ContentCatalog {
  readonly #pages: ReadonlyMap<string, PageFile>;
  readonly #components: ComponentInfo[];

  constructor(pages: Record<string, string>, components: ComponentInfo[] = []) {
    this.#pages = new Map(Object.entries(pages).map(([id, url]) => [id, { pub: { url } }]));
    this.#components = components;
  }

  getComponents(): ComponentInfo[] {
    return this.#components;
  }

  resolvePage(reference: string, context: ResourceContext): PageFile | undefined {
    const parts = reference.split(':');
    const page = parts.at(-1) ?? '';
    const module = parts.length >= 2 ? parts.at(-2) : context.module;
    const component = parts.length >= 3 ? parts.at(-3) : context.component;
    return this.#pages.get(`${component}:${module}:${page}`);
  }
}

export interface ConvertOptions {
  /** Attributes of the component (`asciidoc.attributes` in antora.yml), as Antora passes them. */
  attributes?: Record<string, string>;
  component?: string;
  version?: string;
  /** The module of the page. Default: ROOT. */
  module?: string;
  /** The URL that the page is published at. Default: /test/1.0/index.html. */
  pageUrl?: string;
  /** The pages that exist in the site, by resource ID in full, with their URL. Default: none. */
  pages?: Record<string, string>;
  /** BibTeX of the component. Default: the sample bibliography. Use `null` for a component without bibliography. */
  bibliography?: string | null;
  /** Further BibTeX files of the component, by path relative to the component, which a page can name. */
  files?: Record<string, string>;
  /**
   * Attributes that Antora sets for the page only, such as `docfile` and `docdir` (relative to the component).
   * Unlike `attributes`, they are not attributes of the component.
   */
  documentAttributes?: Record<string, string>;
}

export interface ConvertResult {
  html: string;
  /** Messages that the extension logged through the Asciidoctor logger (what Antora forwards to its own logger). */
  warnings: string[];
  /** The options with which the extension called the renderer, one entry per rendered citation. */
  renderOptions: RenderOptions[];
  /** The citation item that the extension passed to the renderer, one entry per rendered citation. */
  renderedItems: CitationItem[];
  /** The options with which the extension called the renderer for the bibliography, one entry per bibliography. */
  bibliographyOptions: RenderOptions[];
}

/** Converts an AsciiDoc page the way Antora does: the extension is registered per page with the Antora context. */
export function convert(source: string, options: ConvertOptions = {}): ConvertResult {
  const {
    attributes = {},
    component = 'test',
    version = '1.0',
    module = 'ROOT',
    pageUrl = '/test/1.0/index.html',
    pages = {},
    bibliography = sampleBibliography,
    files = {},
    documentAttributes = {},
  } = options;
  const catalog = new BibliographyCatalog();
  if (bibliography !== null) {
    catalog.set(component, version, bibliography);
  }
  for (const [path, bibtex] of Object.entries(files)) {
    catalog.addFile(component, version, path, bibtex);
  }

  const renderer = new CitationRenderer();
  const render = vi.spyOn(renderer, 'render');
  const renderBibliography = vi.spyOn(renderer, 'renderBibliography');

  const memoryLogger = asciidoctor.MemoryLogger.create();
  asciidoctor.LoggerManager.setLogger(memoryLogger);

  const registry = asciidoctor.Extensions.create();
  new CitationExtension({
    component,
    version,
    module,
    pageUrl,
    componentAttributes: attributes,
    contentCatalog: new FakeContentCatalog(pages),
    catalog,
    renderer,
  }).register(registry as never);
  const html = asciidoctor.convert(source, {
    extension_registry: registry,
    attributes: { ...attributes, ...documentAttributes },
    safe: 'safe',
  }) as string;
  const warnings = memoryLogger.getMessages().map((message) => message.getText());
  return {
    html,
    warnings,
    renderOptions: render.mock.calls.map(([, , renderOptions]) => renderOptions),
    renderedItems: render.mock.calls.map(([, items]) => items),
    bibliographyOptions: renderBibliography.mock.calls.map(([, renderOptions]) => renderOptions),
  };
}
