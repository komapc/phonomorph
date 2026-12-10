import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { languageNames, hubLanguage } from './languageNames';

describe('languageNames', () => {
  it.each([
    ['Icelandic', ['Icelandic']],
    ['Swabian (Horb)', ['Horb Swabian']],
    ['Japanese (Tokyo)', ['Japanese']],
    ['English (Received Pronunciation)', ['English']],
    ['Proto-Nakh to Ingush', ['Ingush']],
    ['Latin to French', ['French']],
    ['Latin to Italian/French', ['Italian', 'French']],
    ['Proto-East-Cushitic to Oromo, Konso and Arbore', ['Oromo', 'Konso', 'Arbore']],
    ['Proto-Polynesian to Hawaiian / Rapa Nui / Māori', ['Hawaiian', 'Rapa Nui', 'Māori']],
    ['Proto-Dravidian to Kurukh', ['Kurukh']],
    ['Middle Chinese to Southwestern Mandarin (Sichuanese)', ['Sichuanese']],
    ['Classical Japanese to Japanese (Kagoshima / Satsugū dialect)', ['Japanese']],
    ['Avestan and Persian (Proto-Iranian)', ['Avestan', 'Persian']],
    ['Huanca (Wanka) Quechua', ['Huanca Quechua']],
    ['Arabic loans in Turkish', ['Turkish']],
    ['Pali/Sanskrit loanwords in Thai', ['Thai']],
    ['English dialects (New York City, Sheffield, Inland North)', ['English']],
    ['Proto-Mixtec to Mixtec varieties', ['Mixtec']],
    ['Nuu-chah-nulth m̓ ~ Makah b (correspondence)', ['Makah']],
    ['Downriver Halkomelem y̓ ~ Upriver Halkomelem y (correspondence)', ['Upriver Halkomelem']],
    ['Circassian: Hakuchi Shapsug qʼ ~ Adyghe and Kabardian ʔ (correspondence)', ['Adyghe', 'Kabardian']],
    ['Hausa: Standard ƙ [kʼ] ~ East Hausa (Azare) ʔ (correspondence)', ['Hausa']],
    ['Haikou (Hainanese)', ['Hainanese']],
    ['Japanese (Late Middle Japanese)', ['Late Middle Japanese']],
    ['Eastern and Central Arrernte', ['Eastern Arrernte', 'Central Arrernte']],
    ['Proto-Samic (from Proto-Uralic), unstressed syllables', ['Proto-Samic']],
    ['Old Polish (mazurated forms kept in Standard Polish)', ['Polish']],
    ['Mandarin (coda -m)', ['Mandarin Chinese']],
    ['Mandarin Chinese (Standard)', ['Mandarin Chinese']],
    ['Megrelian', ['Mingrelian']],
    ['Proto-Kartvelian to Mingrelian and Laz', ['Mingrelian', 'Laz']],
    ['Modern Korean', ['Korean']],
    ['Southern Min (Hokkien)', ['Hokkien']],
    ['Bade–Ngizim (Western Bade vs Gashua Bade and Ngizim)', ['Gashua Bade', 'Ngizim']],
    // Edge cases not in the data today.
    ['Ñandú and Xavánte', ['Ñandú', 'Xavánte']],
    ['Old Spanish (Toledo (court))', ['Old Spanish']],
    ['Old Spanish (Toledo', ['Old Spanish Toledo']],
    ['(correspondence)', ['(correspondence)']],
    ['Zulu (k ~ g)', ['Zulu']],
    ['Nama ǃ ~ Western ǃXóõ ǃ (correspondence)', ['Western ǃXóõ']],
  ])('%s → %j', (raw, want) => expect(languageNames(raw)).toEqual(want));
});

describe('hubLanguage', () => {
  it.each([
    ['Spanish', 'Spanish'],
    ['Latin to Spanish', 'Spanish'],
    ['Quechua loans in Spanish', 'Spanish'],
    ['Mandarin (coda -m)', 'Mandarin Chinese'],
    ['English (Australian)', 'Australian English'],
    // More than one lect: the label keeps its own hub.
    ['Latin to Italian/French', 'Latin to Italian/French'],
    ['  Icelandic ', 'Icelandic'],
  ])('%s → %s', (raw, want) => expect(hubLanguage(raw)).toBe(want));

  // Every hub must be its own hub, or /language/<hub> would list nothing
  // (HubPage and the prerenderer look the name up among the hubs).
  const DIR = join(__dirname, '../../public/data/transformations');
  const labels = new Set<string>();
  for (const f of readdirSync(DIR).filter((f) => f.endsWith('.json'))) {
    for (const le of JSON.parse(readFileSync(join(DIR, f), 'utf8')).languageExamples || []) {
      if (le.language) labels.add(le.language);
    }
  }
  it('maps every hub of the data to itself', () => {
    const moved = [...labels].map(hubLanguage).filter((h) => hubLanguage(h) !== h);
    expect(moved).toEqual([]);
  });
});
