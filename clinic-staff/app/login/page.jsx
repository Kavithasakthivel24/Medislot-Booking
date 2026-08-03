'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';

const dashboardPathByRole = {
  doctor: '/doctor',
  nurse: '/nurse',
  receptionist: '/receptionist',
  admin: '/admin',
};

export default function StaffLogin() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const router = useRouter();
  const { login } = useAuth();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login({ identifier, password });
      if (user.role === 'patient') {
        setError('This account is a patient account — please use the public site to sign in instead.');
        setShakeKey((k) => k + 1);
        return;
      }
      router.push(dashboardPathByRole[user.role] || '/login');
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
      setShakeKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container narrow" style={{ paddingTop: 56, paddingBottom: 56 }}>
      <div className="card">
        <h2 style={{ fontSize: 22, marginBottom: 6 }}>Staff sign in</h2>
        <p className="muted" style={{ marginBottom: 20 }}>
          Doctors, nurses, receptionists, and admins sign in here.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email or phone</label>
            <input
              key={`identifier-${shakeKey}`}
              className={error ? 'field-invalid' : ''}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="you@opscare.example"
              required
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              key={`password-${shakeKey}`}
              className={error ? 'field-invalid' : ''}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              minLength={6}
              required
            />
          </div>
          {error && (
            <p key={error} className="alert-enter" style={{ color: 'var(--danger, #d33)', marginBottom: 12, fontSize: 14 }}>
              {error}
            </p>
          )}
          <button className="btn btn-primary btn-full" type="submit" disabled={submitting}>
            {submitting ? 'Please wait…' : 'Sign in'}
          </button>
        </form>

        <p className="muted center" style={{ marginTop: 16, fontSize: 13 }}>
          Don't have an account? Ask an admin to create one for you.
        </p>
      </div>
    </div>
  );
}
