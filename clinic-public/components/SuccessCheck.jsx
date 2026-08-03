'use client';

// Self-drawing checkmark for calm, medical-appropriate "done" moments
// (booking confirmed, message sent) — stroke-dashoffset draw-in only, no
// bounce/elastic easing.
export default function SuccessCheck({ size = 52 }) {
  return (
    <svg
      className="success-check"
      width={size}
      height={size}
      viewBox="0 0 52 52"
      fill="none"
      aria-hidden="true"
    >
      <circle
        className="success-check-circle"
        cx="26"
        cy="26"
        r="23"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        className="success-check-mark"
        d="M15 27 L23 35 L38 18"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
