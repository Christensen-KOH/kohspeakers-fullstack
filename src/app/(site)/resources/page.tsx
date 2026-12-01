import type { Metadata } from 'next';
import Resources from '@/views/Resources';
import { listPublishedContent } from '@/lib/pocketbase-server';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const TYPE_TITLES: Record<string, string> = {
  pdf: 'Printable PDF Worksheets',
  audio: 'Audio & Listening Practice',
  video: 'Video Lessons',
  interactive: 'Interactive English Lessons',
  zip: 'Downloadable Lesson Packs',
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const type = (await searchParams).type;
  const heading = typeof type === 'string' ? TYPE_TITLES[type] : undefined;
  const { items } = await listPublishedContent({ section: 'resources' });
  return {
    title: heading ?? 'Teaching Resources',
    description: heading
      ? `${heading} from KOH Speakers lessons — open online or download for class and home practice.`
      : `${items.length} free English teaching resources — worksheets, listening, video and interactive lessons from KOH Speakers.`,
    alternates: { canonical: heading ? `/resources?type=${type}` : '/resources' },
  };
}

export default async function ResourcesPage() {
  const { items, error } = await listPublishedContent({ section: 'resources' });
  return <Resources items={items} error={error} />;
}
