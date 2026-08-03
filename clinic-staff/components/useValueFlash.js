'use client';

import { useEffect, useRef, useState } from 'react';

// Flashes `true` for `duration` ms whenever `value` changes (skips the
// initial mount so page load doesn't flash every stat tile). Pair the
// returned boolean with the `stat-flash` CSS class to draw the eye to
// live-updating counts (queue size, wait time, etc.) without a disruptive
// re-render.
export default function useValueFlash(value, duration = 500) {
  const [flashing, setFlashing] = useState(false);
  const prevValue = useRef(value);
  const firstRun = useRef(true);

  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      prevValue.current = value;
      return;
    }
    if (value !== prevValue.current) {
      prevValue.current = value;
      setFlashing(true);
      const timer = setTimeout(() => setFlashing(false), duration);
      return () => clearTimeout(timer);
    }
  }, [value, duration]);

  return flashing;
}
