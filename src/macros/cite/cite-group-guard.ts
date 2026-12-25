import { OpalNode } from '@helpers/opal-node';
import type { AsciidoctorDocument, AsciidoctorRegistry } from '@typings/antora-types';

/**
 * Protects citation groups, `cite:[a]+[b]+[c]`, from the passthrough of Asciidoctor.
 *
 * Asciidoctor treats the text between two plus signs as a passthrough and extracts it before it processes macros.
 * A group with three sources, two groups in one paragraph, or a group and a `+` somewhere after it in the paragraph
 * therefore lose their sources or even swallow text.
 *
 * A tree processor runs after Asciidoctor has parsed the page and resolved the includes (also the partials of Antora),
 * and before the substitutions. It replaces the plus signs between the sources of a group by a control character, which
 * the citation parser accepts as a separator. A postprocessor turns the control character that is left in the output
 * (an escaped group, which Asciidoctor does not process as a macro) back into a plus sign.
 */
export class CiteGroupGuard {
  /** Replaces `]+[` between the sources of a group. */
  static readonly SEPARATOR = '\u0001';

  /** A group: `cite:[...]` followed by one or more `+[...]`. A leading backslash escapes the macro and is kept. */
  static readonly #GROUP_RX = /cite:\[[^\]]*](?:\+\[[^\]]*])+/g;

  /** Replaces the plus signs between the sources of every group in the text. */
  static protect(text: string): string {
    return text.replaceAll(CiteGroupGuard.#GROUP_RX, (group) => group.replaceAll(']+[', `]${CiteGroupGuard.SEPARATOR}[`));
  }

  register(registry: AsciidoctorRegistry): void {
    registry.treeProcessor(function () {
      this.process((document: AsciidoctorDocument) => {
        for (const node of document.findBy()) {
          OpalNode.rewriteText(node, (text) => CiteGroupGuard.protect(text));
        }
        return document;
      });
    });
    registry.postprocessor(function () {
      this.process((_document, output) => output.replaceAll(CiteGroupGuard.SEPARATOR, '+'));
    });
  }
}
