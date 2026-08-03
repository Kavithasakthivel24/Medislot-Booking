'use client';

import { AuthProvider } from '../context/AuthContext';

// Only AuthProvider here — QueueProvider (queue/vitals data) is staff-only and
// lives in the clinic-staff app instead, since patients never touch the queue.
export function Providers({ children }) {
  return <AuthProvider>{children}</AuthProvider>;
}
