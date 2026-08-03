'use client';

import { useEffect, useState } from 'react';

// Re-renders once a second so a "updated Ns ago" label stays live without
// the parent needing to re-fetch anything. Returns a short, human string;
// caller decides where to put it (e.g. next to a pulsing "Live" dot).
export default function useRelativeTime(timestamp) {
  const [, forceTick] = useState(0);

  useEffect(() => {
    if (!timestamp) return;
    const interval = setInterval(() => forceTick((n) => n + 1), 1000);
    return () => clearInterval(interval);
  }, [timestamp]);

  if (!timestamp) return null;

  const seconds = Math.max(0, Math.round((Date.now() - timestamp) / 1000));
  if (seconds < 2) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  return `${hours}h ago`;
}
