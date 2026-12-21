import { useState, useMemo, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useData } from '../contexts/DataContext';
import { ArrowLeft, Languages, FolderTree, Tag } from 'lucide-react';
import { usePagePayload } from '../contexts/PagePayloadContext';
import { hubSeo, processDefinition } from '../seo/hubSeo';
import { jsonForScript } from '../seo/transformSeo';
import { HeadTags } from '../seo/HeadTags';
import { lawFor } from '../data/laws';
import { hubSample } from '../data/hubExamples';
import type { HubExample } from '../data/hubExamples';
import type { HubPayload } from '../data/transformPayload';
import { hubLanguage } from '../utils/languageNames';
import { hubNameOk } from '../utils/hubName';

interface HubPageProps {
  mode: 'language' | 'family' | 'process';
}

// After a client-side navigation the index has the shifts but not their
// examples; the hub's prerendered page embeds both. Null when there is none
// (dev server, a name that can't be a page).
async function fetchHubPayload(mode: HubPayload['mode'], name: string): Promise<HubPayload | null> {
  const res = await fetch(`/${mode}/${encodeURIComponent(name)}`);
  if (!res.ok) return null;
  const raw = new DOMParser().parseFromString(await res.text(), 'text/html').getElementById('page-payload')?.textContent;
  return raw ? (JSON.parse(raw) as HubPayload) : null;
}

const KIND_LABEL = { allophone: 'allophone', free: 'free variation' };

const ExampleLine: React.FC<{ example: HubExample }> = ({ example: { language, from, to, note, kind } }) => {
  const hub = language && hubLanguage(language);
  return (
    <li style={{ marginBottom: '0.4rem' }}>
      {language && (
        <>
          {hub && hubNameOk(hub) ? (
            <Link to={`/language/${encodeURIComponent(hub)}`} style={{ color: 'var(--accent-color)' }}>{language}</Link>
          ) : (
            language
          )}
          {': '}
        </>
      )}
      {from} → <strong style={{ fontWeight: 600 }}>{to}</strong>
      {kind && ` (${KIND_LABEL[kind]})`}
      {note && <span style={{ color: 'var(--text-secondary)' }}> — {note}</span>}
    </li>
  );
};

