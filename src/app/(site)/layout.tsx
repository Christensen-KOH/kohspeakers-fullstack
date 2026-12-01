import type { ReactNode } from 'react';
import Layout from '@/components/Layout';
import { getFeaturedGame } from '@/lib/featured';

// Content comes from PocketBase on every request (SSR).
export const dynamic = 'force-dynamic';

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const featured = await getFeaturedGame();
  return <Layout featured={featured}>{children}</Layout>;
}
