"use client";

import { useCallback, useEffect, useState } from "react";

// Flips to true once the element crosses `threshold` visibility and stays
// true — the observer disconnects on first intersection so the caller can
// drive a one-shot entrance animation instead of replaying on every scroll.
//
// Uses a callback ref (not useRef) so the observer attaches correctly even
// when the target element mounts later than the component itself — e.g.
// behind a loading state that renders a placeholder first. A plain ref's
// `.current` wouldn't be picked up in that case: the effect that reads it
// only reruns when its own dependencies change, and the DOM node appearing
// later isn't one of them.
// `once` (default true) preserves the original one-shot behavior above. Pass
// `once: false` to keep the observer alive and toggle `inView` both ways —
// e.g. a sticky CTA that should reappear when the user scrolls back up.
// Initial state is `true` (not `false`) when `once` is false, since that mode
// is used to track elements that start in view at the top of the page; this
// avoids a false "not in view" flash before the observer's first callback.
export default function useInView({ threshold = 0.2, once = true } = {}) {
  const [node, setNode] = useState(null);
  const [inView, setInView] = useState(!once);

  const ref = useCallback((el) => {
    setNode(el);
  }, []);

  useEffect(() => {
    if (!node) return;
    if (once && inView) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (once) {
          if (entry.isIntersecting) {
            setInView(true);
            observer.disconnect();
          }
        } else {
          setInView(entry.isIntersecting);
        }
      },
      { threshold },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [node, inView, threshold, once]);

  return [ref, inView];
}
