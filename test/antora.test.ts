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
 * `contentAggregated` and the per-page registration of the Asciidoctor extension.
 */
const require = createRequire(__filename);
const generateSite = require('@antora/site-generator') as (args: string[], env?: NodeJS.ProcessEnv) => Promise<void>;

const fixtures = join(__dirname, 'fixtures', 'site');
const extension = join(__dirname, '..', 'lib', 'index.js');
const yamlPath = (path: string): string => JSON.stringify(path.replaceAll('\\', '/'));

let workDirectory: string;
let indexHtml: string;
let bibliographyHtml: string;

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
      'ui:',
      '  bundle:',
      `    url: ${yamlPath(join(fixtures, 'ui'))}`,
      'output:',
      `  dir: ${yamlPath(join(workDirectory, 'site'))}`,
      'runtime:',
      '  quiet: true',
      `  cache_dir: ${yamlPath(join(workDirectory, 'cache'))}`,
      '',
    ].join('\n'),
  );
  await generateSite(['--playbook', playbook], { ...process.env, CI: 'true' });
  indexHtml = readFileSync(join(workDirectory, 'site', 'test', 'index.html'), 'utf8');
  bibliographyHtml = readFileSync(join(workDirectory, 'site', 'test', 'bibliography.html'), 'utf8');
}, 120_000);

afterAll(() => {
  if (workDirectory) rmSync(workDirectory, { recursive: true, force: true });
});

describe('Antora build with the extension', () => {
  it('renders citations with the bibliography named in antora.yml (AE1, AE5, AE7)', () => {
    expect(indexHtml).toContain('A citation (Aa, 2017) and another one (Bb &#38; Cc, 2018).');
  });

  it('renders citations in included partials', () => {
    expect(indexHtml).toContain('A citation in an included partial (Newell, 1991).');
  });

  it('renders groups with locators and several groups in one paragraph, also in included partials (AE2, AE3)', () => {
    const group = '(Aa, 2017; Bb &#38; Cc, 2018; Newell, 1991';
    expect(indexHtml).toContain(`A group of three sources in an included partial ${group}, p. 7), then another one ${group}) in the same paragraph.`);
  });

  it('renders the whole bibliography sorted by author with an anchor per entry (AE6)', () => {
    const ids = [...bibliographyHtml.matchAll(/data-csl-entry-id="([^"]+)"/g)].map(([, id]) => id);
    expect(ids).toEqual(['Aa2017', 'Bb2018', 'newell_motor_1991']);
    expect(bibliographyHtml).toContain('id="cite-newell_motor_1991"');
  });
});
