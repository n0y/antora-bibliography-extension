import { describe, expect, it, vi } from 'vitest';
import { register as registerAntoraExtension } from '../src/index';
import { register as registerAsciidoctorExtension } from '../src/asciidoctor-extension';
import type { AntoraExtensionContext } from '@typings/antora-types';

// Same pattern as REGISTER_FUNCTION_RX in @antora/asciidoc-loader (lib/config/resolve-asciidoc-config.js), written
// without its redundant outer group.
const ANTORA_REGISTER_FUNCTION_RX = /^(?:function(?:\s+\w+)?\s*)?\(\s*registry\s*[,)]/;

function createContext() {
  const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
  const getLogger = vi.fn(() => logger);
  const context: AntoraExtensionContext = { getLogger, on: vi.fn(), once: vi.fn() };
  return { context, getLogger };
}

describe('project scaffold', () => {
  it('registers the Antora extension without options', () => {
    const { context, getLogger } = createContext();
    registerAntoraExtension.call(context, { config: {} });
    expect(getLogger).toHaveBeenCalledWith('antora-bibliography-extension');
  });

  it('rejects unknown options of the Antora extension', () => {
    expect(() => registerAntoraExtension.call(createContext().context, { config: { foo: 1, bar: 2 } })).toThrow(
      'Unrecognized options specified for antora-bibliography-extension: foo, bar',
    );
  });

  it('exports an Asciidoctor extension function that Antora accepts as scoped extension', () => {
    const source = registerAsciidoctorExtension.toString();
    expect(registerAsciidoctorExtension.length).toBeGreaterThan(0);
    expect(source.replace(/^async\s+/, '')).toMatch(ANTORA_REGISTER_FUNCTION_RX);
  });
});
