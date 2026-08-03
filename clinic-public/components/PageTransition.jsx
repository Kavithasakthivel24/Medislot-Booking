'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

// Fades + slides each route's content in on client-side navigation. Starts
// in the "in" (fully visible) phase so the very first paint matches the
// server-rendered HTML exactly — no flash-hidden state without JS, same
// safety principle as the dept-grid entrance pattern. Only route changes
// *after* the initial mount replay the hidden -> visible sequence.
export default function PageTransition({ children }) {
  const pathname = usePathname();
  const [phase, setPhase] = useState('in');
  const firstRun = useRef(true);

  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setPhase('ready');
    const raf = requestAnimationFrame(() => setPhase('in'));
    return () => cancelAnimationFrame(raf);
  }, [pathname]);

  return (
    <div className={`page-transition page-transition-${phase}`}>
      {children}
    </div>
  );
}
