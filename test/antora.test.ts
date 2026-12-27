/* oxlint-disable typescript/no-unsafe-type-assertion -- @antora/site-generator has no types */
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/**
 * Runs a real Antora build on test/fixtures/site with the compiled extension (lib/, built by global-setup.ts).
 * This guards the wiring that unit tests cannot see: registration in `playbookBuilt`, reading the bibliography in
 * `contentAggregated`, the check of the bibliography page in `contentClassified`, the per-page registration of the
 * Asciidoctor extension and the links between the pages.
 *
 * The site has three components:
 * - `test`: the bibliography is named in antora.yml (`literatur.bib`), no bibliography page, style apa.
 * - `linked`: the default bibliography (`bibliography.bib`), a bibliography page, style harvard1.
 * - `broken`: no bibliography file and a bibliography page that does not exist.
 * - `ukrainian`: the locale uk-UA, which citation-js does not bring (it comes from @manuscripts/csl-locales), and a page
 *   with its own bibliography next to it ({docdir}) that is its own bibliography page ({docfile}).
 */
const require = createRequire(__filename);
const generateSite = require('@antora/site-generator') as (args: string[], env?: NodeJS.ProcessEnv) => Promise<void>;

const fixtures = join(__dirname, 'fixtures', 'site');
const extension = join(__dirname, '..', 'lib', 'index.js');
const yamlPath = (path: string): string => JSON.stringify(path.replaceAll('\\', '/'));

let workDirectory: string;
const html: Record<string, string> = {};
let warnings: { name: string; msg: string }[];

const page = (path: string): string => readFileSync(join(workDirectory, 'site', path), 'utf8');

beforeAll(async () => {
  workDirectory = mkdtempSync(join(tmpdir(), 'antora-bibliography-'));
  // Antora only reads content from git repositories, so the fixture is copied to a temporary repository.
  const contentDirectory = join(workDirectory, 'content');
  cpSync(join(fixtures, 'content'), contentDirectory, { recursive: true });
  const git = (...args: string[]) =>
    execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.org', ...args], { cwd: contentDirectory, stdio: 'pipe' });
  git('init', '--quiet');
  git('add', '.');
  git('commit', '--quiet', '-m', 'fixture');

  const playbook = join(workDirectory, 'antora-playbook.yml');
  const logFile = join(workDirectory, 'antora.log');
  writeFileSync(
    playbook,
    [
      'site:',
      '  title: Test',
      '  start_page: test::index.adoc',
      'antora:',
      '  extensions:',
      `    - ${yamlPath(extension)}`,
      'content:',
      '  sources:',
      `    - url: ${yamlPath(contentDirectory)}`,
      '      branches: HEAD',
      '      start_paths: test, linked, broken, ukrainian',
      'ui:',
      '  bundle:',
      `    url: ${yamlPath(join(fixtures, 'ui'))}`,
      'output:',
      `  dir: ${yamlPath(join(workDirectory, 'site'))}`,
      'runtime:',
      '  quiet: true',
      `  cache_dir: ${yamlPath(join(workDirectory, 'cache'))}`,
      '  log:',
      '    level: warn',
      '    format: json',
      '    destination:',
      `      file: ${yamlPath(logFile)}`,
      '',
    ].join('\n'),
  );
  await generateSite(['--playbook', playbook], { ...process.env, CI: 'true' });
  for (const path of [
    'test/index.html',
    'test/bibliography.html',
    'linked/index.html',
    'linked/bibliography.html',
    'linked/override.html',
    'linked/guide/guide.html',
    'broken/index.html',
    'ukrainian/index.html',
    'ukrainian/own.html',
  ]) {
    html[path] = page(path);
  }
  warnings = readFileSync(logFile, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as { name: string; msg: string });
}, 120_000);

afterAll(() => {
  if (workDirectory) {
    rmSync(workDirectory, { recursive: true, force: true });
  }
});

const link = (id: string, text: string, href = 'bibliography.html'): string => `<a href="${href}#cite-${id}" class="xref page">${text}</a>`;

