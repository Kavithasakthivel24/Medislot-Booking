'use client';

import { useEffect, useMemo, useState } from 'react';
import { fetchAvailability, rescheduleAppointment } from '../api/appointments';

function nextDays(n) {
  const out = [];
  const today = new Date();
  for (let i = 0; i < n; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    out.push(d);
  }
  return out;
}

// Reuses the exact date/slot-picker pattern from the booking page (Stepper
// step 2) — same fetchAvailability call, same filter-chip/slot-btn classes —
// scoped to the doctor already on this appointment, so a patient can pick a
// new slot without leaving the dashboard or re-entering their details.
export default function RescheduleModal({ appointment, mode = 'reschedule', lookupToken, onClose, onRescheduled }) {
  const doctor = appointment.doctor || {};
  const doctorId = doctor.id || doctor._id;
  const days = useMemo(() => nextDays(7), []);
  const [date, setDate] = useState(days[0]);
  const [slot, setSlot] = useState('');
  const [bookedTimes, setBookedTimes] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setSlot('');
    if (!doctorId) {
      setBookedTimes([]);
      return;
    }
    let cancelled = false;
    fetchAvailability(doctorId, date)
      .then((data) => {
        if (!cancelled) setBookedTimes(data.bookedTimes || []);
      })
      .catch(() => {
        if (!cancelled) setBookedTimes([]);
      });
    return () => {
      cancelled = true;
    };
  }, [doctorId, date]);

  async function handleConfirm() {
    if (!slot) return;
    setSubmitting(true);
    setError('');
    try {
      const result = await rescheduleAppointment(appointment.id || appointment._id, { date, time: slot }, lookupToken);
      onRescheduled(result);
    } catch (err) {
      setError(err.message || 'Could not reschedule this appointment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const available = doctor.available || [];

  return (
    <div className="reschedule-modal-overlay" onClick={onClose}>
      <div className="reschedule-modal" onClick={(e) => e.stopPropagation()}>
        <div className="reschedule-modal-header">
          <div>
            <h2 className="reschedule-modal-title">
              {mode === 'rebook' ? 'Rebook appointment' : 'Reschedule appointment'}
            </h2>
            <p className="muted" style={{ marginTop: 4, fontSize: 13.5 }}>
              With {doctor.name} · {doctor.department}
            </p>
          </div>
          <button type="button" className="reschedule-modal-close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="reschedule-modal-body">
          <h3 style={{ fontSize: 15, marginBottom: 14 }}>Choose a date</h3>
          <div className="filters">
            {days.map((d) => {
              const isActive = d.toDateString() === date.toDateString();
              return (
                <button
                  key={d.toISOString()}
                  className={`filter-chip ${isActive ? 'active' : ''}`}
                  onClick={() => setDate(d)}
                >
                  {d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}
                </button>
              );
            })}
          </div>

          <h3 style={{ fontSize: 15, margin: '18px 0 14px' }}>Choose a new time</h3>
          {available.length === 0 ? (
            <p className="muted">This doctor hasn't published any time slots right now.</p>
          ) : (
            <div className="slot-grid">
              {available.map((s, i) => {
                const isTaken = bookedTimes.includes(s);
                return (
                  <button
                    key={s}
                    className={`slot-btn mount-fade-item ${slot === s ? 'selected' : ''} ${isTaken ? 'disabled' : ''}`}
                    style={{ '--mount-delay': `${Math.min(i, 5) * 60}ms` }}
                    disabled={isTaken}
                    title={isTaken ? 'Already booked' : undefined}
                    onClick={() => setSlot(s)}
                  >
                    {s}
                    {isTaken ? ' · Booked' : ''}
                  </button>
                );
              })}
            </div>
          )}

          {error && (
            <p key={error} className="alert-enter" style={{ color: 'var(--danger, #d33)', marginTop: 14, fontSize: 14 }}>
              {error}
            </p>
          )}
        </div>

        <div className="reschedule-modal-footer">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!slot || submitting}
            onClick={handleConfirm}
          >
            {submitting ? 'Saving…' : 'Confirm new slot'}
          </button>
        </div>
      </div>
    </div>
  );
}
