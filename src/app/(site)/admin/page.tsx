import type { Metadata } from 'next';
import Admin from '@/views/Admin';

export const metadata: Metadata = {
  title: 'Teacher Studio',
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <Admin />;
}
