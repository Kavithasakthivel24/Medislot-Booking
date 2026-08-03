'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Phone, Mail, MapPin, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CLINIC_PHONE_DISPLAY, CLINIC_PHONE_TEL } from '../lib/siteConfig';
import OpscareLogo from './OpscareLogo';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const baseLinks = [
    { to: '/', label: 'Home' },
    { to: '/doctors', label: 'Doctors' },
    { to: '/services', label: 'Services' },
  ];

  // Staff accounts (doctor/nurse/receptionist/admin) don't have a working dashboard
  // on the public site anymore — that lives in the staff portal — so they just get
  // the same "My appointments" link as everyone else here.
  const links = [...baseLinks, { to: '/dashboard', label: 'My appointments' }, { to: '/about', label: 'About' }, { to: '/contact', label: 'Contact' }];

  function isActive(to) {
    if (to === '/') return pathname === '/';
    return pathname === to || pathname.startsWith(`${to}/`);
  }

  function handleLogout() {
    logout();
    router.push('/');
  }

  return (
    <>
      <header className="nav">
      <div className="nav-inner">
        <Link href="/" className="brand">
          <OpscareLogo className="brand-logo" height={30} />
          Opscare
        </Link>
        <nav className={`nav-links ${open ? 'open' : ''}`} onClick={() => setOpen(false)}>
          {links.map((l) => (
            <Link key={l.to} href={l.to} className={isActive(l.to) ? 'active' : ''}>
              {l.label}
            </Link>
          ))}
          <Link href="/booking" className="nav-cta">Book a visit</Link>
          {isAuthenticated ? (
            <button
              type="button"
              className="nav-cta"
              style={{ background: 'transparent', border: '1px solid currentColor' }}
              onClick={handleLogout}
            >
              Log out ({user?.name?.split(' ')[0]})
            </button>
          ) : (
            <Link href="/login" className={isActive('/login') ? 'active' : ''}>
              Sign in
            </Link>
          )}
        </nav>
        <button className="nav-toggle" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu">
          {open ? '✕' : '☰'}
        </button>
      </div>
      </header>

      <button
        className="quick-contact-fab"
        onClick={() => setContactOpen(true)}
        aria-label="Quick contact"
      >
        <Phone size={20} />
        <span className="quick-contact-fab-dot" />
      </button>

      <div className={`quick-contact-overlay ${contactOpen ? 'open' : ''}`} onClick={() => setContactOpen(false)} />

      <aside className={`quick-contact-panel ${contactOpen ? 'open' : ''}`}>
        <div className="quick-contact-head">
          <span>Quick contact</span>
          <button className="quick-contact-close" onClick={() => setContactOpen(false)} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <a href={`tel:${CLINIC_PHONE_TEL}`} className="quick-contact-card">
          <span className="quick-contact-icon"><Phone size={20} /></span>
          <span>
            <span className="quick-contact-label">Phone</span>
            <span className="quick-contact-value">{CLINIC_PHONE_DISPLAY}</span>
          </span>
        </a>

        <a href="mailto:care@opscare.example" className="quick-contact-card">
          <span className="quick-contact-icon"><Mail size={20} /></span>
          <span>
            <span className="quick-contact-label">Email</span>
            <span className="quick-contact-value">care@opscare.example</span>
          </span>
        </a>

        <div className="quick-contact-card quick-contact-card-static">
          <span className="quick-contact-icon"><MapPin size={20} /></span>
          <span>
            <span className="quick-contact-label">Location</span>
            <span className="quick-contact-value">18 Elm Grove Road, Chennai, Tamil Nadu</span>
          </span>
        </div>

        <div className="quick-contact-hours">Mon–Sat, 8am–8pm · All systems operational</div>
      </aside>
    </>
  );
}