describe('Antora build with the extension: component test (bibliography named in antora.yml)', () => {
  it('renders citations with the bibliography named in antora.yml (AE1, AE5, AE7)', () => {
    expect(html['test/index.html']).toContain('A citation (Aa, 2017) and another one (Bb &#38; Cc, 2018).');
  });

  it('renders citations in included partials', () => {
    expect(html['test/index.html']).toContain('A citation in an included partial (Newell, 1991).');
  });

  it('renders several citations with a locator in one paragraph of an included partial, next to a hard line break (AE2)', () => {
    expect(html['test/index.html']).toContain(
      'Several citations with a locator in an included partial (Aa, 2017) (Bb &#38; Cc, 2018) (Newell, 1991, p. 7), and a hard line break<br>',
    );
    expect(html['test/index.html']).toContain('in the same paragraph (Aa, 2017).');
  });

  it('renders the whole bibliography sorted by author as a definition list with an anchor per entry (AE6)', () => {
    const ids = [...html['test/bibliography.html'].matchAll(/data-csl-entry-id="([^"]+)"/g)].map(([, id]) => id);
    expect(ids).toEqual(['Aa2017', 'Bb2018', 'newell_motor_1991']);
    expect(html['test/bibliography.html']).toContain('<dt id="cite-newell_motor_1991">(Newell, 1991)</dt>');
  });

  it('does not link citations without a bibliography page (AE9)', () => {
    expect(html['test/index.html']).not.toContain('class="xref page"');
  });
});

describe('Antora build with the extension: component linked (default bibliography, bibliography page, style)', () => {
  it('loads bibliography.bib from the root of the Antora repository without configuration (AE4)', () => {
    expect(html['linked/index.html']).not.toContain('cite-unknown');
    expect(html['linked/index.html']).toContain('(Aa, 2017)');
  });

  it('renders the style of antora.yml (AE8)', () => {
    expect(html['linked/index.html']).toContain('Bb and Cc, 2018');
    expect(html['linked/bibliography.html']).toContain('<dt id="cite-Bb2018">(Bb and Cc, 2018)</dt>');
  });

  it('lets the page override a soft-set style, but not a hard-set bibliography page (AE8, AE9)', () => {
    expect(html['linked/override.html']).toContain(link('Bb2018', '(Bb &#38; Cc, 2018)'));
  });

  it('links a citation to the entry on the bibliography page (AE9)', () => {
    expect(html['linked/index.html']).toContain(`A citation ${link('Aa2017', '(Aa, 2017)')} and another one ${link('Bb2018', '(Bb and Cc, 2018)')}.`);
  });

  it('links to the entry on the same page with the fragment only (AE9)', () => {
    expect(html['linked/bibliography.html']).toContain(link('Bb2018', '(Bb and Cc, 2018)', ''));
  });

  it('finds the bibliography page of the component in the module ROOT from another module (AE9)', () => {
    expect(html['linked/guide/guide.html']).toContain(link('Aa2017', '(Aa, 2017)', '../bibliography.html'));
  });
});

describe('Antora build with the extension: component ukrainian (locale from @manuscripts/csl-locales)', () => {
  it('renders the citations in uk-UA without a warning (AE13)', () => {
    expect(html['ukrainian/index.html']).toContain('Two authors (Bb і Cc, 2018) and a locator (Aa, 2017, с. 4).');
    expect(html['ukrainian/index.html']).not.toContain('cite-unknown');
  });

  it('renders the bibliography in uk-UA (AE13)', () => {
    expect(html['ukrainian/index.html']).toContain('<dt id="cite-Bb2018">(Bb і Cc, 2018)</dt>');
  });

  it('does not warn about the locale', () => {
    expect(warnings.filter(({ msg }) => msg.includes('uk-UA'))).toEqual([]);
  });

  it('uses a bibliography next to the page with {docdir}, and links to the anchors on the page with {docfile} (AE14, AE15)', () => {
    expect(html['ukrainian/own.html']).toContain('<a href="#cite-Own2021" class="xref page">(Ow, 2021)</a>');
    expect(html['ukrainian/own.html']).toContain('<dt id="cite-Own2021">(Ow, 2021)</dt>');
    expect(html['ukrainian/own.html']).not.toContain('cite-Aa2017');
  });
});

describe('Antora build with the extension: component broken (no bibliography, missing bibliography page)', () => {
  it('renders a placeholder for each citation (AE11, AE12)', () => {
    expect(html['broken/index.html']).toContain('<span class="cite-unknown">[Aa2017?]</span> and <span class="cite-unknown">[Bb2018?]</span>');
  });

  it('warns once that the bibliography file is missing (AE11)', () => {
    const missing = warnings.filter(({ msg }) => msg.includes('Bibliography file bibliography.bib not found'));
    expect(missing).toHaveLength(1);
    expect(missing[0]?.msg).toContain('broken');
  });

  it('warns once that the bibliography page is missing (AE11)', () => {
    const missing = warnings.filter(({ msg }) => msg.includes("'missing.adoc'"));
    expect(missing).toHaveLength(1);
    expect(missing[0]?.msg).toContain('broken');
  });

  it('warns once per page that there is no bibliography (AE11)', () => {
    expect(warnings.filter(({ msg }) => msg.includes('no bibliography'))).toHaveLength(1);
  });

  it('does not warn about the components that are fine', () => {
    expect(warnings).toHaveLength(3);
  });
});
