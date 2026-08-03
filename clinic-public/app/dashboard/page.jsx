'use client';

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '../../context/AuthContext'
import { fetchMyAppointments, lookupByCode, requestLookupOtp, verifyLookupOtp, fetchVerifiedLookup, cancelAppointment } from '../../api/appointments'
import RescheduleModal from '../../components/RescheduleModal'
import Toast from '../../components/Toast'

const badgeClass = { upcoming: 'badge-upcoming', completed: 'badge-completed', cancelled: 'badge-cancelled', rescheduled: 'badge-rescheduled' }
const STAFF_URL = process.env.NEXT_PUBLIC_STAFF_URL || '#'

// Passive poll cadence while the tab is in the foreground — mirrors the staff
// portal's QueueContext so a doctor completing a consultation (which flips the
// linked appointment to "completed" server-side) shows up here without the
// patient needing to reload.
const LIVE_POLL_MS = 8000;
// Slower cadence while the tab is backgrounded — still catches changes, but
// there's no one looking at it right now.
const BACKGROUND_POLL_MS = 30000;

export default function Dashboard() {
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(isAuthenticated)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [rescheduleTarget, setRescheduleTarget] = useState(null) // { appointment, mode }

  // Guest lookup fields, used when the visitor isn't signed in
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [lookedUp, setLookedUp] = useState(false)
  // Phone-based guest lookup now requires OTP verification — a bare phone
  // number used to be enough to pull up anyone's bookings. 'idle' shows the
  // phone form; 'sent' shows the "enter the code we texted you" step.
  const [otpStage, setOtpStage] = useState('idle')
  const [otpValue, setOtpValue] = useState('')
  const [otpPhone, setOtpPhone] = useState('') // phone number the pending code was sent to
  const [otpSubmitting, setOtpSubmitting] = useState(false)
  // Short-lived token from a verified phone lookup, so the background poll
  // below can keep refreshing without asking for a new code every few seconds.
  const [lookupToken, setLookupToken] = useState('')
  // Latest lookup a guest completed successfully, so the poll can repeat it
  // without depending on (and re-triggering on) the input state.
  const lookupParamsRef = useRef({ mode: 'code', code: '', token: '' })

  const isStaff = isAuthenticated && user?.role && user.role !== 'patient'
  // A live appointment list is on screen either once a signed-in patient is
  // loaded, or once a guest has successfully looked their booking up.
  const canPoll = (isAuthenticated && !isStaff) || lookedUp

  // silent=true skips the loading/error UI churn — used by the background
  // poll so a routine refresh doesn't flash a spinner every 8 seconds.
  const refresh = useCallback(async ({ silent } = {}) => {
    if (!canPoll) return
    if (!silent) setLoading(true)
    try {
      let data
      if (isAuthenticated) {
        data = await fetchMyAppointments()
      } else if (lookupParamsRef.current.mode === 'token') {
        data = await fetchVerifiedLookup(lookupParamsRef.current.token)
      } else {
        data = await lookupByCode(lookupParamsRef.current.code)
      }
      setAppointments(data)
    } catch (err) {
      if (!silent) setError(err.message || 'Could not load your appointments.')
    } finally {
      if (!silent) setLoading(false)
    }
  }, [canPoll, isAuthenticated])

  // Initial load for a signed-in patient.
  useEffect(() => {
    if (!isAuthenticated || isStaff) return
    refresh()
  }, [isAuthenticated, isStaff, refresh])

  // Background poll — same visibility-aware pattern as the staff queue: fast
  // while the tab is visible, slower while backgrounded, and an immediate
  // (silent) refresh the moment the tab regains focus.
  useEffect(() => {
    if (!canPoll) return

    function poll() {
      refresh({ silent: true })
    }

    let interval = setInterval(poll, document.hidden ? BACKGROUND_POLL_MS : LIVE_POLL_MS)

    function handleVisibilityChange() {
      clearInterval(interval)
      if (!document.hidden) poll()
      interval = setInterval(poll, document.hidden ? BACKGROUND_POLL_MS : LIVE_POLL_MS)
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('focus', poll)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('focus', poll)
    }
  }, [canPoll, refresh])

  async function handleCodeLookup(e) {
    e.preventDefault()
    setError('')
    setSuccessMsg('')
    setLoading(true)
    try {
      const data = await lookupByCode(code)
      setAppointments(data)
      setLookedUp(true)
      lookupParamsRef.current = { mode: 'code', code, token: '' }
    } catch (err) {
      setError(err.message || 'No appointment found for that booking code.')
    } finally {
      setLoading(false)
    }
  }

  async function handleSendOtp(e) {
    e.preventDefault()
    setError('')
    setSuccessMsg('')
    setOtpSubmitting(true)
    try {
      const { message } = await requestLookupOtp(phone)
      setOtpPhone(phone)
      setOtpStage('sent')
      setSuccessMsg(message)
    } catch (err) {
      setError(err.message || 'Could not send a verification code. Please try again.')
    } finally {
      setOtpSubmitting(false)
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault()
    setError('')
    setSuccessMsg('')
    setOtpSubmitting(true)
    try {
      const { appointments: data, lookupToken: token } = await verifyLookupOtp({ phone: otpPhone, code: otpValue })
      setAppointments(data)
      setLookedUp(true)
      setLookupToken(token)
      lookupParamsRef.current = { mode: 'token', code: '', token }
    } catch (err) {
      setError(err.message || "That code didn't match. Please try again.")
    } finally {
      setOtpSubmitting(false)
    }
  }

  function useAnotherNumber() {
    setOtpStage('idle')
    setOtpValue('')
    setError('')
  }

  async function handleCancel(id) {
    // A guest who looked up by booking code alone never proved phone
    // ownership, so there's no token to authorize this with — only a
    // phone-verified guest (lookupToken set) or a signed-in patient can
    // actually cancel. Catch this before the request rather than showing a
    // raw "not authorized" from the server.
    if (!isAuthenticated && !lookupToken) {
      setError('Verify your phone number above to manage this booking — a booking code alone is view-only.')
      return
    }
    try {
      await cancelAppointment(id, !isAuthenticated ? lookupToken : undefined)
      setAppointments((prev) => prev.map((a) => (a._id === id ? { ...a, status: 'cancelled' } : a)))
    } catch (err) {
      setError(err.message || 'Could not cancel that appointment.')
    }
  }

  function openReschedule(appointment, mode) {
    if (!isAuthenticated && !lookupToken) {
      setError('Verify your phone number above to manage this booking — a booking code alone is view-only.')
      return
    }
    setError('')
    setSuccessMsg('')
    setRescheduleTarget({ appointment, mode })
  }

  function handleRescheduled({ oldAppointment, newAppointment }) {
    setAppointments((prev) => {
      const updated = prev.map((a) => (a._id === oldAppointment._id ? { ...a, ...oldAppointment } : a))
      return [newAppointment, ...updated]
    })
    setRescheduleTarget(null)
    setSuccessMsg(
      `${rescheduleTarget?.mode === 'rebook' ? 'Rebooked' : 'Rescheduled'} — appointment ${newAppointment.code} confirmed for ${newAppointment.time} on ${new Date(newAppointment.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}.`
    )
  }

  // This page is patient booking history only. Staff accounts (doctor, nurse,
  // receptionist, admin) have their working dashboards on the staff portal instead.
  if (!authLoading && isStaff) {
    return (
      <div className="container page-head center">
        <h1>You're signed in as staff</h1>
        <p className="muted" style={{ marginTop: 8, marginBottom: 20 }}>
          This site is for patients. Head to the staff portal to reach your {user.role} dashboard.
        </p>
        <a href={STAFF_URL} className="btn btn-primary">Go to staff portal</a>
      </div>
    )
  }

  return (
    <div className="container">
      <div className="page-head">
        <h1>My appointments</h1>
        <p>Live data from your account, pulled straight from the clinic's system.</p>
      </div>

      {!isAuthenticated && !lookedUp && (
        <div className="card narrow" style={{ marginBottom: 32 }}>
          <h3 style={{ fontSize: 15, marginBottom: 10 }}>Look up a guest booking</h3>
          <p className="muted" style={{ marginBottom: 14 }}>
            Booked without an account? Look it up with your booking code, or verify your phone
            number to see everything booked under it.
          </p>

          <form onSubmit={handleCodeLookup} style={{ marginBottom: 22 }}>
            <div className="form-group">
              <label>Booking code</label>
              <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="MC-1234" />
            </div>
            <button className="btn btn-primary" type="submit" disabled={!code.trim() || loading}>
              Find my appointment
            </button>
          </form>

          <div className="muted" style={{ fontSize: 13, marginBottom: 14 }}>— or —</div>

          {otpStage === 'idle' ? (
            <form onSubmit={handleSendOtp}>
              <div className="form-group">
                <label>Phone number</label>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit number" />
              </div>
              <button className="btn btn-outline" type="submit" disabled={!phone.trim() || otpSubmitting}>
                {otpSubmitting ? 'Sending code…' : 'Send verification code'}
              </button>
              <p className="muted" style={{ marginTop: 10, fontSize: 13 }}>
                We'll text a 6-digit code to that number to confirm it's yours before showing
                anything booked under it.
              </p>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp}>
              <div className="form-group">
                <label>Enter the code sent to {otpPhone}</label>
                <input
                  value={otpValue}
                  onChange={(e) => setOtpValue(e.target.value)}
                  placeholder="6-digit code"
                  maxLength={6}
                  inputMode="numeric"
                />
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <button
                  className="btn btn-primary"
                  type="submit"
                  disabled={otpValue.trim().length !== 6 || otpSubmitting}
                >
                  {otpSubmitting ? 'Verifying…' : 'Verify & view appointments'}
                </button>
                <button type="button" className="btn btn-outline" onClick={useAnotherNumber}>
                  Use a different number
                </button>
              </div>
            </form>
          )}

          <p className="muted" style={{ marginTop: 12 }}>
            Or <Link href="/login">sign in</Link> to see all your bookings automatically.
          </p>
        </div>
      )}

      <Toast message={error} variant="error" onClose={() => setError('')} />
      <Toast message={successMsg} variant="success" onClose={() => setSuccessMsg('')} />

      {loading && <p className="muted loading-text">Loading…</p>}

      {!loading && appointments.length > 0 && (
        <div className="appt-list" style={{ marginBottom: 40 }}>
          {appointments.map((a, i) => (
            <div className="appt-card mount-fade-item" style={{ '--mount-delay': `${Math.min(i, 5) * 70}ms` }} key={a._id}>
              <div className="appt-date">
                <span className="d">{new Date(a.date).getDate()}</span>
                <span className="m">{new Date(a.date).toLocaleDateString(undefined, { month: 'short' })}</span>
              </div>
              <div className="doctor-avatar" style={{ width: 44, height: 44, fontSize: 15 }}>{a.doctor?.initials}</div>
              <div style={{ flex: 1 }}>
                <div className="doctor-name">{a.doctor?.name}</div>
                <div className="doctor-dept">{a.doctor?.department}</div>
              </div>
              <div className="muted" style={{ fontFamily: 'var(--font-mono)' }}>{a.time}</div>
              <span className={`badge ${badgeClass[a.status]}`}>{a.status}</span>
              {a.status === 'upcoming' && (
                <>
                  <button className="btn btn-outline" onClick={() => openReschedule(a, 'reschedule')} style={{ marginLeft: 12 }}>
                    Reschedule
                  </button>
                  <button className="btn btn-outline" onClick={() => handleCancel(a._id)} style={{ marginLeft: 12 }}>
                    Cancel
                  </button>
                </>
              )}
              {a.status === 'cancelled' && (
                <button className="btn btn-outline" onClick={() => openReschedule(a, 'rebook')} style={{ marginLeft: 12 }}>
                  Rebook
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {!loading && appointments.length === 0 && (isAuthenticated || lookedUp) && (
        <div className="empty-state" style={{ marginBottom: 32 }}>
          <h3>No appointments yet</h3>
          <p className="muted">Once you book a visit, it'll show up here.</p>
        </div>
      )}

      {/* <Link href="/doctors" className="btn btn-primary">Book another visit</Link> */}

      <div className="center" style={{ marginTop: 8 }}>
        <Link href="/doctors" className="btn btn-primary">Book another visit</Link>
      </div>

      {rescheduleTarget && (
        <RescheduleModal
          appointment={rescheduleTarget.appointment}
          mode={rescheduleTarget.mode}
          lookupToken={!isAuthenticated ? lookupToken : undefined}
          onClose={() => setRescheduleTarget(null)}
          onRescheduled={handleRescheduled}
        />
      )}
    </div>
  )
}
