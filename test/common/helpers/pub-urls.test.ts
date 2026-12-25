import { describe, expect, it } from 'vitest';
import { PubUrls } from '@helpers/pub-urls';

describe('PubUrls.relative', () => {
  it('links to a page in the same directory by its file name', () => {
    expect(PubUrls.relative('/c/1.0/index.html', '/c/1.0/bibliography.html')).toBe('bibliography.html');
  });

  it('links to a page in a parent directory', () => {
    expect(PubUrls.relative('/c/1.0/a/b/page.html', '/c/1.0/bibliography.html')).toBe('../../bibliography.html');
  });

  it('links to a page in a subdirectory', () => {
    expect(PubUrls.relative('/c/1.0/index.html', '/c/1.0/refs/bibliography.html')).toBe('refs/bibliography.html');
  });

  it('links to a page of another component', () => {
    expect(PubUrls.relative('/c/1.0/index.html', '/other/2.0/bibliography.html')).toBe('../../other/2.0/bibliography.html');
  });

  it('returns an empty path for the same page, so that only the fragment remains', () => {
    expect(PubUrls.relative('/c/1.0/bibliography.html', '/c/1.0/bibliography.html')).toBe('');
  });

  it('returns the target unchanged if the source is not known', () => {
    expect(PubUrls.relative(undefined, '/c/1.0/bibliography.html')).toBe('/c/1.0/bibliography.html');
  });

  it('works for URLs without a file extension', () => {
    expect(PubUrls.relative('/c/1.0/a/', '/c/1.0/b/')).toBe('../b/');
  });
});
