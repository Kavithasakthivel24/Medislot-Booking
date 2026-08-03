'use client';

import { useEffect, useRef, useState } from 'react';

// Blur-up reveal for real photos (doctor headshots, facility shots) — starts
// blurred/scaled/transparent and clears once the image has actually loaded.
// Checks `.complete` on mount as well as `onLoad`, since a cached image can
// finish loading before React attaches the handler, which would otherwise
// leave it stuck blurred.
export default function RevealImage({ src, alt, className = '', style, ...rest }) {
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef(null);

  useEffect(() => {
    if (imgRef.current && imgRef.current.complete) setLoaded(true);
  }, []);

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      className={`reveal-image ${loaded ? 'reveal-image-loaded' : ''} ${className}`.trim()}
      style={style}
      onLoad={() => setLoaded(true)}
      {...rest}
    />
  );
}
