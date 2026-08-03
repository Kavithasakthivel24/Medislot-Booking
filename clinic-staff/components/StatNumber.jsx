'use client';

import { useEffect, useRef, useState } from 'react';
import useInView from './useInView';

function easeOutQuad(t) {
  return 1 - (1 - t) * (1 - t);
}

export default function StatNumber({ value, duration = 1000, decimals = 0, prefix = '', suffix = '' }) {
  const [ref, inView] = useInView({ threshold: 0.3 });
  const [display, setDisplay] = useState(0);
  const animated = useRef(false);
  const isNumber = typeof value === 'number' && !Number.isNaN(value);

  const targetRef = useRef(value);
  useEffect(() => {
    targetRef.current = value;
  }, [value]);

  useEffect(() => {
    if (!inView || animated.current || !isNumber) return;
    animated.current = true;
    const start = performance.now();
    let raf;
    function tick(now) {
      const t = Math.min(1, (now - start) / duration);
      setDisplay(targetRef.current * easeOutQuad(t));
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