const HubPage: React.FC<HubPageProps> = ({ mode }) => {
  const { slug } = useParams<{ slug: string }>();
  const { index: dataIndex, loading } = useData();
  const [searchTerm, setSearchTerm] = useState('');

  const targetName = slug ? decodeURIComponent(slug) : '';

  const relatedShifts = useMemo(() => {
    if (!dataIndex || !targetName) return [];

    return dataIndex.transformations.filter(t => {
      if (mode === 'language') {
        return t.languages?.includes(targetName);
      } else if (mode === 'process') {
        return t.tags?.includes(targetName);
      } else {
        // family mode: rebuild-index puts each transformation's language
        // families into `tags` (the substring-on-language-name approach missed
        // ~90% of shifts, e.g. Germanic showed 41 of 389).
        return t.tags?.includes(targetName);
      }
    });
  }, [dataIndex, targetName, mode]);

  const embedded = usePagePayload();
  const [fetched, setFetched] = useState<HubPayload | null>(null);
  const payload = [embedded, fetched].find((p): p is HubPayload => p?.kind === 'hub' && p.mode === mode && p.name === targetName) ?? null;
  const missing = !payload && !!targetName;
  useEffect(() => {
    if (!missing) return;
    let current = true;
    fetchHubPayload(mode, targetName).then((p) => current && setFetched(p)).catch(() => {});
    return () => { current = false; };
  }, [missing, mode, targetName]);
  const symbolOf = (id: string) => dataIndex?.symbols.find(s => s.id === id)?.symbol || id;
  const shifts: HubPayload['shifts'] = payload
    ? payload.shifts
    : relatedShifts.map(t => {
        const [from, to] = t.id.split('_to_');
        return { id: t.id, name: t.name, pair: `[${symbolOf(from)}] → [${symbolOf(to)}]` };
      });
  const law = mode === 'process' ? lawFor(targetName) : undefined;
  const definition = mode === 'process' && !law ? processDefinition(targetName) : undefined;
  // Same count the prerenderer embeds, so the hydrated title matches the static one.
  const languageCount = payload
    ? payload.languages
    : mode === 'process'
      ? new Set(relatedShifts.flatMap(t => t.languages || [])).size
      : undefined;

  if (!payload && loading) return <div style={{ padding: '4rem', textAlign: 'center' }}>Loading Hub...</div>;
  if (!targetName) return <div style={{ padding: '4rem', textAlign: 'center' }}>Invalid Hub</div>;

  const seo = hubSeo(mode, targetName, shifts.length, languageCount, hubSample(shifts));

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonForScript(seo.jsonLd) }} />
      {typeof document !== 'undefined' && <HeadTags tags={seo.head} />}

      <div style={{ marginBottom: '2rem' }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}>
          <ArrowLeft size={16} /> Back to Matrix
        </Link>
      </div>

      <div style={{ background: 'var(--surface-color)', padding: '3rem', borderRadius: '24px', border: '1px solid var(--border-color)', marginBottom: '3rem', textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', padding: '1rem', background: 'rgba(79, 70, 229, 0.1)', borderRadius: '20px', color: 'var(--accent-color)', marginBottom: '1.5rem' }}>
          {mode === 'language' ? <Languages size={32} /> : mode === 'family' ? <FolderTree size={32} /> : <Tag size={32} />}
        </div>
        <h1 style={{ fontSize: '3rem', fontWeight: 800, marginBottom: '1rem' }}>{targetName}</h1>
        {law && (
          <p style={{ fontSize: '1.1rem', lineHeight: 1.6, maxWidth: '760px', margin: '0 auto 1rem', textAlign: 'left' }}>{law.intro}</p>
        )}
        {definition && (
          <p style={{ fontSize: '1.1rem', lineHeight: 1.6, maxWidth: '760px', margin: '0 auto 1rem', textAlign: 'left' }}>
            {definition} <Link to="/glossary" style={{ color: 'var(--accent-color)' }}>Glossary</Link>
          </p>
        )}
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.2rem' }}>
          {shifts.length} documented transformations found for this {law ? 'sound law' : mode === 'process' ? 'phonetic process' : mode}.
          {law && <> <Link to="/laws" style={{ color: 'var(--accent-color)' }}>All sound laws</Link></>}
        </p>
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <input 
          type="text" 
          placeholder={`Filter ${targetName} shifts...`}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            width: '100%',
            boxSizing: 'border-box',
            padding: '1rem',
            background: 'var(--surface-color)',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            color: 'white'
          }}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
        {shifts
          .filter(t => t.name.toLowerCase().includes(searchTerm.toLowerCase()) || t.id.toLowerCase().includes(searchTerm.toLowerCase()))
          .map(t => {
            const [from, to] = t.id.split('_to_');
            return (
              <div
                key={t.id}
                style={{ 
                  background: 'var(--surface-color)', 
                  padding: '1.5rem', 
                  borderRadius: '12px', 
                  border: '1px solid var(--border-color)',
                  color: 'white',
                  transition: 'transform 0.2s ease'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-4px)')}
                onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
              >
                <Link
                  to={`/transform/${from}/${to}`}
                  style={{ textDecoration: 'none', color: 'inherit', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.25rem' }}>{t.name}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{t.pair || `[${from}] → [${to}]`}</div>
                    {t.summary && <p style={{ fontSize: '0.85rem', lineHeight: 1.5, margin: '0.5rem 0 0', color: 'var(--text-secondary)' }}>{t.summary}</p>}
                  </div>
                  <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--surface-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    →
                  </div>
                </Link>
                {t.examples && (
                  <ul style={{ listStyle: 'none', padding: '0.75rem 0 0', margin: '0.75rem 0 0', borderTop: '1px solid var(--border-color)', fontSize: '0.85rem', lineHeight: 1.5, overflowWrap: 'anywhere' }}>
                    {t.examples.map((ex, i) => <ExampleLine key={i} example={ex} />)}
                  </ul>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
};

export default HubPage;
