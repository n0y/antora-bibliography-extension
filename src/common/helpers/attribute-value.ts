/** The value of an AsciiDoc attribute as Antora or Asciidoctor hands it over (from `antora.yml`, the playbook or the page). */
export abstract class AttributeValue {
  /**
   * The text of the attribute without whitespace around it and without the soft-set marker `@` at the end.
   * Undefined for a value that is not a string (unset or `false`) or that is empty.
   */
  static text(attribute: unknown): string | undefined {
    if (typeof attribute !== 'string') {
      return undefined;
    }
    const value = attribute.trim().replace(/@$/, '').trim();
    return value === '' ? undefined : value;
  }
}
