'use client';

import { useEffect } from 'react';
import { CheckCircle2, AlertTriangle, X } from 'lucide-react';

// Fixed top-center notification, used in place of an inline colored <p> for
// anything that's really an event ("that request failed", "code sent") rather
// than page content. `message` is also the re-trigger key from the caller's
// side (see dashboard/page.jsx) — passing the same string twice in a row
// won't restart the auto-dismiss timer, so callers should clear then reset
// state (or otherwise change the string) if the same message needs to show again.
//
// variant: 'error' | 'success'
// autoDismissMs: 0 disables auto-dismiss (still closable via the × button)
export default function Toast({ message, variant = 'error', onClose, autoDismissMs = 5000 }) {
  useEffect(() => {
    if (!message || !autoDismissMs) return;
    const timer = setTimeout(onClose, autoDismissMs);
    return () => clearTimeout(timer);
  }, [message, autoDismissMs, onClose]);

  if (!message) return null;

  const Icon = variant === 'success' ? CheckCircle2 : AlertTriangle;

  return (
    <div className="toast-viewport">
      <div key={message} className={`toast-top toast-top-${variant}`} role="status">
        <span className="toast-top-icon">
          <Icon size={18} strokeWidth={2.25} />
        </span>
        <span className="toast-top-message">{message}</span>
        <button type="button" className="toast-top-close" onClick={onClose} aria-label="Dismiss">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
