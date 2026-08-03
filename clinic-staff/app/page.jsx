'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';

const dashboardPathByRole = {
  doctor: '/doctor',
  nurse: '/nurse',
  receptionist: '/receptionist',
  admin: '/admin',
};

export default function Home() {
  const { user, isAuthenticated, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    router.replace(dashboardPathByRole[user.role] || '/login');
  }, [loading, isAuthenticated, user, router]);

  return (
    <div className="container" style={{ paddingTop: 80, paddingBottom: 80 }}>
      <p className="muted loading-text">Loading…</p>
    </div>
  );
}
