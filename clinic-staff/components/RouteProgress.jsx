'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

// Thin top-of-viewport progress bar for client-side route changes (GitHub/
// YouTube-style). Skips the very first paint via the same mount-only guard
// PageTransition uses, so it only plays on actual navigations. There's no
// real "page ready" signal to hook into for a client-rendered route change,
// so the phases are timer-approximated rather than tied to a load event —
// consistent with the timer-sized entrance-done pattern used elsewhere.
export default function RouteProgress() {
  const pathname = usePathname();
  const [phase, setPhase] = useState('idle'); // idle | in | done | fading
  const firstRun = useRef(true);

  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setPhase('in');
    const t1 = setTimeout(() => setPhase('done'), 300);
    const t2 = setTimeout(() => setPhase('fading'), 380);
    const t3 = setTimeout(() => setPhase('idle'), 600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [pathname]);

  if (phase === 'idle') return null;

  return <div className={`route-progress route-progress-${phase}`} aria-hidden="true" />;
}
