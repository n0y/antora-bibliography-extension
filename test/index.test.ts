/* oxlint-disable typescript/no-unsafe-type-assertion -- the test double for the Antora context stores listeners of different events together */
import { describe, expect, it, vi } from 'vitest';
import { register } from '../src';
import { sharedCatalog } from '@bibliography/bibliography-catalog';
import type { AntoraEventName, AntoraEvents, AntoraExtensionContext, AntoraListener, Playbook } from '@typings/antora-types';
import { sampleBibliography, FakeContentCatalog } from './helpers';

function createContext() {
  const listeners = new Map<AntoraEventName, AntoraListener<AntoraEventName>[]>();
  const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
  const add: AntoraExtensionContext['on'] = (eventName, listener) => {
    listeners.set(eventName, [...(listeners.get(eventName) ?? []), listener as AntoraListener<AntoraEventName>]);
  };
  const context: AntoraExtensionContext = { getLogger: () => logger, on: add, once: add };
  const emit = async <Event extends AntoraEventName>(eventName: Event, variables: AntoraEvents[Event]): Promise<void> => {
    for (const listener of listeners.get(eventName) ?? []) {
      await listener(variables);
    }
  };
  return { context, emit, logger };
}

const component = (attributes?: Record<string, unknown>) => ({
  name: 'book',
  versions: [{ version: '1.0', ...(attributes && { asciidoc: { attributes } }) }],
});

const emitClassified = async (contentCatalog: FakeContentCatalog) => {
  const { context, emit, logger } = createContext();
  register.call(context, { config: {} });
  await emit('contentClassified', { contentCatalog });
  return logger;
};

describe('Antora extension', () => {
  it('adds the Asciidoctor extension to the playbook when the playbook is built', async () => {
    const { context, emit } = createContext();
    register.call(context, { config: {} });
    const playbook: Playbook = { asciidoc: { attributes: {}, extensions: ['some-other-extension'] } };
    await emit('playbookBuilt', { playbook });
    expect(playbook.asciidoc?.extensions).toHaveLength(2);
    expect(playbook.asciidoc?.extensions?.[0]).toBe('some-other-extension');
    expect(playbook.asciidoc?.extensions?.[1]).toMatch(/asciidoctor-extension\.js$/);
  });

  it('creates the asciidoc section of the playbook if it does not exist', async () => {
    const { context, emit } = createContext();
    register.call(context, { config: {} });
    const playbook: Playbook = {};
    await emit('playbookBuilt', { playbook });
    expect(playbook.asciidoc?.extensions).toHaveLength(1);
  });

  it('does not add the Asciidoctor extension twice', async () => {
    const { context, emit } = createContext();
    register.call(context, { config: {} });
    const playbook: Playbook = { asciidoc: { extensions: [] } };
    await emit('playbookBuilt', { playbook });
    await emit('playbookBuilt', { playbook });
    expect(playbook.asciidoc?.extensions).toHaveLength(1);
  });

  it('loads the bibliography of each component when the content is aggregated', async () => {
    sharedCatalog.clear();
    const { context, emit } = createContext();
    register.call(context, { config: {} });
    await emit('contentAggregated', {
      playbook: { asciidoc: { attributes: {} } },
      contentAggregate: [{ name: 'book', version: '1.0', files: [{ path: 'bibliography.bib', contents: Buffer.from(sampleBibliography) }] }],
    });
    expect(sharedCatalog.get('book', '1.0')).toBeDefined();
  });

  it('warns when the bibliography file of a component is missing', async () => {
    sharedCatalog.clear();
    const { context, emit, logger } = createContext();
    register.call(context, { config: {} });
    await emit('contentAggregated', { playbook: {}, contentAggregate: [{ name: 'book', version: '1.0', files: [] }] });
    expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('bibliography.bib'));
    expect(sharedCatalog.get('book', '1.0')).toBeUndefined();
  });

  describe('bibliography page of a component (AE9, AE11)', () => {
    it('warns once per component version if the bibliography page does not exist', async () => {
      const logger = await emitClassified(new FakeContentCatalog({}, [component({ 'bibliography-page': 'missing.adoc' })]));
      expect(logger.warn).toHaveBeenCalledTimes(1);
      expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('missing.adoc'));
      expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('book'));
    });

    it('does not warn if the bibliography page exists in the module ROOT', async () => {
      const logger = await emitClassified(
        new FakeContentCatalog({ 'book:ROOT:bibliography.adoc': '/book/1.0/bibliography.html' }, [component({ 'bibliography-page': 'bibliography.adoc' })]),
      );
      expect(logger.warn).not.toHaveBeenCalled();
    });

    it('does not warn for a component without a bibliography page', async () => {
      const logger = await emitClassified(new FakeContentCatalog({}, [component({ 'bibliography-locale': 'de-DE' }), component()]));
      expect(logger.warn).not.toHaveBeenCalled();
    });

    it('accepts a module and a component in the resource ID', async () => {
      const pages = { 'book:guide:bibliography.adoc': '/book/1.0/guide/bibliography.html', 'other:ROOT:bibliography.adoc': '/other/1.0/bibliography.html' };
      const catalog = (page: string) => new FakeContentCatalog(pages, [component({ 'bibliography-page': page })]);
      expect((await emitClassified(catalog('guide:bibliography.adoc'))).warn).not.toHaveBeenCalled();
      expect((await emitClassified(catalog('other:ROOT:bibliography.adoc'))).warn).not.toHaveBeenCalled();
      expect((await emitClassified(catalog('guide:other.adoc'))).warn).toHaveBeenCalledTimes(1);
    });
  });
});
