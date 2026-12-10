export interface IPASymbol {
  id: string;
  symbol: string;
  name: string;
  category: 'vowel' | 'consonant';
  place?: string;
  manner?: string;
  family?: string;
  height?: string;
  backness?: string;
  isExotic?: boolean;
  isPalatalized?: boolean;
  isNasalized?: boolean;
  isDiphthong?: boolean;
  isAspirated?: boolean;
}

export interface RelatedTransformation {
  fromId: string;
  toId: string;
  label: string;
  type: 'chain' | 'branch';
}

export interface Transformation {
  fromId: string;
  toId: string;
  preamble: string;
  phoneticEffects: string;
  languageExamples: {
    language: string;
    languageFamily?: string;
    // Synchronic allophony rather than a historical change; the cell-level
    // isAllophone is true when at least one entry sets this.
    isAllophone?: boolean;
    // With isAllophone: the variants alternate freely, with no conditioning
    // environment (free variation rather than conditioned allophony).
    variation?: 'free';
    // With isAllophone: the conditioning environment, e.g. "Before front vowels".
    context?: string;
    examples: { from: string; to: string; note?: string }[];
  }[];
  period?: string;
  certainty: 1 | 2 | 3 | 4 | 5;
  commonality: 1 | 2 | 3 | 4 | 5;
  sources: string[];
  tags: string[];
  isAllophone?: boolean;
  related?: RelatedTransformation[];
}

export interface IPASymbolMeta {
  id: string;
  symbol: string;
  name: string;
  category: 'vowel' | 'consonant';
  place?: string;
  manner?: string;
  height?: string;
  backness?: string;
  family?: string;
  isExotic?: boolean;
  isPalatalized?: boolean;
  isNasalized?: boolean;
  isDiphthong?: boolean;
  isAspirated?: boolean;
}

export interface TransformationMeta {
  id: string;
  name: string;
  commonality: number;
  isAllophone?: boolean;
  // Allophone cell that also documents historical changes
  isMixed?: boolean;
  // Every allophonic entry is free variation (badge FREE instead of ALLO)
  isFree?: boolean;
  // Language hubs the shift is on: each label reduced by hubLanguage(), so
  // "Japanese (Tokyo)" and "Latin to Japanese" both put it on Japanese.
  languages?: string[];
  // The raw labels that differ from their hub, for search ("Tokyo", "Latin").
  labels?: string[];
  tags?: string[];
}

export interface DataManifest {
  symbols: IPASymbolMeta[];
  stats: {
    totalExamples: number;
    totalSources: number;
    totalAllophones: number;
    families: string[];
    /** Language hub names (labels reduced by hubLanguage), one hub page each. */
    languages: string[];
    /** Number of distinct languages once labels are reduced to plain names (languageNames). */
    languageCount: number;
  };
  shards: {
    transformations: string[];
    unattested: string[];
  };
}

export interface DataIndex {
  symbols: IPASymbolMeta[];
  transformations: TransformationMeta[];
  unattested: string[];
  stats: {
    totalExamples: number;
    totalSources: number;
    totalAllophones: number;
    families: string[];
    /** Language hub names (labels reduced by hubLanguage), one hub page each. */
    languages: string[];
    /** Number of distinct languages once labels are reduced to plain names (languageNames). */
    languageCount: number;
  };
}

// In production on GitHub Pages, we need to respect the base path
const BASE_URL = import.meta.env.BASE_URL;

export { GITHUB_REPO } from './constants';

// Import cache utilities
import { cachedFetch, transformationCache, symbolCache, indexCache } from '../utils/cache';

/**
 * Retry logic for failed API calls with exponential backoff
 */
async function fetchWithRetry<T>(
  url: string,
  maxRetries: number = 2,
  initialDelay: number = 500
): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));

      if (attempt < maxRetries - 1) {
        const delay = initialDelay * Math.pow(2, attempt);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError || new Error('Failed to fetch after retries');
}

// fetchDataIndex() and fetchUnattested() both need the manifest and the home
// page starts them together; share the in-flight request instead of fetching twice.
let manifestInFlight: Promise<DataManifest> | null = null;

function fetchManifest(): Promise<DataManifest> {
  if (!manifestInFlight) {
    manifestInFlight = cachedFetch(
      'manifest',
      indexCache,
      () => fetchWithRetry<DataManifest>(`${BASE_URL}data/index.json`, 3, 500)
    ).finally(() => {
      manifestInFlight = null;
    });
  }
  return manifestInFlight;
}

// Shared by concurrent callers (main.tsx prefetches the index on the home page
// while DataProvider is still waiting to hydrate), so they don't fetch it twice.
let indexInFlight: Promise<DataIndex> | null = null;

/**
 * Symbols + transformation metadata. The unattested list (~7k ids) is NOT
 * included (`unattested` is empty): only the matrix needs it, so it is loaded
 * on demand by fetchUnattested().
 */
export function fetchDataIndex(): Promise<DataIndex> {
  if (!indexInFlight) {
    indexInFlight = loadDataIndex().finally(() => {
      indexInFlight = null;
    });
  }
  return indexInFlight;
}

async function loadDataIndex(): Promise<DataIndex> {
  try {
    return await cachedFetch(
      'index',
      indexCache,
      async () => {
        const manifest = await fetchManifest();
        const transResults = await Promise.all(
          manifest.shards.transformations.map(s =>
            fetchWithRetry<TransformationMeta[]>(`${BASE_URL}data/shards/${s}`, 2, 300)
          )
        );
        return {
          symbols: manifest.symbols,
          stats: manifest.stats,
          transformations: transResults.flat(),
          unattested: [] as string[]
        };
      }
    );
  } catch (err) {
    console.error('Failed to fetch data index:', err);
    throw new Error(
      'Could not load the phonetic transformation atlas. ' +
      'Please check your internet connection and try again.',
      { cause: err }
    );
  }
}

/** Ids ("a_to_b") of researched pairs with no attested shift, for the matrix "X" cells. */
export async function fetchUnattested(): Promise<string[]> {
  const manifest = await fetchManifest();
  const parts = await Promise.all(
    manifest.shards.unattested.map(s =>
      fetchWithRetry<string[]>(`${BASE_URL}data/shards/${s}`, 2, 300)
    )
  );
  return parts.flat();
}

export async function fetchSymbol(id: string): Promise<IPASymbol | null> {
  try {
    return await cachedFetch(
      `symbol:${id}`,
      symbolCache,
      () => fetchWithRetry<IPASymbol>(`${BASE_URL}data/symbols/${id}.json`, 2, 300)
    );
  } catch (err) {
    console.warn(`Failed to fetch symbol ${id}:`, err);
    return null;
  }
}

export async function fetchTransformation(fromId: string, toId: string): Promise<Transformation | null> {
  try {
    return await cachedFetch(
      `transformation:${fromId}_to_${toId}`,
      transformationCache,
      () => fetchWithRetry<Transformation>(
        `${BASE_URL}data/transformations/${fromId}_to_${toId}.json`,
        2,
        300
      )
    );
  } catch {
    // Transformation not found is expected for undocumented shifts
    return null;
  }
}

export async function fetchAllSymbols(ids: string[]): Promise<IPASymbol[]> {
  const results = await Promise.allSettled(
    ids.map(id => fetchSymbol(id))
  );

  return results
    .map((result, idx) => {
      if (result.status === 'fulfilled' && result.value !== null) {
        return result.value;
      }
      console.warn(`Failed to load symbol at index ${idx}`);
      return null;
    })
    .filter((sym): sym is IPASymbol => sym !== null);
}
