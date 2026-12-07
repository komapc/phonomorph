/**
 * Language families that shifts carry as a tag, but that no language example
 * gives as its `languageFamily`: examples name the subgroup instead (an
 * Afroasiatic shift lists "Central Semitic" or "Lowland East Cushitic").
 * Without this list such a tag counts as a process, so /process/Afroasiatic
 * existed and /family/Afroasiatic did not.
 * scripts/rebuild-index.ts adds each one that is used as a tag to
 * stats.families, and src/data/hubRedirects.test.ts mirrors that.
 */
export const FAMILY_TAGS: ReadonlySet<string> = new Set([
  'Afroasiatic',
  'Cushitic',
  'Indo-European',
  'Kra-Dai',
  'Mon-Khmer',
  'Na-Dene',
  'Niger-Congo',
  'Northeast Caucasian',
  'Sino-Tibetan',
  'Tai',
  'Tibeto-Burman',
  'Totonacan',
  'Wakashan',
]);
