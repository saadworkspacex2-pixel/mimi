import type { SVGProps } from 'react';
import type { ReactionKind } from '../../shared/types';

/* A small, hand drawn icon set. One stroke weight, one round cap, 24 grid. */

type P = SVGProps<SVGSVGElement>;

const base = (p: P) => ({
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  ...p,
});

const solid = (p: P) => ({ ...base(p), fill: 'currentColor', stroke: 'none' });

/* ------------------------------------------------------------- reactions */

export const IconHeart = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 20.2s-7.6-4.7-7.6-9.6A4.4 4.4 0 0 1 12 7.8a4.4 4.4 0 0 1 7.6 2.8c0 4.9-7.6 9.6-7.6 9.6Z" />
  </svg>
);

export const IconHeartFill = (p: P) => (
  <svg {...solid(p)}>
    <path d="M12 20.6S3.9 15.6 3.9 10.4A4.8 4.8 0 0 1 12 7.1a4.8 4.8 0 0 1 8.1 3.3c0 5.2-8.1 10.2-8.1 10.2Z" />
  </svg>
);

export const IconHug = (p: P) => (
  <svg {...base(p)}>
    <path d="M3 15.5c1.9 0 3.2-1.4 4.5-1.4 1.1 0 1.7.7 1.7 1.9 0 1.4-1.5 1.9-1.5 3.2 0 .8.6 1.3 1.4 1.3 2.4 0 3.4-2 5.9-2 2.1 0 3-.9 3-2.1 0-1.6-1.6-1.6-1.6-3 0-1.2.8-1.8 1.8-1.8 1.6 0 2.3 1.6 3.8 1.6" />
    <path d="M7.6 12.4C6.4 11.2 6 9.8 6 8.6A4 4 0 0 1 12 5a4 4 0 0 1 6 3.6c0 1.2-.4 2.6-1.6 3.8" />
  </svg>
);

export const IconWow = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3.2l1.9 4.4 4.7.4-3.6 3.1 1.1 4.6L12 13.2l-4.1 2.5 1.1-4.6-3.6-3.1 4.7-.4z" />
    <path d="M18.4 17.6l.7 1.6 1.6.2-1.2 1.1.4 1.6-1.5-.9-1.5.9.4-1.6-1.2-1.1 1.6-.2z" />
  </svg>
);

export const IconHaha = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="8.4" />
    <path d="M8.4 9.6h.01M15.6 9.6h.01" strokeWidth="2.2" />
    <path d="M8.6 14.2c.8 1.3 2 1.9 3.4 1.9s2.6-.6 3.4-1.9" />
  </svg>
);

export const REACTION_ICONS: Record<ReactionKind, (p: P) => JSX.Element> = {
  love: IconHeart,
  hug: IconHug,
  wow: IconWow,
  haha: IconHaha,
};

/* --------------------------------------------------------------- objects */

export const IconPhoto = (p: P) => (
  <svg {...base(p)}>
    <rect x="3.2" y="4.6" width="17.6" height="14.8" rx="3.4" />
    <circle cx="8.6" cy="9.9" r="1.5" />
    <path d="m4.2 16.9 4.4-4.4 3.3 3.3 3-2.6 4.7 4.4" />
  </svg>
);

export const IconVideo = (p: P) => (
  <svg {...base(p)}>
    <rect x="3" y="6.2" width="12.2" height="11.6" rx="3.2" />
    <path d="m15.2 11.4 5.2-2.9v7.1l-5.2-2.9z" />
  </svg>
);

export const IconAudio = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 13.8v-3.6M8 17.2V6.8M12 15V9M16 18.4V5.6M20 13v-2" />
  </svg>
);

export const IconMic = (p: P) => (
  <svg {...base(p)}>
    <rect x="9.2" y="2.8" width="5.6" height="10" rx="2.8" />
    <path d="M5.6 11.2a6.4 6.4 0 0 0 12.8 0M12 17.6V21M9 21h6" />
  </svg>
);

export const IconStop = (p: P) => (
  <svg {...solid(p)}>
    <rect x="7" y="7" width="10" height="10" rx="2.4" />
  </svg>
);

export const IconPlay = (p: P) => (
  <svg {...solid(p)}>
    <path d="M9.2 6.3c0-.8.9-1.3 1.6-.8l6.9 5.3a1 1 0 0 1 0 1.6l-6.9 5.3c-.7.5-1.6 0-1.6-.8z" />
  </svg>
);

