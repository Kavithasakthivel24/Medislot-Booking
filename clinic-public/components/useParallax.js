'use client';

import { useEffect, useRef } from 'react';

// rAF-throttled mouse-follow parallax for hero decorative layers. Writes
// --parallax-x/--parallax-y (each -1..1) as CSS custom properties on the
// container so layered children scale them independently via calc() in CSS
// — see .hero-blob / .hero-card in globals.css. Disabled below 900px (no
// mouse there) and entirely skipped under prefers-reduced-motion.
export default function useParallax() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia('(max-width: 900px)').matches) return;

    let raf = null;
    let pending = null;

    function apply() {
      raf = null;
      if (!pending) return;
      el.style.setProperty('--parallax-x', pending.x.toFixed(3));
      el.style.setProperty('--parallax-y', pending.y.toFixed(3));
      pending = null;
    }

    function schedule(x, y) {
      pending = { x, y };
      if (!raf) raf = requestAnimationFrame(apply);
    }

    function handleMove(e) {
      const rect = el.getBoundingClientRect();
      schedule(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        ((e.clientY - rect.top) / rect.height) * 2 - 1,
      );
    }

    function handleLeave() {
      schedule(0, 0);
    }

    el.addEventListener('mousemove', handleMove);
    el.addEventListener('mouseleave', handleLeave);
    return () => {
      el.removeEventListener('mousemove', handleMove);
      el.removeEventListener('mouseleave', handleLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return ref;
}
