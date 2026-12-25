import { describe, expect, it } from 'vitest';
import { convert } from '@test/helpers';

/** Ids of the entries in the order in which they appear in the HTML. */
function idsInOrder(html: string): string[] {
  return [...html.matchAll(/data-csl-entry-id="([^"]+)"/g)].map(([, id]) => id);
}

describe('AE6: bibliography::[] renders the whole bibliography', () => {
  it('renders every entry of the bibliography, also the ones that are not cited', () => {
    const { html, warnings } = convert('= Page\n\nbibliography::[]');
    expect(idsInOrder(html).toSorted()).toEqual(['Aa2017', 'Bb2018', 'Dd2019', 'gabbett_game-based_2009', 'newell_motor_1991']);
    expect(warnings).toEqual([]);
  });

  it('renders entries without any citation on the page', () => {
    const { html } = convert('= Page\n\nNo citation here.\n\nbibliography::[]');
    expect(idsInOrder(html)).toHaveLength(5);
  });

  it('sorts the entries alphabetically by author', () => {
    const { html } = convert('= Page\n\nbibliography::[]');
    expect(idsInOrder(html)).toEqual(['Aa2017', 'Bb2018', 'Dd2019', 'gabbett_game-based_2009', 'newell_motor_1991']);
  });

  it('sorts by author, not by the order in the BibTeX file', () => {
    const bibliography = [
      '@book{zz, author={Zz, Z}, title={Last}, year={2000}}',
      '@book{mm, author={Mm, M}, title={Middle}, year={2000}}',
      '@book{aa, author={Aa, A}, title={First}, year={2000}}',
    ].join('\n');
    const { html } = convert('= Page\n\nbibliography::[]', { bibliography });
    expect(idsInOrder(html)).toEqual(['aa', 'mm', 'zz']);
  });

  it('renders the entries in APA', () => {
    const { html } = convert('= Page\n\nbibliography::[]');
    expect(html).toContain('Aa, A. (2017). <i>The First Book</i>. First Publisher.');
    expect(html).toContain('Bb, B., &#38; Cc, C. (2018). <i>The Second Book</i>. Second Publisher.');
  });

  it('renders a definition list: the citation as the term, the reference as the definition', () => {
    const { html } = convert('= Page\n\nbibliography::[]');
    expect(html).toContain('<dl class="csl-bib-body">');
    expect(html).toContain('<dt id="cite-Aa2017">(Aa, 2017)</dt>');
    expect(html).toContain('<dt id="cite-Dd2019">(Dd et al., 2019)</dt>');
    expect(html).toContain('<dt id="cite-newell_motor_1991">(Newell, 1991)</dt>');
    const term = html.indexOf('<dt id="cite-Aa2017">');
    const definition = html.indexOf('<dd data-csl-entry-id="Aa2017"');
    const nextTerm = html.indexOf('<dt id="cite-Bb2018">');
    expect(term).toBeLessThan(definition);
    expect(definition).toBeLessThan(nextTerm);
  });

  it('shows the same citation in the term as in the text', () => {
    const { html } = convert('= Page\n\nSee cite:[Bb2018].\n\nbibliography::[]');
    expect(html).toContain('See (Bb &#38; Cc, 2018).');
    expect(html).toContain('<dt id="cite-Bb2018">(Bb &#38; Cc, 2018)</dt>');
  });

  it('gives each term an anchor that a citation can link to', () => {
    const { html } = convert('= Page\n\nbibliography::[]');
    expect(html).toContain('id="cite-Aa2017"');
    expect(html).toContain('id="cite-gabbett_game-based_2009"');
  });

  it('renders the bibliography at the place of the macro', () => {
    const { html } = convert('= Page\n\nBefore.\n\nbibliography::[]\n\nAfter.');
    expect(html.indexOf('Before.')).toBeLessThan(html.indexOf('csl-bib-body'));
    expect(html.indexOf('csl-bib-body')).toBeLessThan(html.indexOf('After.'));
  });

  it('uses the style and the locale of the page', () => {
    const { bibliographyOptions } = convert('= Page\n:bibliography-locale: de-DE\n\nbibliography::[]');
    expect(bibliographyOptions).toEqual([{ style: 'apa', locale: 'de-DE' }]);
  });

  it('warns about an unknown locale and falls back to en-US', () => {
    const { bibliographyOptions, warnings } = convert('= Page\n\nbibliography::[]', { attributes: { 'bibliography-locale': 'xx-XX' } });
    expect(bibliographyOptions).toEqual([{ style: 'apa', locale: 'en-US' }]);
    expect(warnings.filter((warning) => warning.includes('xx-XX'))).toHaveLength(1);
  });

  it('does not render a bibliography in a listing block', () => {
    const { html } = convert('= Page\n\n----\nbibliography::[]\n----');
    expect(html).toContain('bibliography::[]');
    expect(idsInOrder(html)).toEqual([]);
  });

  it('warns about a target, which is not supported, and renders the bibliography', () => {
    const { html, warnings } = convert('= Page\n\nbibliography::other[]');
    expect(idsInOrder(html)).toHaveLength(5);
    expect(warnings.some((warning) => warning.includes('other'))).toBe(true);
  });

  it('warns and renders nothing if the component has no bibliography', () => {
    const { html, warnings } = convert('= Page\n\nbibliography::[]', { bibliography: null });
    expect(idsInOrder(html)).toEqual([]);
    expect(warnings).toHaveLength(1);
  });

  it('renders an empty bibliography without entries', () => {
    const { html, warnings } = convert('= Page\n\nbibliography::[]', { bibliography: ' ' });
    expect(idsInOrder(html)).toEqual([]);
    expect(warnings).toEqual([]);
  });
});
