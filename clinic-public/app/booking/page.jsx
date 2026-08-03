'use client';
 
import { useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { fetchDoctors, fetchDoctorById } from "../../api/doctors";
import { createAppointment, fetchAvailability } from "../../api/appointments";
import { CLINIC_PHONE_DISPLAY, CLINIC_PHONE_TEL } from "../../lib/siteConfig";
import Stepper from "../../components/Stepper";
import SuccessCheck from "../../components/SuccessCheck";
 
const EASE = [0.22, 1, 0.36, 1];
const panelVariants = {
  enter: (dir) => ({ opacity: 0, x: dir * 24 }),
  center: { opacity: 1, x: 0 },
  exit: (dir) => ({ opacity: 0, x: -dir * 24 }),
};
 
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
 
function BookingContent() {
  const params = useSearchParams();
  const router = useRouter();
  const preselected = params.get("doctor");
  const isUrgent = params.get("urgent") === "true";
 
  const [step, setStep] = useState(preselected ? 2 : 1);
  const [direction, setDirection] = useState(1);
  const shouldReduceMotion = useReducedMotion();
  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState(preselected || "");
  const [doctor, setDoctor] = useState(null);
  const [date, setDate] = useState(nextDays(7)[0]);
  const [slot, setSlot] = useState("");
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    reason: isUrgent ? "Urgent — please prioritize" : "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [ticket, setTicket] = useState(null); // { code } returned by the server on confirm
  const [bookedTimes, setBookedTimes] = useState([]);
 
  const days = useMemo(() => nextDays(7), []);
 
  // Refresh which slots are already taken whenever the doctor or date changes,
  // so a slot someone else just grabbed shows as unavailable right away.
  useEffect(() => {
    if (!doctorId || !date) {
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
 
  // Load the doctor directory once for step 1's picker.
  useEffect(() => {
    fetchDoctors()
      .then(setDoctors)
      .catch(() => setDoctors([]));
  }, []);
 
  // Keep the full doctor record (with slots/fee) in sync with the current selection.
  useEffect(() => {
    if (!doctorId) {
      setDoctor(null);
      return;
    }
    const cached = doctors.find((d) => d.id === doctorId);
    if (cached) {
      setDoctor(cached);
      return;
    }
    fetchDoctorById(doctorId)
      .then(setDoctor)
      .catch(() => setDoctor(null));
  }, [doctorId, doctors]);
 
  function updateForm(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }
 
  function canContinue() {
    if (step === 1) return !!doctorId;
    if (step === 2) return !!slot;
    if (step === 3) return form.name.trim() && form.phone.trim().length >= 10;
    return true;
  }
 
  const stepHelp = {
    1: "Tap a doctor below to select them.",
    2: "Pick a date, then pick an open time slot.",
    3: "Just your name and phone number — that's all we need.",
    4: "",
  };
 
  async function handleConfirm() {
    setSubmitError("");
    setSubmitting(true);
    try {
      const { appointment } = await createAppointment({
        doctorId,
        date,
        time: slot,
        name: form.name,
        phone: form.phone,
        email: form.email,
        reason: form.reason,
        urgent: isUrgent,
      });
      setTicket(appointment);
      setDirection(1);
      setStep(4);
    } catch (err) {
      setSubmitError(err.message || "Could not confirm your booking. Please try again.");
      // Someone else may have just taken this slot (or the doctor removed it) —
      // refresh what's actually available and drop the stale selection.
      fetchAvailability(doctorId, date)
        .then((data) => setBookedTimes(data.bookedTimes || []))
        .catch(() => {});
      setSlot("");
    } finally {
      setSubmitting(false);
    }
  }
 
  return (
    <div className="container">
      <div className="page-head">
        <h1>Schedule an appointment</h1>
        <p>Four quick steps — no account needed to hold your slot.</p>
      </div>
 
      <Stepper step={step} />
 
      {isUrgent && step < 4 && (
        <div className="urgent-banner">
          <span>🚨</span>
          <span>
            Marked as an urgent visit — for severe or sudden symptoms, please
            call <a href={`tel:${CLINIC_PHONE_TEL}`}>{CLINIC_PHONE_DISPLAY}</a> instead of
            waiting for a slot.
          </span>
        </div>
      )}
 
      {step < 4 && doctor && (
        <div className="selection-summary">
          <div
            className="doctor-avatar"
            style={{ width: 36, height: 36, fontSize: 13 }}
          >
            {doctor.initials}
          </div>
          <span>
            <strong>{doctor.name}</strong> · {doctor.department}
          </span>
          {slot && step >= 2 && (
            <span className="muted">
              ·{" "}
              {date.toLocaleDateString(undefined, {
                day: "numeric",
                month: "short",
              })}
              , {slot}
            </span>
          )}
        </div>
      )}
 
      {stepHelp[step] && <p className="step-help">{stepHelp[step]}</p>}
 
      <AnimatePresence mode="wait" custom={direction} initial={false}>
      {step === 1 && (
        <motion.div
          key="step1"
          className="doctor-grid"
          custom={direction}
          variants={panelVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.3, ease: EASE }}
        >
          {doctors.map((d, i) => (
            <button
              key={d.id}
              onClick={() => setDoctorId(d.id)}
              className="doctor-card mount-fade-item"
              style={{
                textAlign: "left",
                border:
                  d.id === doctorId ? "1px solid var(--primary)" : undefined,
                "--mount-delay": `${Math.min(i, 5) * 70}ms`,
              }}
            >
              <div className="doctor-top">
                <div className="doctor-avatar">{d.initials}</div>
                <div>
                  <div className="doctor-name">{d.name}</div>
                  <div className="doctor-dept">{d.department}</div>
                </div>
              </div>
              <div className="doctor-meta">
                <span>{d.experience} yrs exp</span>
                <span>₹{d.fee}</span>
              </div>
            </button>
          ))}
        </motion.div>
      )}
 
      {step === 2 && doctor && (
        <motion.div
          key="step2"
          className="card"
          custom={direction}
          variants={panelVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.3, ease: EASE }}
          style={{ maxWidth: 640 }}
        >
          <h3 style={{ fontSize: 15, marginBottom: 14 }}>Choose a date</h3>
          <div className="filters">
            {days.map((d) => {
              const isActive = d.toDateString() === date.toDateString();
              return (
                <button
                  key={d.toISOString()}
                  className={`filter-chip ${isActive ? "active" : ""}`}
                  onClick={() => setDate(d)}
                >
                  {d.toLocaleDateString(undefined, {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                  })}
                </button>
              );
            })}
          </div>
          <h3 style={{ fontSize: 15, margin: "18px 0 14px" }}>
            Choose a time with {doctor.name}
          </h3>
          <div className="slot-grid">
            {doctor.available.map((s, i) => {
              const isTaken = bookedTimes.includes(s);
              return (
                <button
                  key={s}
                  className={`slot-btn mount-fade-item ${slot === s ? "selected" : ""} ${isTaken ? "disabled" : ""}`}
                  style={{ "--mount-delay": `${Math.min(i, 5) * 60}ms` }}
                  disabled={isTaken}
                  title={isTaken ? "Already booked" : undefined}
                  onClick={() => setSlot(s)}
                >
                  {s}
                  {isTaken ? " · Booked" : ""}
                </button>
              );
            })}
          </div>
          {doctor.available.length > 0 && doctor.available.every((s) => bookedTimes.includes(s)) && (
            <p className="muted" style={{ marginTop: 10 }}>
              All slots for this day are taken — try another date.
            </p>
          )}
        </motion.div>
      )}
 
      {step === 3 && (
        <motion.div
          key="step3"
          className="card narrow"
          custom={direction}
          variants={panelVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.3, ease: EASE }}
        >
          <div className="form-group">
            <label>Full name</label>
            <input
              value={form.name}
              onChange={(e) => updateForm("name", e.target.value)}
              placeholder="Your name"
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Phone number</label>
              <input
                value={form.phone}
                onChange={(e) => updateForm("phone", e.target.value)}
                placeholder="10-digit number"
              />
            </div>
            <div className="form-group">
              <label>Email (optional)</label>
              <input
                value={form.email}
                onChange={(e) => updateForm("email", e.target.value)}
                placeholder="you@email.com"
              />
            </div>
          </div>
          <div className="form-group">
            <label>Reason for visit (optional)</label>
            <textarea
              rows={3}
              value={form.reason}
              onChange={(e) => updateForm("reason", e.target.value)}
              placeholder="Briefly describe your symptoms"
            />
          </div>
          {submitError && (
            <p key={submitError} className="alert-enter" style={{ color: "var(--danger, #d33)", fontSize: 14 }}>{submitError}</p>
          )}
        </motion.div>
      )}
 
      {step === 4 && doctor && ticket && (
        <motion.div
          key="step4"
          custom={direction}
          variants={panelVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.3, ease: EASE }}
        >
          <motion.div
            className="success-check-wrap"
            initial={shouldReduceMotion ? false : { scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
          >
            <SuccessCheck size={48} />
          </motion.div>
          <motion.div
            className="ticket"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.35, ease: EASE }}
          >
            <div className="ticket-main">
              <div className="ticket-row">
                <span className="label">Patient</span>
                <span>{form.name}</span>
              </div>
              <div className="ticket-row">
                <span className="label">Doctor</span>
                <span>{doctor.name}</span>
              </div>
              <div className="ticket-row">
                <span className="label">Department</span>
                <span>{doctor.department}</span>
              </div>
              <div className="ticket-row">
                <span className="label">Date</span>
                <span>
                  {date.toLocaleDateString(undefined, {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}
                </span>
              </div>
              <div className="ticket-row">
                <span className="label">Fee</span>
                <span>₹{doctor.fee}, payable at clinic</span>
              </div>
            </div>
            <div className="ticket-stub">
              <span className="ticket-code">{ticket.code}</span>
              <span className="ticket-time">{slot}</span>
            </div>
          </motion.div>
          <p className="muted" style={{ marginTop: 16 }}>
            Saved to the clinic's system — keep your booking code {ticket.code} handy at check-in.
          </p>
          <button
            className="btn btn-primary"
            style={{ marginTop: 16 }}
            onClick={() => router.push("/dashboard")}
          >
            Go to my appointments
          </button>
        </motion.div>
      )}
      </AnimatePresence>
 
      {step < 4 && (
        <div style={{ marginTop: 28 }}>
          <div style={{ display: "flex", gap: 12 }}>
            {step > 1 && (
              <button
                className="btn btn-outline"
                onClick={() => {
                  setDirection(-1);
                  setStep(step - 1);
                }}
              >
                Back
              </button>
            )}
            <button
              className="btn btn-primary"
              disabled={!canContinue() || submitting}
              onClick={() => {
                if (step === 3) {
                  handleConfirm();
                } else {
                  setDirection(1);
                  setStep(step + 1);
                }
              }}
            >
              {step === 3 ? (submitting ? "Confirming…" : "Confirm booking") : "Continue"}
            </button>
          </div>
          {!canContinue() && (
            <p className="muted" style={{ marginTop: 10 }}>
              {step === 1 && "Select a doctor to continue."}
              {step === 2 && "Pick a time slot to continue."}
              {step === 3 && "Enter your name and a valid phone number."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
 
export default function Booking() {
  return (
    <Suspense fallback={<div className="container">Loading…</div>}>
      <BookingContent />
    </Suspense>
  );
}