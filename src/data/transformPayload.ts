// Everything a /transform/:from/:to page needs to render, in one serialisable
// object. Built at build time by scripts/prerender.ts (and embedded in the
// static HTML) or in the browser after a client-side navigation.
import type { IPASymbol, Transformation, TransformationMeta } from './loader';
import type { HubExample } from './hubExamples';

export interface SourceMeta {
  title: string;
  author?: string;
  year?: number;
  url?: string;
  unmapped?: boolean;
}

export interface MoreLikeItem {
  fromId: string;
  toId: string;
  fromSymbol: string;
  toSymbol: string;
  name: string;
}

export interface TransformPayload {
  kind: 'transform';
  fromId: string;
  toId: string;
  fromSymbol: IPASymbol;
  toSymbol: IPASymbol;
  transformation: Transformation;
  /** Tags / language families that are language families with a hub page (link to /family/...). */
  familyNames: string[];
  /** Whether the reverse shift (to -> from) has a page; false hides the link to it. */
  hasReverse: boolean;
  moreLike: { items: MoreLikeItem[]; sharedTag?: string };
  /** Mapped source metadata, restricted to this page's sources. */
  mappedSources: Record<string, SourceMeta>;
  /** Date (YYYY-MM-DD) of the last commit touching this shift; set at build time. */
  updated?: string;
}

export interface PayloadContext {
  catalog: TransformationMeta[];
  symbols: { id: string; symbol: string }[];
  families: string[];
  mappedSources: Record<string, SourceMeta>;
}

export function buildPayload(
  fromId: string,
  toId: string,
  fromSymbol: IPASymbol,
  toSymbol: IPASymbol,
  transformation: Transformation,
  ctx: PayloadContext
): TransformPayload {
  const id = `${fromId}_to_${toId}`;
  const tags = transformation.tags || [];
  const symbolOf = (sid: string) => ctx.symbols.find((s) => s.id === sid)?.symbol || sid;

  const similar = ctx.catalog
    .filter((t) => t.id !== id && t.tags?.some((tag) => tags.includes(tag)))
    .sort((a, b) => b.commonality - a.commonality)
    .slice(0, 5);

  // A family has a hub only if some shift is tagged with it. Without the
  // catalog (a client-side visit before the index loads) keep every family.
  const tagged = new Set(ctx.catalog.flatMap((t) => t.tags || []));
  const familySet = new Set(ctx.families.filter((f) => !ctx.catalog.length || tagged.has(f)));
  const reverseId = `${toId}_to_${fromId}`;
  const used = new Set<string>([
    ...tags,
    ...transformation.languageExamples.map((l) => l.languageFamily).filter((f): f is string => !!f),
  ]);

  const mapped: Record<string, SourceMeta> = {};
  for (const src of transformation.sources || []) {
    if (ctx.mappedSources[src]) mapped[src] = ctx.mappedSources[src];
  }

  return {
    kind: 'transform',
    fromId,
    toId,
    fromSymbol,
    toSymbol,
    transformation,
    familyNames: [...used].filter((n) => familySet.has(n)),
    hasReverse: !ctx.catalog.length || ctx.catalog.some((t) => t.id === reverseId),
    moreLike: {
      items: similar.map((t) => {
        const [f, to] = t.id.split('_to_');
        return { fromId: f, toId: to, fromSymbol: symbolOf(f), toSymbol: symbolOf(to), name: t.name };
      }),
      sharedTag: similar.length ? tags.find((tag) => similar[0].tags?.includes(tag)) : undefined,
    },
    mappedSources: mapped,
  };
}

export type HubMode = 'language' | 'family' | 'process';

/** Data of a /language|family|process/:name hub page. */
export interface HubPayload {
  kind: 'hub';
  mode: HubMode;
  name: string;
  /**
   * `pair` is the IPA pair ("[p] → [f]"); `summary` is filled on sound-law hubs;
   * `examples` are the hub's own words for the shift (see hubExamples.ts).
   */
  shifts: { id: string; name: string; pair?: string; summary?: string; examples?: HubExample[] }[];
  /** Distinct languages across `shifts` (process hubs; used in the title). */
  languages?: number;
}

/** Data of the home page (/): atlas totals shown in the intro text. */
/** One of the most widespread shifts (commonality 5), as the home and /landmarks list it. */
export interface LandmarkItem {
  id: string;
  name: string;
  /** IPA symbols of the two sounds. */
  from: string;
  to: string;
}

/** The landmark shifts in display order (by name). */
export function landmarkItems(catalog: TransformationMeta[], symbolOf: (id: string) => string): LandmarkItem[] {
  return catalog
    .filter((t) => t.commonality === 5)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((t) => {
      const [from, to] = t.id.split('_to_');
      return { id: t.id, name: t.name, from: symbolOf(from), to: symbolOf(to) };
    });
}

export interface HomePayload {
  kind: 'home';
  shifts: number;
  languages: number;
  families: number;
  /** Prerendered into the home and /landmarks, which otherwise wait for the index. */
  landmarks?: LandmarkItem[];
}

/** A prerendered page that needs no data of its own (/about, /glossary). */
export interface StaticPayload {
  kind: 'static';
}

/** Data of /families. */
export interface FamiliesPayload {
  kind: 'families';
  families: string[];
}

/** Data of /directory: shifts grouped by source sound. */
export interface DirectoryPayload {
  kind: 'directory';
  total: number;
  groups: {
    fromId: string;
    symbol: string;
    name: string;
    shifts: { id: string; name: string; toSymbol: string }[];
  }[];
}

/** One bibliography entry; `key` is the citation as the shifts quote it. */
export interface SourceItem extends SourceMeta {
  key: string;
}

/** Data of /sources: the bibliography, already sorted by title. */
export interface SourcesPayload {
  kind: 'sources';
  sources: SourceItem[];
}

/** sources_mapped.json as the sorted list /sources shows. */
export function sourceItems(mapped: Record<string, SourceMeta>): SourceItem[] {
  return Object.entries(mapped)
    .map(([key, { title, author, year, url }]) => ({ key, title, author, year, url }))
    .sort((a, b) => a.title.localeCompare(b.title, 'en'));
}

/** Whatever a prerendered page embeds (see scripts/prerender.ts). */
export type PagePayload = TransformPayload | HubPayload | StaticPayload | FamiliesPayload | DirectoryPayload | HomePayload | SourcesPayload;
