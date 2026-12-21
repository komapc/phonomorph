// Word examples shown on /language|family|process/:name hubs, picked from the
// shifts' languageExamples. scripts/prerender.ts embeds them in the page payload.
import type { Transformation } from './loader';
import type { HubMode, HubPayload } from './transformPayload';
import { hubLanguage } from '../utils/languageNames';

export interface HubExample {
  /** Raw language label; left out when it is the hub's own name. */
  language?: string;
  from: string;
  to: string;
  note?: string;
  /** Set for synchronic entries: conditioned allophony or free variation. */
  kind?: 'allophone' | 'free';
}

/** Examples per shift. Broad hubs show fewer: Lenition alone has 141 shifts. */
export const MAX_EXAMPLES: Record<HubMode, number> = { language: 3, family: 2, process: 1 };

/**
 * Whether an entry's languageFamily belongs on a family hub: the same name, or
 * a subgroup that is spelled as one ("West Germanic" under Germanic). "Greater X"
 * is wider than X, so it is not one. Entries whose subgroup doesn't show in the
 * name ("Goidelic" under Indo-European) are left out rather than guessed.
 */
export function inFamily(label: string | undefined, family: string): boolean {
  if (!label) return false;
  return label === family || (label.endsWith(` ${family}`) && !label.startsWith('Greater '));
}

export function hubExamples(mode: HubMode, name: string, t: Pick<Transformation, 'languageExamples'>): HubExample[] {
  const entries = (t.languageExamples || []).filter((le) => {
    if (!le.examples?.length) return false;
    // Same key as scripts/rebuild-index.ts uses to put a shift on a language hub.
    if (mode === 'language') return hubLanguage(le.language.trim()) === name;
    return mode === 'family' ? inFamily(le.languageFamily, name) : true;
  });
  // Historical changes before allophony; sort() is stable, so data order otherwise.
  entries.sort((a, b) => Number(a.isAllophone === true) - Number(b.isAllophone === true));

  const out: HubExample[] = [];
  // One example per entry in turn, so a short list covers several languages.
  const rounds = Math.max(0, ...entries.map((le) => le.examples.length));
  for (let i = 0; i < rounds; i++) {
    for (const le of entries) {
      if (out.length === MAX_EXAMPLES[mode]) return out;
      const ex = le.examples[i];
      if (!ex) continue;
      const label = le.language.trim();
      out.push({
        ...(mode === 'language' && label === name ? {} : { language: label }),
        from: ex.from,
        to: ex.to,
        ...(ex.note ? { note: ex.note } : {}),
        ...(le.isAllophone ? { kind: le.variation === 'free' ? ('free' as const) : ('allophone' as const) } : {}),
      });
    }
  }
  return out;
}

/** One short example for the hub's meta description. */
export function hubSample(shifts: HubPayload['shifts']): string | undefined {
  for (const s of shifts) {
    for (const ex of s.examples || []) {
      const text = `${s.pair ? `${s.pair}: ` : ''}${ex.from} → ${ex.to}`.replace(/\s+/g, ' ');
      if (text.length <= 90) return text;
    }
  }
  return undefined;
}
