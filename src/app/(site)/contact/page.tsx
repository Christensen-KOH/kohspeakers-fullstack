import type { Metadata } from 'next';
import Contact from '@/views/Contact';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Get in touch with KOH Speakers by WhatsApp, email or the contact form.',
};

export default function ContactPage() {
  return <Contact />;
}
