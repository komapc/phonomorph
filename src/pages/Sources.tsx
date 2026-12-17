import { useState, useEffect } from 'react';
import { ExternalLink, BookOpen, Search } from 'lucide-react';
import { usePagePayload } from '../contexts/PagePayloadContext';
import { sourceItems } from '../data/transformPayload';
import type { SourceItem } from '../data/transformPayload';
import { SITE_IMAGE_ALT } from '../seo/transformSeo';

const Sources = () => {
  // Embedded in the prerendered page; fetched when the visitor comes from another page.
  const embedded = usePagePayload();
  const embeddedSources = embedded?.kind === 'sources' ? embedded.sources : null;
  const [fetched, setFetched] = useState<SourceItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(!embeddedSources);
  const sources = embeddedSources ?? fetched;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": "https://echodrift.lipu.dev/"
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Bibliography",
        "item": "https://echodrift.lipu.dev/sources"
      }
    ]
  };

  useEffect(() => {
    if (embeddedSources) return;
    fetch(`${import.meta.env.BASE_URL}data/sources_mapped.json`)
      .then(res => res.json())
      .then(data => {
        setFetched(sourceItems(data));
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to load sources:", err);
        setLoading(false);
      });
  }, [embeddedSources]);

  const filteredEntries = sources.filter((meta) => {
    const search = searchTerm.toLowerCase();
    return meta.key.toLowerCase().includes(search) || 
           meta.title.toLowerCase().includes(search) || 
           (meta.author && meta.author.toLowerCase().includes(search));
  });

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-secondary)' }}>Loading Bibliography...</div>;
  }

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
      <>
        <title>Bibliography | EchoDrift — Phonetic Transformation Sources</title>
        <meta name="description" content="Academic bibliography of peer-reviewed sources, historical grammars, and linguistic handbooks used to document phonetic transformations in the EchoDrift atlas." />
        <link rel="canonical" href="https://echodrift.lipu.dev/sources" />
        <script type="application/ld+json">
          {JSON.stringify(structuredData)}
        </script>

        {/* Open Graph / Facebook */}
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://echodrift.lipu.dev/sources" />
        <meta property="og:title" content="EchoDrift Bibliography | Phonetic Transformation Sources" />
        <meta property="og:description" content="Scholarly sources and linguistic databases used to document the evolution of sounds." />
        <meta property="og:image" content="https://echodrift.lipu.dev/og-preview.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={SITE_IMAGE_ALT} />

        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:url" content="https://echodrift.lipu.dev/sources" />
        <meta name="twitter:title" content="EchoDrift Bibliography" />
        <meta name="twitter:description" content="Academic bibliography of phonetic transformation sources." />
        <meta name="twitter:image" content="https://echodrift.lipu.dev/og-preview.png" />
      </>
      <div style={{ marginBottom: '3rem', textAlign: 'center' }}>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '1rem' }}>Bibliography</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', maxWidth: '600px', margin: '0 auto' }}>
          Authoritative academic sources and linguistic handbooks used to document the phonetic transformations in the EchoDrift atlas.
        </p>
      </div>

      <div style={{ position: 'relative', marginBottom: '2rem' }}>
        <Search style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} size={20} />
        <input 
          type="text" 
          placeholder="Search by author, title, or citation..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            width: '100%',
            padding: '1rem 1rem 1rem 3rem',
            background: 'var(--surface-color)',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            color: 'white',
            fontSize: '1rem'
          }}
        />
      </div>

      <div style={{ display: 'grid', gap: '1rem' }}>
        {filteredEntries.map((meta) => (
          <div 
            key={meta.key} 
            style={{ 
              background: 'var(--surface-color)', 
              padding: '1.5rem', 
              borderRadius: '12px', 
              border: '1px solid var(--border-color)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              transition: 'transform 0.2s ease',
              cursor: meta.url ? 'pointer' : 'default'
            }}
            onClick={() => meta.url && window.open(meta.url, '_blank')}
            onMouseEnter={(e) => meta.url && (e.currentTarget.style.transform = 'translateX(5px)')}
            onMouseLeave={(e) => meta.url && (e.currentTarget.style.transform = 'translateX(0)')}
          >
            {/* Some citations contain long URLs: break them instead of widening every card. */}
            <div style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
                <BookOpen size={18} color={meta.url ? 'var(--accent-color)' : 'var(--text-secondary)'} />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>{meta.title}</h3>
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                {meta.author && <span>{meta.author}</span>}
                {meta.author && meta.year && <span> • </span>}
                {meta.year && <span>{meta.year}</span>}
                {!meta.author && !meta.year && <span style={{ fontStyle: 'italic', opacity: 0.7 }}>General Citation</span>}
              </div>
            </div>
            {meta.url && (
              <ExternalLink size={20} color="var(--text-secondary)" style={{ marginLeft: '1rem', opacity: 0.5 }} />
            )}
          </div>
        ))}
      </div>

      {filteredEntries.length === 0 && (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-secondary)' }}>
          No sources found matching your search.
        </div>
      )}
    </div>
  );
};

export default Sources;
