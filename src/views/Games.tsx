'use client';

import { useMemo, useState } from 'react';
import { useQueryParams } from '../lib/useQueryParams';
import type { StaticGame } from '../lib/staticGames';
import { GameCard } from '../components/ContentCard';
import { entryFromItem, InspectDrawer, PreviewModal, type CatalogEntry, type MediaPreview } from '../components/Inspector';
import { EmptyState, PageBanner, SkeletonCards } from '../components/ui';
import { LEVELS, type ContentItem } from '../lib/types';

const LEVEL_FILTERS = ['All', ...LEVELS.filter((l) => l !== 'All Levels')];

export default function Games({ items, error, staticGames }: { items: ContentItem[]; error: string | null; staticGames: StaticGame[] }) {
  const loading = false;
  const [params, setParams] = useQueryParams();
  const requested = params.get('level') ?? 'All';
  const level = LEVEL_FILTERS.includes(requested) ? requested : 'All';
  const setLevel = (l: string) => setParams(l === 'All' ? {} : { level: l }, { replace: true });

  const [inspect, setInspect] = useState<CatalogEntry | null>(null);
  const [inspectOpen, setInspectOpen] = useState(false);
  const [preview, setPreview] = useState<MediaPreview | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const games = useMemo<(CatalogEntry & { to: string })[]>(
    () => [
      ...items.map((i) => ({ ...entryFromItem(i), to: `/player/${i.id}` })),
      ...staticGames.map((g) => {
        const to = `/player/local-${g.slug}`;
        return {
          key: `local-${g.slug}`,
          to,
          title: g.title,
          description: 'A classic KOH Speakers practice game, bundled with the site. Opens full screen.',
          level: 'All Levels',
          format: 'Game',
          formatIcon: 'gamepad' as const,
          cover: null,
          repoUrl: null,
          action: { label: 'Play now', icon: 'play' as const, to },
          preview: null,
        };
      }),
    ],
    [items, staticGames],
  );

  const shown = level === 'All' ? games : games.filter((g) => g.level === level || g.level === 'All Levels');

  return (
    <>
      <PageBanner eyebrow="Free to play · No sign-up" title="Games Arcade" dark>
        <p>Practice vocabulary, listening and speaking while you play. Every game opens full screen.</p>
      </PageBanner>

      <section className="section-tight">
        <div className="container">
          <div className="toolbar">
            <div className="filter-row">
              <span className="filter-label">Level</span>
              <div className="pills" role="group" aria-label="Filter by level">
                {LEVEL_FILTERS.map((l) => (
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

          {error && <p className="alert alert-error" style={{ marginBottom: 20 }}>Some games could not be loaded right now.</p>}

          {loading ? (
            <SkeletonCards count={6} />
          ) : games.length === 0 ? (
            <EmptyState icon="gamepad" title="No games yet">
              <p>New English games are being built. Check back soon!</p>
            </EmptyState>
          ) : shown.length === 0 ? (
            <EmptyState icon="search" title="No games at this level yet">
              <button type="button" className="btn btn-secondary" onClick={() => setLevel('All')}>Show all games</button>
            </EmptyState>
          ) : (
            <>
              <p className="result-count">{shown.length} game{shown.length === 1 ? '' : 's'}</p>
              <div className="content-grid">
                {shown.map((g) => (
                  <GameCard
                    key={g.key}
                    to={g.to}
                    title={g.title}
                    description={g.key.startsWith('local-') ? null : g.description}
                    level={g.level}
                    cover={g.cover}
                    seed={g.key}
                    repoUrl={g.repoUrl}
                    onInfo={() => {
                      setInspect(g);
                      setInspectOpen(true);
                    }}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      <InspectDrawer
        entry={inspect}
        open={inspectOpen}
        onClose={() => setInspectOpen(false)}
        onPreview={(p) => {
          setPreview(p);
          setPreviewOpen(true);
        }}
      />
      <PreviewModal preview={preview} open={previewOpen} onClose={() => setPreviewOpen(false)} />
    </>
  );
}