export const IconPause = (p: P) => (
  <svg {...solid(p)}>
    <rect x="8" y="5.6" width="3.1" height="12.8" rx="1.3" />
    <rect x="12.9" y="5.6" width="3.1" height="12.8" rx="1.3" />
  </svg>
);

export const IconBook = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 5.4A2.2 2.2 0 0 1 6.2 3.2H20v15.2H6.2A2.2 2.2 0 0 0 4 20.6z" />
    <path d="M4 18.6V5.4M8.4 7.6h7.2" />
  </svg>
);

export const IconCalendar = (p: P) => (
  <svg {...base(p)}>
    <rect x="3.4" y="5" width="17.2" height="15.4" rx="3.2" />
    <path d="M8 3v3.4M16 3v3.4M3.4 9.8h17.2" />
    <path d="M8 13.6h.01M12 13.6h.01M16 13.6h.01M8 17h.01M12 17h.01" strokeWidth="2.1" />
  </svg>
);

export const IconPhone = (p: P) => (
  <svg {...base(p)}>
    <rect x="6.4" y="2.6" width="11.2" height="18.8" rx="3" />
    <path d="M10.6 5.4h2.8M12 18.2h.01" strokeWidth="1.9" />
  </svg>
);

export const IconSpark = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 2.8l2 5.5 5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2z" />
    <path d="M18.6 16.4l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
  </svg>
);

export const IconWave = (p: P) => (
  <svg {...base(p)}>
    <path d="M3 12c1.6 0 1.6-3.4 3.2-3.4S7.8 15.4 9.4 15.4s1.6-6.8 3.2-6.8 1.6 9.4 3.2 9.4 1.6-6 3.2-6 1.6 3 1.6 3" />
  </svg>
);

export const IconFeather = (p: P) => (
  <svg {...base(p)}>
    <path d="M20 4c-6.2 0-11 3.6-11 9v3l-4 4" />
    <path d="M9 16c4.2 0 8-2.6 9-7M20 4 9 16" />
  </svg>
);

export const IconTrash = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 7h16M9.6 7V4.8h4.8V7M6.6 7l.8 12.2h9.2L17.4 7" />
    <path d="M10.4 10.6v5.4M13.6 10.6v5.4" />
  </svg>
);

export const IconClose = (p: P) => (
  <svg {...base(p)}>
    <path d="m6.2 6.2 11.6 11.6M17.8 6.2 6.2 17.8" />
  </svg>
);

export const IconPlus = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const IconCheck = (p: P) => (
  <svg {...base(p)}>
    <path d="m4.8 12.4 4.6 4.6L19.2 7.2" />
  </svg>
);

export const IconArrow = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 12h15M13.4 6.4 19 12l-5.6 5.6" />
  </svg>
);

export const IconArrowLeft = (p: P) => (
  <svg {...base(p)}>
    <path d="M20 12H5M10.6 6.4 5 12l5.6 5.6" />
  </svg>
);

export const IconSearch = (p: P) => (
  <svg {...base(p)}>
    <circle cx="10.8" cy="10.8" r="6.4" />
    <path d="m15.6 15.6 4 4" />
  </svg>
);

export const IconSun = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.4 5.4l1.7 1.7M16.9 16.9l1.7 1.7M18.6 5.4l-1.7 1.7M7.1 16.9l-1.7 1.7" />
  </svg>
);

export const IconMoon = (p: P) => (
  <svg {...base(p)}>
    <path d="M20.2 14.6A8.6 8.6 0 0 1 9.4 3.8a8.8 8.8 0 1 0 10.8 10.8Z" />
  </svg>
);

export const IconReplay = (p: P) => (
  <svg {...base(p)}>
    <path d="M3.8 10.2A8.4 8.4 0 1 1 6.2 18" />
    <path d="M3.8 4.6v5.6H9.4" />
  </svg>
);

export const IconDownload = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3.8v10.4M8 10.6l4 4 4-4M4.4 19.8h15.2" />
  </svg>
);

export const IconDots = (p: P) => (
  <svg {...solid(p)}>
    <circle cx="6.2" cy="12" r="1.4" />
    <circle cx="12" cy="12" r="1.4" />
    <circle cx="17.8" cy="12" r="1.4" />
  </svg>
);

