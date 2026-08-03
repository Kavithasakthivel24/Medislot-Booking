'use client';

import { AuthProvider } from '../context/AuthContext';
import { QueueProvider } from '../context/QueueContext';

export default function Providers({ children }) {
  return (
    <AuthProvider>
      <QueueProvider>{children}</QueueProvider>
    </AuthProvider>
  );
}
