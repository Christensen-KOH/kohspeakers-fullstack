'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Icon, { type IconName } from '../components/Icon';
import { EmptyState, PageBanner } from '../components/ui';
import { useAuth } from '../lib/useAuth';
import { playerRoute, itemUrl, type ContentItem } from '../lib/types';

export interface DashboardData {
  name: string;
  progress: { id: string; score: number; completed: boolean; updated: string; item: ContentItem | null }[];
  courses: { id: string; grantedAt: string; item: ContentItem | null }[];
}

function openHref(item: ContentItem): string {
  return playerRoute(item) ?? itemUrl(item);
}

export default function Dashboard({ data }: { data: DashboardData | null }) {
  const { user, ready, signOut } = useAuth();
  const router = useRouter();
  const refreshedFor = useRef<string | null>(null);

  // The server renders from the auth cookie; re-render (once per auth state) if the browser signed in/out.
  useEffect(() => {
    const key = user?.id ?? 'anon';
    if (!ready || refreshedFor.current === key) return;
    if (Boolean(user) !== Boolean(data)) {
      refreshedFor.current = key;
      router.refresh();
    }
  }, [ready, user, data, router]);

  if (!data) {
    return (
      <section className="section">
        <div className="container">
          <EmptyState icon="trophy" title="Sign in to see your progress">
            <p>Create a free student account to save scores and track completed games and lessons.</p>
            <Link href="/account?next=/dashboard" className="btn btn-primary">Sign in or register</Link>
          </EmptyState>
        </div>
      </section>
    );
  }

  const completed = data.progress.filter((p) => p.completed && p.item);
  const scored = data.progress.filter((p) => p.item);
  const best = scored.reduce((n, p) => Math.max(n, p.score ?? 0), 0);
  const stats: { icon: IconName; tone: string; value: number; label: string }[] = [
    { icon: 'checkCircle', tone: 't-html', value: completed.length, label: 'Completed' },
    { icon: 'trophy', tone: 't-video', value: best, label: 'Best score' },
    { icon: 'book', tone: 't-link', value: data.courses.length, label: 'Unlocked courses' },
  ];

  return (
    <>
      <PageBanner eyebrow="Student dashboard" title={`Hi, ${data.name.split(' ')[0]}!`}>
        <p>Your saved scores, completed activities and unlocked courses.</p>
      </PageBanner>

      <section className="section-tight">
        <div className="container">
          <div className="stat-bar">
            {stats.map((s) => (
              <div key={s.label} className="card stat-tile">
                <span className={`type-icon ${s.tone}`}><Icon name={s.icon} /></span>
                <div>
                  <strong>{s.value}</strong>
                  <span>{s.label}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="card" style={{ overflow: 'hidden', marginBottom: 24 }}>
            <div className="panel-head">
              <h2>My progress ({scored.length})</h2>
              <Link href="/games" className="btn btn-secondary btn-sm"><Icon name="gamepad" /> Play more</Link>
            </div>
            {scored.length === 0 ? (
              <p className="empty-row">No saved progress yet — open a game and use “Progress” in the top bar.</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Activity</th>
                      <th>Level</th>
                      <th>Score</th>
                      <th>Status</th>
                      <th>Updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scored.map((p) => (
                      <tr key={p.id}>
                        <td className="title-cell"><Link href={openHref(p.item!)}>{p.item!.title}</Link></td>
                        <td>{p.item!.level}</td>
                        <td><strong>{p.score ?? 0}</strong></td>
                        <td>
                          <span className={`badge ${p.completed ? 'badge-success' : 'badge-hidden'}`}>{p.completed ? 'Completed' : 'In progress'}</span>
                        </td>
                        <td>{new Date(p.updated).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card" style={{ overflow: 'hidden' }}>
            <div className="panel-head">
              <h2>Unlocked courses ({data.courses.length})</h2>
            </div>
            {data.courses.length === 0 ? (
              <p className="empty-row">No premium courses unlocked yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Course</th>
                      <th>Level</th>
                      <th>Unlocked</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.courses.map((c) => (
                      <tr key={c.id}>
                        <td className="title-cell">{c.item ? <Link href={openHref(c.item)}>{c.item.title}</Link> : 'Unavailable'}</td>
                        <td>{c.item?.level ?? '—'}</td>
                        <td>{new Date(c.grantedAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <p className="hint center" style={{ marginTop: 24 }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => signOut()}>
              <Icon name="logout" /> Sign out
            </button>
          </p>
        </div>
      </section>
    </>
  );
}
