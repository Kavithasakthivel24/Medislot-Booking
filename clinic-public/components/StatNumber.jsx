'use client';

import { useEffect, useRef, useState } from 'react';
import useInView from './useInView';

function easeOutQuad(t) {
  return 1 - (1 - t) * (1 - t);
}

// Counts up from 0 to `value` once the number scrolls into view, via
// requestAnimationFrame with an ease-out curve — reuses the existing
// one-shot useInView hook rather than a second observer implementation.
// After that first reveal, later prop changes (e.g. a live count ticking)
// just swap the displayed number directly instead of re-animating, so this
// never replays on every re-render.
export default function StatNumber({ value, duration = 1000, decimals = 0, prefix = '', suffix = '' }) {
  const [ref, inView] = useInView({ threshold: 0.3 });
  const [display, setDisplay] = useState(0);
  const animated = useRef(false);
  const isNumber = typeof value === 'number' && !Number.isNaN(value);

  useEffect(() => {
    if (!inView || animated.current || !isNumber) return;
    animated.current = true;
    const start = performance.now();
    const to = value;
    let raf;
    function tick(now) {
      const t = Math.min(1, (now - start) / duration);
      setDisplay(to * easeOutQuad(t));
      if (t < 1) raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);

  useEffect(() => {
    if (animated.current && isNumber) setDisplay(value);
  }, [value, isNumber]);

  if (!isNumber) {
    return (
      <span ref={ref}>
        {value}
        {suffix}
      </span>
    );
  }

  return (
    <span ref={ref}>
      {prefix}
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
}
