'use client';

import { useState } from 'react';
import Image from 'next/image';

// Same blur-up reveal as RevealImage, for spots already using next/image
// (automatic optimization + explicit sizing to avoid layout shift).
export default function RevealNextImage({ className = '', ...props }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <Image
      className={`reveal-image ${loaded ? 'reveal-image-loaded' : ''} ${className}`.trim()}
      onLoad={() => setLoaded(true)}
      {...props}
    />
  );
}
