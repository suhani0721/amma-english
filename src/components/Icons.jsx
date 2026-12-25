// Simple line icons (no icon library needed).

const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

export const MicIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <rect x="9" y="2.5" width="6" height="12" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3.5M8.5 21.5h7" />
  </svg>
)

export const StopIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor" />
  </svg>
)

export const SpeakerIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
    <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
  </svg>
)

export const BackIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <path d="M15 5l-7 7 7 7" />
  </svg>
)

export const GlobeIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" />
  </svg>
)

export const PhoneIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
    <path d="M10.5 18.5h3" />
  </svg>
)

// Pictures for the three methods.
export const AnswerIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <path d="M4 5.5h11a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H9l-4 3v-3H4" />
    <path d="M20 10.5v6a1.5 1.5 0 0 1-1.5 1.5H18v3l-3.5-3H12" />
  </svg>
)

export const TranslateIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <path d="M3.5 5.5h9M8 3.5v2M5.5 5.5c.7 3 2.8 5.5 5.5 7M10.5 5.5c-.8 3.6-3 6.3-6.5 8" />
    <path d="M13 20.5l3.5-9 3.5 9M14.3 17.5h4.4" />
  </svg>
)

export const BlocksIcon = (p) => (
  <svg viewBox="0 0 24 24" {...base} {...p}>
    <rect x="3" y="4" width="8" height="6" rx="1.5" />
    <rect x="13" y="4" width="8" height="6" rx="1.5" />
    <rect x="7" y="14" width="10" height="6" rx="1.5" />
  </svg>
)
