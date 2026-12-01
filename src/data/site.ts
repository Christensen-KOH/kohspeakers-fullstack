/** Static site content shared across pages. */

export const CONTACT = {
  whatsapp: 'https://WA.me/79528366025',
  whatsappLabel: '+7 952 836 6025',
  email: 'christendedios@gmail.com',
  address: '8XQJ+X8H, Plateau, Cité Administrative, Abidjan, Côte d’Ivoire',
};

/**
 * Social links. Entries with an empty href are hidden —
 * add your VK / LinkedIn profile URLs here to show those icons.
 */
export const SOCIALS = [
  { name: 'WhatsApp', href: 'https://WA.me/79528366025', icon: '/images/whatsapp.svg' },
  { name: 'YouTube', href: 'https://youtube.com/@speakupwithchris?si=g4VvS9MkQFQYVb50', icon: '/images/youtube.svg' },
  { name: 'Instagram', href: 'https://www.instagram.com/chris2dios?igsh=YTR2MGM5dmRsa3p5', icon: '/images/instagram.svg' },
  { name: 'Facebook', href: 'https://www.facebook.com/share/1C8kSKyYR3/', icon: '/images/facebook-square.svg' },
  { name: 'LinkedIn', href: '', icon: '/images/linkedin.svg' },
  { name: 'VK', href: '', icon: '/images/VK.png' },
].filter((s) => s.href);

export const FAQ: [string, string][] = [
  ['How much does a session cost?', 'An individual session costs $20/h while a group session costs $10/h.'],
  [
    'Do you work with all ages?',
    'Although we accept students of all ages, Christensen has more experience working with teenagers and adults while Maria works more with children.',
  ],
  [
    'Do you have in-person programs?',
    'We work both online and in person. You are welcome to visit our office in Abidjan, Plateau, Cité Administrative.',
  ],
  ['What platforms do you use for lessons?', 'We primarily use Zoom and Google Meet, but we can accommodate other platforms if needed.'],
  [
    'Do you provide learning materials?',
    'Yes! We provide custom-made slides, vocabulary lists, and interactive tools tailored to your specific focus area.',
  ],
];

/** Excerpts from real student reviews on Avito (see avito-review-*.png). */
export const REVIEWS = [
  {
    name: 'Ulyana',
    date: 'January 2023',
    text: 'I don’t notice how the hour of the lesson “flies by”, because the classes are interesting, exciting, and not boring like at school. Every lesson we learn something new and there is no cramming.',
    color: '#f59e0b',
  },
  {
    name: 'Irina',
    date: 'January 2023',
    text: 'Christensen is the only one of the teachers who found an approach to my son. Now the pronunciation has become much better — at school “5”. The child wants to study more, and this is the most important thing!',
    color: '#16a34a',
  },
  {
    name: 'Semyon',
    date: 'March 2023',
    text: 'Excellent teacher! I have been practicing for about a month, the result is obvious! I advise everyone.',
    color: '#8b5cf6',
  },
  {
    name: 'Aliya',
    date: 'January 2023',
    text: 'A very cool teacher. My daughter likes to study English. She looks forward to each lesson. I recommend it.',
    color: '#ec4899',
  },
  {
    name: 'Artyom',
    date: 'April 2023',
    text: 'A great teacher, will help you achieve your goal, I recommend it!',
    color: '#2563eb',
  },
  {
    name: 'Ilya',
    date: 'November 2024',
    text: 'An excellent English teacher, a native English speaker.',
    color: '#ef4444',
  },
];

export const REVIEW_SCREENSHOTS = [
  { src: '/images/avito-review-1.png', alt: 'Avito profile: 4.8 rating from 17 reviews' },
  { src: '/images/avito-review-2.png', alt: 'More student reviews of Christensen on Avito' },
];

export const MENTORS = [
  {
    id: 'Christensen' as const,
    name: 'Christensen',
    role: 'The Technical Specialist',
    photo: '/images/profile.webp',
    focus: 'Teens & adults · Business, technical & exam English',
    points: [
      'Business & Technical English, Interview Prep',
      'Mechanical Engineer and Software Developer',
      'French-to-English transitions, tech & maritime vocabulary',
    ],
  },
  {
    id: 'Maria' as const,
    name: 'Maria',
    role: 'The Confidence Architect',
    photo: '/images/mifa.webp',
    focus: 'Kids & beginners · Conversational fluency',
    points: [
      'Conversational Fluency & General English',
      'Building speaking confidence and natural pronunciation',
      'Creative language games for a relaxed, fun environment',
    ],
  },
];

export type TutorId = (typeof MENTORS)[number]['id'];
