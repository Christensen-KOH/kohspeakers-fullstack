import type { Metadata } from 'next';
import Book from '@/views/Book';
import { MENTORS } from '@/data/site';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const tutor = (await searchParams).tutor;
  const mentor = MENTORS.find((m) => m.id === tutor);
  return {
    title: mentor ? `Book a Lesson with ${mentor.name}` : 'Book a Lesson',
    description: mentor
      ? `Book a trial English lesson with ${mentor.name} (${mentor.role}). ${mentor.focus}`
      : 'Book a trial English lesson with KOH Speakers — tell us your goal and we’ll build the path. Confirmed within 24 hours.',
    alternates: { canonical: '/book' },
  };
}

export default function BookPage() {
  return <Book />;
}
