import { describe, it, expect } from 'vitest';
import { hubExamples, hubSample, inFamily } from './hubExamples';
import type { Transformation } from './loader';

const entry = (language: string, languageFamily: string, words: string[], extra = {}) => ({
  language,
  languageFamily,
  examples: words.map((w) => ({ from: `*${w}`, to: w })),
  ...extra,
});
const shift = (...languageExamples: ReturnType<typeof entry>[]) => ({ languageExamples }) as Pick<Transformation, 'languageExamples'>;

describe('hubExamples', () => {
  it('shows a language hub only its own words, and the label only when it differs', () => {
    const t = shift(
      entry('Latin to Spanish', 'Romance', ['a']),
      entry('Spanish', 'Romance', ['b']),
      entry('French', 'Romance', ['c'])
    );
    expect(hubExamples('language', 'Spanish', t)).toEqual([
      { language: 'Latin to Spanish', from: '*a', to: 'a' },
      { from: '*b', to: 'b' },
    ]);
  });

  it('takes one example per language before a second from the same one', () => {
    const t = shift(entry('Gothic', 'Germanic', ['a', 'b']), entry('English', 'West Germanic', ['c']));
    expect(hubExamples('family', 'Germanic', t).map((e) => e.to)).toEqual(['a', 'c']);
  });

  it('leaves a family hub without examples from other families', () => {
    expect(hubExamples('family', 'Indo-European', shift(entry('Irish', 'Goidelic', ['a'])))).toEqual([]);
  });

  it('prefers historical changes and marks synchronic entries', () => {
    const allo = entry('Danish', 'North Germanic', ['a'], { isAllophone: true });
    const free = entry('Dutch', 'West Germanic', ['b'], { isAllophone: true, variation: 'free' });
    expect(hubExamples('process', 'Lenition', shift(allo, entry('Welsh', 'Brythonic', ['c'])))[0].to).toBe('c');
    expect(hubExamples('family', 'Germanic', shift(allo, free)).map((e) => e.kind)).toEqual(['allophone', 'free']);
  });
});

describe('inFamily', () => {
  it('accepts the family and subgroups named after it', () => {
    expect(inFamily('Germanic', 'Germanic')).toBe(true);
    expect(inFamily('West Germanic', 'Germanic')).toBe(true);
  });
  it('rejects wider groups, compounds and missing labels', () => {
    expect(inFamily('Greater Central Philippine', 'Central Philippine')).toBe(false);
    expect(inFamily('Balto-Slavic', 'Slavic')).toBe(false);
    expect(inFamily(undefined, 'Slavic')).toBe(false);
  });
});

describe('hubSample', () => {
  it('quotes the first example short enough for a description', () => {
    const long = 'x'.repeat(100);
    const shifts = [
      { id: 'p_to_f', name: 'Lenition', pair: '[p] → [f]', examples: [{ from: long, to: 'a' }] },
      { id: 't_to_d', name: 'Voicing', pair: '[t] → [d]', examples: [{ from: '*ata', to: 'ada' }] },
    ];
    expect(hubSample(shifts)).toBe('[t] → [d]: *ata → ada');
    expect(hubSample([{ id: 'p_to_f', name: 'Lenition' }])).toBeUndefined();
  });
});
