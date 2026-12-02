import { useId } from 'react';

/**
 * The mark of the house: a little home with a heart cut out of it.
 * Drawn, never imported: one silhouette, two shapes, works down to 16px.
 */

/** the walls, the roof, the floor: one closed silhouette */
const HOUSE =
  'M 18.9 5.4 C 19.5 4.85 20.5 4.85 21.1 5.4 L 30.05 13.2 C 30.65 13.7 31 14.45 31 15.25 L 31 29.9 C 31 31.9 29.4 33.5 27.4 33.5 L 12.6 33.5 C 10.6 33.5 9 31.9 9 29.9 L 9 15.25 C 9 14.45 9.35 13.7 9.95 13.2 Z';

/** the heart knocked out of it: the hole is the negative space */
const HEART =
  'M 20 30.2 C 15.6 26.6 12.85 24 12.85 20.8 C 12.85 18.3 14.8 16.5 17.05 16.5 C 18.4 16.5 19.5 17.25 20 18.2 C 20.5 17.25 21.6 16.5 22.95 16.5 C 25.2 16.5 27.15 18.3 27.15 20.8 C 27.15 24 24.4 26.6 20 30.2 Z';

interface MarkProps {
  /** pixel size of the square the mark is drawn into */
  size?: number;
  /** fill of the house: cream by default, wine for light surfaces */
  tone?: 'cream' | 'wine' | 'ink';
  className?: string;
}

const TONES = {
  cream: ['#fffaf7', '#f8e9e2'] as const,
  wine: ['#a42436', '#6d0f20'] as const,
  ink: ['#364e43', '#243a31'] as const,
};

export function LogoMark({ size = 28, tone = 'cream', className = '' }: MarkProps) {
  const id = useId().replace(/[:]/g, '');
  const [top, bottom] = TONES[tone];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      className={className}
      role="img"
      aria-label="ami tumi"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <defs>
        <linearGradient id={`glyph-${id}`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <path d={`${HOUSE} ${HEART}`} fill={`url(#glyph-${id})`} fillRule="evenodd" />
    </svg>
  );
}

/** the mark inside its wine disc: the app icon, the favicon, the door */
export function LogoBadge({ size = 38, className = '' }: { size?: number; className?: string }) {
  const id = useId().replace(/[:]/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`logo-badge ${className}`.trim()}
      role="img"
      aria-label="ami tumi, our little house"
    >
      <defs>
        <radialGradient id={`disc-${id}`} cx="0.3" cy="0.18" r="0.95">
          <stop offset="0" stopColor="#b02f43" />
          <stop offset="0.55" stopColor="#981f2d" />
          <stop offset="1" stopColor="#5e091a" />
        </radialGradient>
        <linearGradient id={`face-${id}`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#fffaf7" />
          <stop offset="1" stopColor="#f7e7e0" />
        </linearGradient>
        <clipPath id={`clip-${id}`}>
          <circle cx="50" cy="50" r="50" />
        </clipPath>
        <radialGradient id={`gloss-${id}`}>
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.3" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`shade-${id}`}>
          <stop offset="0" stopColor="#2a0410" stopOpacity="0.42" />
          <stop offset="1" stopColor="#2a0410" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="50" fill={`url(#disc-${id})`} />
      <g clipPath={`url(#clip-${id})`}>
        <ellipse cx="34" cy="12" rx="46" ry="26" fill={`url(#gloss-${id})`} />
        <ellipse cx="56" cy="98" rx="58" ry="30" fill={`url(#shade-${id})`} />
      </g>
      <g transform="translate(23 23) scale(1.35)">
        <path d={`${HOUSE} ${HEART}`} fill={`url(#face-${id})`} fillRule="evenodd" />
      </g>
    </svg>
  );
}

/** the wordmark's heart, drawn at the size of the type it sits in */
export function HeartSigil({ size = 13, className = '' }: { size?: number; className?: string }) {
  const id = useId().replace(/[:]/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true" style={{ display: 'inline-block', verticalAlign: '-0.12em' }}>
      <defs>
        <linearGradient id={`sig-${id}`} x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0" stopColor="#b14a62" />
          <stop offset="1" stopColor="#981f2d" />
        </linearGradient>
      </defs>
      <path
        d="M12 21.2 C 7.2 17.2 3 13.7 3 9.4 C 3 6.4 5.3 4.2 8.1 4.2 C 9.8 4.2 11.2 5.2 12 6.6 C 12.8 5.2 14.2 4.2 15.9 4.2 C 18.7 4.2 21 6.4 21 9.4 C 21 13.7 16.8 17.2 12 21.2 Z"
        fill={`url(#sig-${id})`}
      />
    </svg>
  );
}
