import type { Metadata } from 'next';
import Layout from '@/components/Layout';
import NotFound from '@/views/NotFound';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFoundPage() {
  return (
    <Layout featured={null}>
      <NotFound />
    </Layout>
  );
}
