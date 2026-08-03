'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import OpscareLogo from './OpscareLogo';

const dashboardPathByRole = {
  doctor: '/doctor',
  nurse: '/nurse',
  receptionist: '/receptionist',
  admin: '/admin',
};

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const publicUrl = process.env.NEXT_PUBLIC_PUBLIC_URL || 'http://localhost:2500';

  function handleLogout() {
    setOpen(false);
    logout();
    router.push('/login');
  }

  const ownDashboard = user ? dashboardPathByRole[user.role] : null;

  return (
    <header className="nav">
      <div className="nav-inner">
        <Link href={ownDashboard || '/'} className="brand" onClick={() => setOpen(false)}>
          <OpscareLogo className="brand-logo" height={30} />
          Opscare Staff
        </Link>
        <nav className={`nav-links ${open ? 'open' : ''}`} onClick={() => setOpen(false)}>
          {ownDashboard && (
            <Link href={ownDashboard} className={pathname === ownDashboard ? 'active' : ''}>
              {user.role === 'doctor' && 'Doctor dashboard'}
              {user.role === 'nurse' && 'Nurse station'}
              {user.role === 'receptionist' && 'Front desk'}
              {user.role === 'admin' && 'Admin panel'}
            </Link>
          )}
          <a href={publicUrl} target="_blank" rel="noopener noreferrer">
            View public site
          </a>
          {isAuthenticated && (
            <button
              type="button"
              className="nav-cta"
              style={{ background: 'transparent', border: '1px solid currentColor' }}
              onClick={handleLogout}
            >
              Log out ({user?.name?.split(' ')[0]})
            </button>
          )}
        </nav>
        <button className="nav-toggle" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu">
          {open ? '✕' : '☰'}
        </button>
      </div>
    </header>
  );
}
