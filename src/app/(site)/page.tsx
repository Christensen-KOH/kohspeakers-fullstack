import type { Metadata } from 'next';
import Home from '@/views/Home';
import { listPublishedContent } from '@/lib/pocketbase-server';

export async function generateMetadata(): Promise<Metadata> {
  const { items } = await listPublishedContent({ limit: 1 });
  const latest = items[0];
  return {
    title: { absolute: 'KOH Speakers — English Coaching, Games & Resources' },
    description: latest
      ? `English coaching for kids, teens and adults, plus free games and resources — newest: “${latest.title}”.`
      : 'Online and in-person English coaching for kids, teens and adults. Book a trial lesson, play free English games and download teaching resources.',
    alternates: { canonical: '/' },
  };
}

export default async function HomePage() {
  const { items } = await listPublishedContent({ limit: 6 });
  return <Home latest={items} />;
}
