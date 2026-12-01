import type { Metadata } from 'next';
import Dashboard, { type DashboardData } from '@/views/Dashboard';
import { createServerClient } from '@/lib/pocketbase-server';
import { toContentItem, type CourseAccessRecord, type ProgressRecord, type UserRecord } from '@/lib/types';

export const metadata: Metadata = {
  title: 'My Dashboard',
  robots: { index: false },
};

async function load(): Promise<DashboardData | null> {
  const pb = await createServerClient();
  const user = pb.authStore.record as unknown as UserRecord | null;
  if (!user) return null;
  const byUser = pb.filter('user = {:u}', { u: user.id });
  const [progress, access] = await Promise.all([
    pb.collection('student_progress').getFullList<ProgressRecord>({ filter: byUser, sort: '-updated', expand: 'content_item' }).catch(() => []),
    pb.collection('course_access').getFullList<CourseAccessRecord>({ filter: byUser, sort: '-granted_at', expand: 'content_item' }).catch(() => []),
  ]);
  return {
    name: user.name || user.email,
    progress: progress.map((p) => ({
      id: p.id,
      score: p.score,
      completed: p.completed,
      updated: p.updated,
      item: p.expand?.content_item ? toContentItem(p.expand.content_item) : null,
    })),
    courses: access.map((a) => ({
      id: a.id,
      grantedAt: a.granted_at || a.created,
      item: a.expand?.content_item ? toContentItem(a.expand.content_item) : null,
    })),
  };
}

export default async function DashboardPage() {
  return <Dashboard data={await load()} />;
}
