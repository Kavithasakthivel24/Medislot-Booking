"use client";

import { useState, useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useRoleGuard } from "../../context/useRoleGuard";
import { useQueue } from "../../context/QueueContext";
import { updateDoctor } from "../../api/doctors";
import { fetchAllAppointments } from "../../api/appointments";
import useValueFlash from "../../components/useValueFlash";
import StatNumber from "../../components/StatNumber";
import { StaggerGroup, StaggerItem } from "../../components/StaggerReveal";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function todayISODate() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Kept in sync with clinic-public/data/doctors.js `allSlots` — this is the
// full menu of time slots a doctor can choose to offer. Changing which ones
// are checked here is what actually updates what patients see on the public
// booking page, since both apps read/write the same `available` field.
const ALL_SLOTS = [
  "09:00 AM",
  "09:30 AM",
  "10:30 AM",
  "11:00 AM",
  "02:00 PM",
  "02:30 PM",
  "04:00 PM",
  "04:30 PM",
];

export default function DoctorDashboard() {
  const { user, ready } = useRoleGuard("doctor");
  const { queue, completeConsultation } = useQueue();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveOk, setSaveOk] = useState(false);

  const [view, setView] = useState("queue"); // 'queue' | 'appointments'
  const [apptDate, setApptDate] = useState(todayISO());
  const [completedDay, setCompletedDay] = useState(todayISODate());
  const [appointments, setAppointments] = useState([]);
  const [loadingAppts, setLoadingAppts] = useState(false);
  const [apptsError, setApptsError] = useState(false);

  useEffect(() => {
    if (view !== "appointments") return;
    setLoadingAppts(true);
    setApptsError(false);
    // The backend automatically scopes this to the logged-in doctor's own
    // profile — no doctorId needed, a doctor account can only ever see their own.
    fetchAllAppointments({ date: apptDate })
      .then(setAppointments)
      .catch(() => setApptsError(true))
      .finally(() => setLoadingAppts(false));
  }, [view, apptDate]);

  const doctorProfile = user?.doctorProfile;
  const doctorId = doctorProfile?.id || doctorProfile?._id;

  const waiting = queue.filter(
    (p) => p.doctorId === doctorId && p.status === "with-doctor",
  );
  // Bug fix: this used to just filter by status === 'completed' with no date
  // check at all, so it silently accumulated every completed consultation
  // ever, not just today's. `updatedAt` is when the entry's status last
  // changed (i.e. the moment it was marked completed), so it's the right
  // field to scope "completed on this day" by.
  const completedForDay = queue.filter((p) => {
    if (p.doctorId !== doctorId || p.status !== "completed") return false;
    const d = new Date(p.updatedAt || p.createdAt);
    const dISO = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return dISO === completedDay;
  });

  const shouldReduceMotion = useReducedMotion();

  const waitingFlash = useValueFlash(waiting.length);
  const completedFlash = useValueFlash(completedForDay.length);

  if (!ready) {
    return (
      <div className="container" style={{ paddingTop: 80, paddingBottom: 80 }}>
        <p className="muted loading-text">Loading…</p>
      </div>
    );
  }

  function startEditing() {
    setForm({
      department: doctorProfile.department || "",
      qualification: doctorProfile.qualification || "",
      experience: doctorProfile.experience ?? "",
      fee: doctorProfile.fee ?? "",
      bio: doctorProfile.bio || "",
      available: doctorProfile.available || [],
    });
    setSaveError("");
    setSaveOk(false);
    setEditing(true);
  }

  function toggleSlot(s) {
    setForm((f) => ({
      ...f,
      available: f.available.includes(s)
        ? f.available.filter((x) => x !== s)
        : [...f.available, s],
    }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setSaveError("");
    setSaveOk(false);
    try {
      await updateDoctor(doctorId, {
        department: form.department,
        qualification: form.qualification,
        experience: Number(form.experience),
        fee: Number(form.fee),
        bio: form.bio,
        available: form.available,
      });
      setSaveOk(true);
      setEditing(false);
      // A full reload is the simplest way to pick up the fresh profile in
      // user.doctorProfile without a second endpoint just for that.
      setTimeout(() => window.location.reload(), 600);
    } catch (err) {
      setSaveError(err.message || "Could not save changes.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="container">
      <div className="page-head">
        <span className="doc-eyebrow">🩺 Live dashboard</span>
        <h1>Doctor dashboard</h1>
        <p>
          Patients the nurse has already checked in and recorded vitals for.
        </p>
      </div>

      {doctorProfile && (
        <div className="doc-view-toggle">
          <button
            className={`btn ${view === "queue" ? "btn-primary" : "btn-outline"}`}
            onClick={() => setView("queue")}
          >
            🩺 Queue
          </button>
          <button
            className={`btn ${view === "appointments" ? "btn-primary" : "btn-outline"}`}
            onClick={() => setView("appointments")}
          >
            📅 My appointments
          </button>
        </div>
      )}

      <div className="tab-panel" key={view}>
      {view === "appointments" && doctorProfile ? (
        <>
          <div
            className="card"
            style={{
              maxWidth: 480,
              marginBottom: 28,
              display: "flex",
              alignItems: "center",
              gap: 14,
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div
                className="doctor-avatar"
                style={{ width: 48, height: 48, fontSize: 16 }}
              >
                {doctorProfile.initials}
              </div>
              <div>
                <div className="doctor-name">{doctorProfile.name}</div>
                <div className="doctor-dept">{doctorProfile.department}</div>
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              gap: 12,
              alignItems: "center",
              marginBottom: 20,
              flexWrap: "wrap",
            }}
          >
            <h3 style={{ fontSize: 16, margin: 0 }}>Your appointments</h3>
            <div className="form-group" style={{ margin: 0 }}>
              <input
                type="date"
                value={apptDate}
                onChange={(e) => setApptDate(e.target.value)}
              />
            </div>
          </div>

          {loadingAppts ? (
            <p className="muted loading-text">Loading appointments…</p>
          ) : apptsError ? (
            <p className="muted">
              Couldn't reach the server. Make sure the backend is running.
            </p>
          ) : appointments.length === 0 ? (
            <div className="empty-state">
              <h3>No appointments for this date</h3>
            </div>
          ) : (
            <div className="table-scroll">
            <table className="staff-table list-crossfade" key={apptDate}>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Patient</th>
                  <th>Time</th>
                  <th>Reason</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((a) => (
                  <tr key={a._id}>
                    <td style={{ fontFamily: "var(--font-mono)" }}>{a.code}</td>
                    <td>
                      {a.patientName}{" "}
                      <span className="muted">· {a.patientPhone}</span>
                    </td>
                    <td>{a.time}</td>
                    <td>{a.reason || <span className="muted">—</span>}</td>
                    <td>
                      <span
                        className={`badge badge-${a.status === "cancelled" ? "cancelled" : "upcoming"}`}
                      >
                        {a.status || "upcoming"}
                        {a.urgent ? " · 🚨" : ""}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </>
      ) : !doctorProfile ? (
        <div className="empty-state" style={{ marginBottom: 32 }}>
          <h3>No doctor profile linked to this account</h3>
          <p className="muted">
            Contact an admin to link a public profile to your account.
          </p>
        </div>
      ) : (
        <>
          <div className="doc-profile-card">
            <div className="doc-profile-left">
              <div className="doc-avatar-ring">
                <div
                  className="doctor-avatar"
                  style={{ width: 52, height: 52, fontSize: 18 }}
                >
                  {doctorProfile.initials}
                </div>
              </div>
              <div>
                <div className="doctor-name" style={{ fontSize: 18 }}>
                  {doctorProfile.name}
                </div>
                <span className="doc-dept-badge">
                  {doctorProfile.department}
                </span>
              </div>
            </div>
            <button className="btn btn-outline" onClick={startEditing}>
              ✎ Edit profile
            </button>
          </div>

          {editing && (
            <form
              className="card mount-fade-item"
              style={{ maxWidth: 480, marginBottom: 28 }}
              onSubmit={handleSave}
            >
              <h3 style={{ fontSize: 16, marginBottom: 14 }}>
                Edit your profile
              </h3>
              <div className="form-group">
                <label>Department</label>
                <input
                  value={form.department}
                  onChange={(e) =>
                    setForm({ ...form, department: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label>Qualification</label>
                <input
                  value={form.qualification}
                  onChange={(e) =>
                    setForm({ ...form, qualification: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label>Experience (years)</label>
                <input
                  type="number"
                  min="0"
                  value={form.experience}
                  onChange={(e) =>
                    setForm({ ...form, experience: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label>Consultation fee</label>
                <input
                  type="number"
                  min="0"
                  value={form.fee}
                  onChange={(e) => setForm({ ...form, fee: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Bio</label>
                <textarea
                  rows={3}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Available time slots</label>
                <p
                  className="muted"
                  style={{ fontSize: 13, marginTop: -2, marginBottom: 8 }}
                >
                  Untick a slot to stop offering it — it disappears from the
                  public booking page immediately.
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {ALL_SLOTS.map((s) => {
                    const checked = form.available.includes(s);
                    return (
                      <button
                        type="button"
                        key={s}
                        onClick={() => toggleSlot(s)}
                        className={`slot-btn ${checked ? "selected" : ""}`}
                        style={{ padding: "8px 12px", minHeight: "auto" }}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>
              {saveError && (
                <p
                  key={saveError}
                  className="alert-enter"
                  style={{
                    color: "var(--danger, #d33)",
                    marginBottom: 12,
                    fontSize: 14,
                  }}
                >
                  {saveError}
                </p>
              )}
              <div style={{ display: "flex", gap: 10 }}>
                <button
                  className="btn btn-primary"
                  type="submit"
                  disabled={saving}
                >
                  {saving ? "Saving…" : "Save changes"}
                </button>
                <button
                  className="btn btn-outline"
                  type="button"
                  onClick={() => setEditing(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
          {saveOk && !editing && (
            <p className="muted alert-enter" style={{ marginBottom: 20, fontSize: 13 }}>
              Saved — this now reflects on the public site too. Reloading…
            </p>
          )}

          <StaggerGroup className="doc-stat-grid">
            <StaggerItem className={`doc-stat-card doc-stat-waiting ${waitingFlash ? "stat-flash" : ""}`}>
              <div className="doc-stat-icon">⏳</div>
              <div>
                <div className="stat-num"><StatNumber value={waiting.length} /></div>
                <div className="stat-label">Waiting to be seen</div>
              </div>
            </StaggerItem>
            <StaggerItem className={`doc-stat-card doc-stat-done ${completedFlash ? "stat-flash" : ""}`}>
              <div className="doc-stat-icon">✅</div>
              <div>
                <div className="stat-num"><StatNumber value={completedForDay.length} /></div>
                <div className="stat-label">
                  {completedDay === todayISODate()
                    ? "Completed today"
                    : "Completed that day"}
                </div>
              </div>
            </StaggerItem>
          </StaggerGroup>

          <h3 className="doc-section-title">🕘 Waiting to be seen</h3>
          {waiting.length === 0 ? (
            <div className="empty-state">
              <h3>No patients waiting</h3>
              <p className="muted">
                Once the nurse sends someone your way, they'll show up here.
              </p>
            </div>
          ) : (
            <div
              className="queue-list"
              style={{ marginTop: 0, marginBottom: 32 }}
            >
              <AnimatePresence initial={false}>
              {waiting.map((p) => (
                <motion.div
                  key={p.id}
                  className="queue-row-motion-item"
                  layout={!shouldReduceMotion}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: -14, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, transition: { duration: 0.2 } }}
                  transition={{ type: "spring", stiffness: 380, damping: 34 }}
                >
                <div className="queue-row">
                  <div className="queue-main">
                    <div
                      className="doctor-avatar"
                      style={{ width: 42, height: 42, fontSize: 14 }}
                    >
                      {p.patient
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2)}
                    </div>
                    <div className="queue-info">
                      <div className="doctor-name">
                        {p.patient}{" "}
                        <span className="muted" style={{ fontWeight: 400 }}>
                          · {p.age} yrs
                        </span>
                      </div>
                      <div className="doctor-dept">Checked in at {p.time}</div>
                    </div>
                    <div className="queue-now-serving">
                      <span className="queue-now-serving-label">Now with you</span>
                      <span className="queue-now-serving-num data-mono">{p.time}</span>
                    </div>
                  </div>
                  {p.vitals && (
                    <div className="vitals-summary">
                      <span className="vital-chip">🩸 BP {p.vitals.bp}</span>
                      <span className="vital-chip">🌡️ {p.vitals.temp}°F</span>
                      <span className="vital-chip">💓 {p.vitals.pulse}</span>
                      <span className="vital-chip">⚖️ {p.vitals.weight}kg</span>
                    </div>
                  )}
                  <div className="queue-actions">
                    <button
                      className="btn btn-primary"
                      onClick={() => completeConsultation(p.id)}
                    >
                      Mark consultation complete
                    </button>
                  </div>
                </div>
                </motion.div>
              ))}
              </AnimatePresence>
            </div>
          )}

          <div className="doc-section-header">
            <h3 className="doc-section-title" style={{ margin: 0 }}>
              ✅ Completed
            </h3>
            <input
              type="date"
              value={completedDay}
              max={todayISODate()}
              onChange={(e) => setCompletedDay(e.target.value)}
              className="overview-day-picker"
            />
          </div>
          {completedForDay.length === 0 ? (
            <div className="empty-state">
              <h3>No consultations completed on this day</h3>
            </div>
          ) : (
            <div className="queue-list" style={{ marginTop: 0 }}>
              <AnimatePresence initial={false}>
              {completedForDay.map((p) => (
                <motion.div
                  key={p.id}
                  className="queue-row-motion-item"
                  layout={!shouldReduceMotion}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: -14, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, transition: { duration: 0.2 } }}
                  transition={{ type: "spring", stiffness: 380, damping: 34 }}
                >
                <div className="queue-row">
                  <div className="queue-main">
                    <div
                      className="doctor-avatar"
                      style={{ width: 42, height: 42, fontSize: 14 }}
                    >
                      {p.patient
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2)}
                    </div>
                    <div className="queue-info">
                      <div className="doctor-name">{p.patient}</div>
                      <div className="doctor-dept">Seen at {p.time}</div>
                    </div>
                    <span className="tag tag-completed">Completed</span>
                  </div>
                </div>
                </motion.div>
              ))}
              </AnimatePresence>
            </div>
          )}
        </>
      )}
      </div>
    </div>
  );
}
