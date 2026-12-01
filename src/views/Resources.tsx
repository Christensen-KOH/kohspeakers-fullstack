'use client';

import { useMemo, useState } from 'react';
import { useQueryParams } from '../lib/useQueryParams';
import Icon from '../components/Icon';
import { ResourceCard } from '../components/ContentCard';
import { entryFromItem, InspectDrawer, PreviewModal, type CatalogEntry, type MediaPreview } from '../components/Inspector';
import { EmptyState, PageBanner, SkeletonCards } from '../components/ui';
import { LEVELS, type ContentItem, type ResourceType } from '../lib/types';

type TypeTab = 'all' | 'pdf' | 'audio' | 'video' | 'interactive' | 'zip';

const TYPE_TABS: { value: TypeTab; label: string; matches: ResourceType[] }[] = [
  { value: 'all', label: 'All', matches: [] },
  { value: 'pdf', label: 'PDF', matches: ['pdf'] },
  { value: 'audio', label: 'Audio', matches: ['audio'] },
  { value: 'video', label: 'Video', matches: ['video'] },
  { value: 'interactive', label: 'Interactive Link', matches: ['link', 'html', 'bundle'] },
  { value: 'zip', label: 'ZIP Archive', matches: ['zip'] },
];

export default function Resources({ items, error }: { items: ContentItem[]; error: string | null }) {
  const loading = false;
  const [search, setSearch] = useState('');
  const [params, setParams] = useQueryParams();
  const requestedType = params.get('type');
  const type: TypeTab = TYPE_TABS.some((t) => t.value === requestedType) ? (requestedType as TypeTab) : 'all';
  const levelParam = params.get('level') ?? 'All';
  const level = (LEVELS as readonly string[]).includes(levelParam) ? levelParam : 'All';
  const update = (key: 'type' | 'level', value: string) => {
    const next = new URLSearchParams(params);
    if (value === 'all' || value === 'All') next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };
  const setType = (v: TypeTab) => update('type', v);
  const setLevel = (v: string) => update('level', v);

  const [inspect, setInspect] = useState<CatalogEntry | null>(null);
  const [inspectOpen, setInspectOpen] = useState(false);
  const [preview, setPreview] = useState<MediaPreview | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const openPreview = (p: MediaPreview) => {
    setPreview(p);
    setPreviewOpen(true);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const matches = TYPE_TABS.find((t) => t.value === type)?.matches ?? [];
    return items.filter(
      (i) =>
        (!q || i.title.toLowerCase().includes(q) || (i.description ?? '').toLowerCase().includes(q)) &&
        (level === 'All' || i.level === level || i.level === 'All Levels') &&
        (type === 'all' || matches.includes(i.resource_type)),
    );
  }, [items, search, level, type]);

  const reset = () => {
    setSearch('');
    setParams({}, { replace: true });
  };

  return (
    <>
      <PageBanner eyebrow="Worksheets · Listening · Video · Links" title="Teaching Resource Library">
        <p>Free materials from KOH Speakers lessons — open them online or download for class and home practice.</p>
      </PageBanner>

      <section className="section-tight">
        <div className="container">
          <div className="toolbar">
            <div className="search">
              <Icon name="search" />
              <input
                type="search"
                placeholder="Search by title or topic…"
                aria-label="Search resources"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="tabs" role="tablist" aria-label="Resource type">
              {TYPE_TABS.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  role="tab"
                  aria-selected={type === t.value}
                  className={`tab${type === t.value ? ' active' : ''}`}
                  onClick={() => setType(t.value)}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="filter-row">
              <span className="filter-label">Level</span>
              <div className="pills" role="group" aria-label="Filter by level">
                {['All', ...LEVELS.filter((l) => l !== 'All Levels')].map((l) => (
                  <button
                    key={l}
                    type="button"
                    className={`pill${level === l ? ' active' : ''}`}
                    aria-pressed={level === l}
                    onClick={() => setLevel(l)}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && <p className="alert alert-error" style={{ marginBottom: 20 }}>Resources could not be loaded right now.</p>}

          {loading ? (
            <SkeletonCards count={6} />
          ) : items.length === 0 ? (
            <EmptyState icon="book" title="No resources yet">
              <p>Teaching resources are coming soon.</p>
            </EmptyState>
          ) : filtered.length === 0 ? (
            <EmptyState icon="search" title="No matches">
              <p>Try a different search or filter.</p>
              <button type="button" className="btn btn-secondary" onClick={reset}>Clear filters</button>
            </EmptyState>
          ) : (
            <>
              <p className="result-count">
                {filtered.length} resource{filtered.length === 1 ? '' : 's'}
              </p>
              <div className="content-grid">
                {filtered.map((item) => (
                  <ResourceCard
                    key={item.id}
                    item={item}
                    onPreview={openPreview}
                    onInfo={() => {
                      setInspect(entryFromItem(item));
                      setInspectOpen(true);
                    }}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      <InspectDrawer entry={inspect} open={inspectOpen} onClose={() => setInspectOpen(false)} onPreview={openPreview} />
      <PreviewModal preview={preview} open={previewOpen} onClose={() => setPreviewOpen(false)} />
    </>
  );
}
