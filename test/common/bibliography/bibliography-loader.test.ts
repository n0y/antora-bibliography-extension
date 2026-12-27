import { describe, expect, it, vi } from 'vitest';
import type { ContentBucket } from '@typings/antora-types';
import { BibliographyCatalog } from '@bibliography/bibliography-catalog';
import { BibliographyLoader } from '@bibliography/bibliography-loader';
import { sampleBibliography } from '@test/helpers';

const bibFile = (path: string, contents = sampleBibliography) => ({ path, contents: Buffer.from(contents) });

function createLoader() {
  const catalog = new BibliographyCatalog();
  const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
  return { catalog, logger, loader: new BibliographyLoader(catalog, logger) };
}

const idsOf = (catalog: BibliographyCatalog, component: string, version: string): string[] | undefined =>
  catalog.get(component, version)?.data.map((entry) => entry.id);

const bucket = (name: string, attributes: Record<string, unknown> | undefined, files: ContentBucket['files'], version = '1.0'): ContentBucket => ({
  name,
  version,
  ...(attributes && { asciidoc: { attributes } }),
  files,
});

describe('AE7: bibliography-database', () => {
  it('loads the file that the component attributes name, relative to the Antora repository', () => {
    const { catalog, loader } = createLoader();
    loader.load([bucket('book', { 'bibliography-database': 'literature.bib' }, [bibFile('literature.bib'), bibFile('bibliography.bib', '')])], {});
    expect(idsOf(catalog, 'book', '1.0')).toContain('Aa2017');
  });

  it('accepts a leading ./ as written in antora.yml', () => {
    const { catalog, loader } = createLoader();
    loader.load([bucket('book', { 'bibliography-database': './literatur.bib' }, [bibFile('literatur.bib')])], {});
    expect(catalog.get('book', '1.0')).toBeDefined();
  });

  it('accepts a file in a subdirectory', () => {
    const { catalog, loader } = createLoader();
    loader.load([bucket('book', { 'bibliography-database': 'refs/all.bib' }, [bibFile('refs/all.bib')])], {});
    expect(catalog.get('book', '1.0')).toBeDefined();
  });

  it('falls back to the attribute of the playbook when the component does not set it', () => {
    const { catalog, loader } = createLoader();
    loader.load([bucket('book', undefined, [bibFile('site.bib')])], { 'bibliography-database': 'site.bib' });
    expect(catalog.get('book', '1.0')).toBeDefined();
  });

  it('lets the component attribute win over the playbook attribute', () => {
    const { catalog, loader } = createLoader();
    loader.load([bucket('book', { 'bibliography-database': 'component.bib' }, [bibFile('component.bib'), bibFile('site.bib', '')])], {
      'bibliography-database': 'site.bib',
    });
    expect(idsOf(catalog, 'book', '1.0')).toContain('Aa2017');
  });

  it('ignores the soft-set marker @ at the end of the value', () => {
    expect(BibliographyLoader.databasePathOf({ 'bibliography-database': 'literatur.bib@' }, {})).toBe('literatur.bib');
  });

  it('keeps the bibliographies of several components and versions apart', () => {
    const { catalog, loader } = createLoader();
    loader.load(
      [
        bucket('a', undefined, [bibFile('bibliography.bib')]),
        bucket('b', undefined, [bibFile('bibliography.bib', '@book{Zz2000, author={Zz, Z}, title={T}, year={2000}}')]),
      ],
      {},
    );
    expect(idsOf(catalog, 'a', '1.0')).toContain('Aa2017');
    expect(idsOf(catalog, 'b', '1.0')).toEqual(['Zz2000']);
    expect(catalog.get('a', '2.0')).toBeUndefined();
  });
});

describe('AE14: the BibTeX files of a component, which a page can name', () => {
  it('keeps every .bib file of the component, not only the configured one', () => {
    const { catalog, loader } = createLoader();
    loader.load(
      [bucket('book', undefined, [bibFile('bibliography.bib', ''), bibFile('modules/ROOT/pages/near.bib'), bibFile('modules/ROOT/pages/x.adoc', '= X')])],
      {},
    );
    expect(catalog.getFile('book', '1.0', 'modules/ROOT/pages/near.bib')?.data.map((entry) => entry.id)).toContain('Aa2017');
    expect(catalog.getFile('book', '1.0', 'modules/ROOT/pages/x.adoc')).toBeUndefined();
    expect(catalog.getFile('book', '1.0', 'missing.bib')).toBeUndefined();
    expect(catalog.getFile('other', '1.0', 'modules/ROOT/pages/near.bib')).toBeUndefined();
  });

  it('normalizes the path that is asked for', () => {
    const { catalog, loader } = createLoader();
    loader.load([bucket('book', undefined, [bibFile('refs/all.bib')])], {});
    expect(catalog.getFile('book', '1.0', './refs/../refs/all.bib')).toBeDefined();
  });
});

describe('BibliographyLoader.databasePathOf', () => {
  it('defaults to bibliography.bib in the root of the Antora repository', () => {
    expect(BibliographyLoader.DEFAULT_DATABASE).toBe('bibliography.bib');
    expect(BibliographyLoader.databasePathOf(undefined, {})).toBe('bibliography.bib');
    expect(BibliographyLoader.databasePathOf({}, undefined)).toBe('bibliography.bib');
  });

  it('ignores values that are not a non-empty string', () => {
    expect(BibliographyLoader.databasePathOf({ 'bibliography-database': false }, { 'bibliography-database': '' })).toBe('bibliography.bib');
  });
});
