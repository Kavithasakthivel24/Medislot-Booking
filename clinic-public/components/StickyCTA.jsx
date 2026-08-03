'use client';

import Link from 'next/link';

// Floating CTA that slides up + fades in once the page's primary CTA has
// scrolled out of view, and reverses when it scrolls back — driven by the
// caller passing `show` from useInView({ once: false }) on that primary CTA.
export default function StickyCTA({ show, href, label }) {
  return (
    <div className={`sticky-cta ${show ? 'sticky-cta-visible' : ''}`} aria-hidden={!show}>
      <Link href={href} className="btn btn-primary sticky-cta-btn" tabIndex={show ? 0 : -1}>
        {label}
      </Link>
    </div>
  );
}
