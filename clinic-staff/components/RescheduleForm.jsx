'use client';

import { useEffect, useState } from 'react';
import { fetchAvailability, rescheduleAppointment } from '../api/appointments';

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

// Simpler staff-side counterpart to clinic-public's RescheduleModal — same
// backend endpoint, but a basic date input + slot dropdown instead of the
// public site's full date-chip/slot-grid picker, since this is a phone-in
// workflow rather than a patient-facing booking flow.
export default function RescheduleForm({ appointment, mode = 'reschedule', onClose, onRescheduled }) {
  const doctor = appointment.doctor || {};
  const doctorId = doctor.id || doctor._id;
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState('');
  const [bookedTimes, setBookedTimes] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setTime('');
    if (!doctorId || !date) {
      setBookedTimes([]);
      return;
    }
    let cancelled = false;
    fetchAvailability(doctorId, new Date(`${date}T00:00:00`))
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

  async function handleSubmit(e) {
    e.preventDefault();
    if (!time) {
      setError('Pick a time slot.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const result = await rescheduleAppointment(appointment._id || appointment.id, { date, time });
      onRescheduled(result);
    } catch (err) {
      setError(err.message || 'Could not reschedule this appointment.');
    } finally {
      setSubmitting(false);
    }
  }

  const available = doctor.available || [];

  return (
    <form className="card mount-fade-item" style={{ marginTop: 12 }} onSubmit={handleSubmit}>
      <h3 style={{ fontSize: 15, marginBottom: 14 }}>
        {mode === 'rebook' ? 'Rebook' : 'Reschedule'} — {appointment.patientName} with {doctor.name}
      </h3>
      <div className="vitals-grid">
        <div className="form-group">
          <label>New date</label>
          <input type="date" value={date} min={todayISO()} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="form-group">
          <label>New time</label>
          <select value={time} onChange={(e) => setTime(e.target.value)}>
            <option value="">Select a slot</option>
            {available.map((s) => (
              <option key={s} value={s} disabled={bookedTimes.includes(s)}>
                {s}
                {bookedTimes.includes(s) ? ' — taken' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>
      {available.length === 0 && (
        <p className="muted" style={{ fontSize: 13, marginBottom: 12 }}>
          This doctor hasn't published any time slots right now.
        </p>
      )}
      {error && (
        <p key={error} className="alert-enter" style={{ color: 'var(--danger, #d33)', marginBottom: 12, fontSize: 14 }}>
          {error}
        </p>
      )}
      <div style={{ display: 'flex', gap: 10 }}>
        <button className="btn btn-primary" type="submit" disabled={submitting}>
          {submitting ? 'Saving…' : 'Confirm new slot'}
        </button>
        <button className="btn btn-outline" type="button" onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  );
}
