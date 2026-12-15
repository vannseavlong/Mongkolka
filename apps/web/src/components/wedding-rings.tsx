/** The two linked rings with the diamond from the Mongkolka logo, without the tile, for light backgrounds. */
export function WeddingRings({ className }: { className?: string }) {
  return (
    <svg viewBox="176 196 672 640" aria-hidden className={className}>
      <defs>
        <linearGradient id="wr-blue" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3B82F6" />
          <stop offset="1" stopColor="#1E40AF" />
        </linearGradient>
        {/* Redraws the blue ring over the gold one where they cross at the top, so they look linked. */}
        <clipPath id="wr-link">
          <circle cx="512" cy="457" r="115" />
        </clipPath>
      </defs>
      <circle cx="400" cy="610" r="190" fill="none" stroke="url(#wr-blue)" strokeWidth="62" />
      <circle cx="624" cy="610" r="190" fill="none" stroke="#F59E0B" strokeWidth="62" />
      <circle cx="400" cy="610" r="190" fill="none" stroke="url(#wr-blue)" strokeWidth="62" clipPath="url(#wr-link)" />
      <path d="M512 202l62 78-62 78-62-78z" fill="#3B82F6" />
      <path d="M512 202l62 78-62-4-62 4z" fill="#BFDBFE" />
    </svg>
  );
}
