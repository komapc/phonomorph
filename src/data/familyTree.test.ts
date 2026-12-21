import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FAMILY_TAGS } from './familyTags';
import { MIN_INDEXED_HUB_SHIFTS } from '../seo/hubSeo';
import { TREE_LINKS, TREE_NAMES, inFamily, parentFamily } from './familyTree';

const DIR = join(__dirname, '../../public/data/transformations');
const used = new Set<string>();
const tags: string[][] = [];
const labels = new Set<string>();
const shifts: { tags: string[]; families: string[] }[] = [];
for (const f of readdirSync(DIR).filter((f) => f.endsWith('.json'))) {
  const t = JSON.parse(readFileSync(join(DIR, f), 'utf8'));
  const families: string[] = (t.languageExamples || []).map((le: { languageFamily?: string }) => le.languageFamily).filter(Boolean);
  for (const f of families) {
    used.add(f);
    labels.add(f);
  }
  tags.push(t.tags || []);
  shifts.push({ tags: t.tags || [], families });
  for (const tag of t.tags || []) used.add(tag);
}

describe('family tree', () => {
  it('gives each subgroup one parent and has no cycles', () => {
    const subs = TREE_LINKS.map(([s]) => s);
    expect(subs.filter((s, i) => subs.indexOf(s) !== i)).toEqual([]);
    for (const start of TREE_NAMES) {
      const seen = new Set<string>();
      for (let n: string | undefined = start; n; n = parentFamily(n)) {
        expect(seen.has(n), `cycle at ${n}`).toBe(false);
        seen.add(n);
      }
    }
  });

  it('names subgroups as the data does', () => {
    // A misspelled subgroup would silently match nothing.
    expect(TREE_LINKS.map(([s]) => s).filter((s) => !used.has(s) && !TREE_LINKS.some(([, f]) => f === s))).toEqual([]);
  });

  it('keeps one name per family in the data', () => {
    expect(['Tai-Kadai', 'Tai–Kadai', 'Nakh-Daghestanian', 'Nakh-Dagestani'].filter((n) => used.has(n))).toEqual([]);
    expect(tags.filter((ts) => new Set(ts).size !== ts.length)).toEqual([]);
  });
});

describe('family hubs', () => {
  // Fails when a new family tag has no branch in the tree: its hub would list
  // shifts without a single word example.
  const names = [...new Set(shifts.flatMap((s) => s.tags))].filter((t) => labels.has(t) || FAMILY_TAGS.has(t));
  it.each(names)('%s has an example for some shift', (name) => {
    const hub = shifts.filter((s) => s.tags.includes(name));
    if (hub.length < MIN_INDEXED_HUB_SHIFTS) return;
    expect(hub.some((s) => s.families.some((f) => inFamily(f, name)))).toBe(true);
  });
});

describe('inFamily', () => {
  it.each([
    ['Germanic', 'Germanic'],
    ['West Germanic', 'Germanic'],
    ['Goidelic', 'Indo-European'],
    ['Ibero-Romance', 'Italic'],
    ['Lowland East Cushitic', 'Afroasiatic'],
    ['Central Semitic', 'Semitic'],
    ['Canaanite', 'Central Semitic'],
    ['Southwestern Tai', 'Kra-Dai'],
    ['Polynesian', 'Austronesian'],
    ['Vietic', 'Austroasiatic'],
    ['Southern Wakashan', 'Wakashan'],
    ['Toda-Kota', 'Dravidian'],
  ])('%s is in %s', (label, family) => expect(inFamily(label, family)).toBe(true));

  it.each([
    ['Greater Central Philippine', 'Central Philippine'],
    ['Balto-Slavic', 'Slavic'],
    ['Indo-European', 'Germanic'],
    ['Northwest Caucasian', 'Northeast Caucasian'],
    ['Munda', 'Mon-Khmer'],
    // Costa Rican Guatuso, not Votic of Ingria.
    ['Votic', 'Finnic'],
    [undefined, 'Slavic'],
  ])('%s is not in %s', (label, family) => expect(inFamily(label, family)).toBe(false));
});