export const IconSend = (p: P) => (
  <svg {...base(p)}>
    <path d="M4.4 12 20 5.2l-6.2 14.6-3-6.2z" />
    <path d="m10.8 13.6 9.2-8.4" />
  </svg>
);

export const IconUser = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="8.4" r="3.8" />
    <path d="M4.8 20.2c.6-3.6 3.6-5.6 7.2-5.6s6.6 2 7.2 5.6" />
  </svg>
);

export const IconHome = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 10.4 12 3.6l8 6.8v8.2a1.8 1.8 0 0 1-1.8 1.8H5.8A1.8 1.8 0 0 1 4 18.6z" />
    <path d="M9.6 20.4v-6h4.8v6" />
  </svg>
);

export const IconPencil = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 20h4l10.6-10.6a2.3 2.3 0 0 0-3.3-3.3L4.6 16.7z" />
    <path d="m14.6 7.2 3.2 3.2M4.6 16.7 4 20h3.4" />
  </svg>
);

export const IconImage = (p: P) => (
  <svg {...base(p)}>
    <rect x="3.2" y="4.6" width="17.6" height="14.8" rx="3.4" />
    <circle cx="8.4" cy="9.8" r="1.4" />
    <path d="m4.2 16.4 4.4-4.2 3.2 3.2 3-2.6 4.8 4.4" />
  </svg>
);

export const IconQuote = (p: P) => (
  <svg {...base(p)}>
    <path d="M9.4 6.6c-2.6.8-4 2.8-4 5.6v5.2h5.2v-5.2H7.2c0-1.8.8-3 2.6-3.6z" />
    <path d="M18.4 6.6c-2.6.8-4 2.8-4 5.6v5.2h5.2v-5.2h-3.4c0-1.8.8-3 2.6-3.6z" />
  </svg>
);

export const IconList = (p: P) => (
  <svg {...base(p)}>
    <path d="M9 6.6h11M9 12h11M9 17.4h11" />
    <path d="M5 6.6h.01M5 12h.01M5 17.4h.01" strokeWidth="2.4" />
  </svg>
);

export const IconAlign = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 6h16M7 10h10M4 14h16M7 18h10" />
  </svg>
);

export const IconBold = (p: P) => (
  <svg {...base({ ...p, strokeWidth: 2 })}>
    <path d="M7 4.6h5.6a3.7 3.7 0 0 1 0 7.4H7zM7 12h6.4a3.7 3.7 0 0 1 0 7.4H7z" />
  </svg>
);

export const IconItalic = (p: P) => (
  <svg {...base({ ...p, strokeWidth: 2 })}>
    <path d="M10 4.6h8M6 19.4h8M14.4 4.6 9.6 19.4" />
  </svg>
);

export const IconUnderline = (p: P) => (
  <svg {...base({ ...p, strokeWidth: 2 })}>
    <path d="M7 4.4v6.4a5 5 0 0 0 10 0V4.4M5.4 20h13.2" />
  </svg>
);

export const IconStrike = (p: P) => (
  <svg {...base({ ...p, strokeWidth: 2 })}>
    <path d="M4.6 12h14.8M7.4 8.2C7.4 6.2 9.4 4.6 12 4.6s4.6 1.4 4.6 3.4M16.6 15.4c0 2.2-2 3.8-4.6 3.8s-4.6-1.5-4.6-3.6" />
  </svg>
);

export const IconHeading = (p: P) => (
  <svg {...base({ ...p, strokeWidth: 2 })}>
    <path d="M6 4.6v14.8M15.4 4.6v14.8M6 12h9.4" />
  </svg>
);

export const IconType = (p: P) => (
  <svg {...base(p)}>
    <path d="M4.6 6.4V4.8h14.8v1.6M12 4.8v14.4M9.4 19.2h5.2" />
  </svg>
);

export const IconUpload = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 16.2V5.8M8 9.8l4-4 4 4M4.4 19.4h15.2" />
  </svg>
);

export const IconLock = (p: P) => (
  <svg {...base(p)}>
    <rect x="4.8" y="10.2" width="14.4" height="10" rx="3" />
    <path d="M8.4 10.2V7.8a3.6 3.6 0 0 1 7.2 0v2.4M12 14v2.4" />
  </svg>
);
