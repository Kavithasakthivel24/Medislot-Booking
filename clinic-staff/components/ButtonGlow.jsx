'use client';

import { useEffect } from 'react';

// Cursor-follow sheen for primary CTA buttons. A single delegated, rAF-
// throttled document listener (not one handler per button) tracks the
// pointer and writes --x/--y custom properties consumed by .btn-primary's
// ::after in CSS, so the cost stays flat no matter how many primary buttons
// are on a given page. No-ops entirely under prefers-reduced-motion.
export default function ButtonGlow() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let raf = null;
    let pending = null;

    function apply() {
      raf = null;
      if (!pending) return;
      const { el, x, y } = pending;
      el.style.setProperty('--x', `${x}%`);
      el.style.setProperty('--y', `${y}%`);
      pending = null;
    }

    function handleMove(e) {
      const btn = e.target.closest && e.target.closest('.btn-primary');
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      pending = {
        el: btn,
        x: ((e.clientX - rect.left) / rect.width) * 100,
        y: ((e.clientY - rect.top) / rect.height) * 100,
      };
      if (!raf) raf = requestAnimationFrame(apply);
    }

    document.addEventListener('mousemove', handleMove);
    return () => {
      document.removeEventListener('mousemove', handleMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return null;
}
