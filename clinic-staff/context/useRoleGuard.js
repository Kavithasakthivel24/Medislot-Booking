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

// Use at the top of a role-specific page, e.g. useRoleGuard('doctor').
// Returns { user, ready } — render your real content only once ready is true,
// so nothing flashes on screen before the redirect happens.
export function useRoleGuard(requiredRole) {
  const { user, isAuthenticated, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    if (user.role !== requiredRole) {
      router.replace(dashboardPathByRole[user.role] || '/login');
    }
  }, [loading, isAuthenticated, user, requiredRole, router]);

  const ready = !loading && isAuthenticated && user?.role === requiredRole;
  return { user, ready };
}
