import type { Metadata } from 'next';
import Account from '@/views/Account';

export const metadata: Metadata = {
  title: 'Student Account',
  description: 'Sign in or create a free KOH Speakers student account to save scores and track your progress.',
  robots: { index: false },
};

export default function AccountPage() {
  return <Account />;
}
