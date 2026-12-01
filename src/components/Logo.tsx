export default function Logo({ light = false }: { light?: boolean }) {
  const ink = light ? '#FFFFFF' : '#0F172A';
  const sub = light ? '#94A3B8' : '#475569';
  const hole = light ? '#0F172A' : '#FFFFFF';
  return (
    <svg className="logo" viewBox="0 0 220 60" role="img" aria-label="KOH Speakers">
      <path d="M30 5a25 25 0 1 0 14 45.7L55 55l-4-10.5A25 25 0 0 0 30 5Z" fill="#2563EB" />
      <circle cx="30" cy="30" r="16" fill={hole} />
      <text x="30" y="36.5" textAnchor="middle" fontFamily="'Plus Jakarta Sans', Arial, sans-serif" fontWeight="800" fontSize="18" fill={light ? '#FFFFFF' : '#2563EB'}>K</text>
      <circle cx="49" cy="11" r="5" fill="#F59E0B" />
      <text x="66" y="29" fontFamily="'Plus Jakarta Sans', Arial, sans-serif" fontWeight="800" fontSize="23" fill={ink}>KOH</text>
      <text x="66" y="50" fontFamily="'Plus Jakarta Sans', Arial, sans-serif" fontWeight="700" fontSize="15" letterSpacing="2.4" fill={sub}>SPEAKERS</text>
    </svg>
  );
}
