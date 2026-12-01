import type { Metadata } from 'next';
import About from '@/views/About';

export const metadata: Metadata = {
  title: 'About',
  description: 'Meet the KOH Speakers mentors — English coaching for kids, teens and adults, based in Abidjan and teaching worldwide.',
};

export default function AboutPage() {
  return <About />;
}
