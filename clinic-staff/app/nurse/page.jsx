
"use client";
 
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useRoleGuard } from "../../context/useRoleGuard";
import { useQueue } from "../../context/QueueContext";
import { fetchDoctors } from "../../api/doctors";
import { fetchAllAppointments } from "../../api/appointments";
import useValueFlash from "../../components/useValueFlash";
import StatNumber from "../../components/StatNumber";
import useRelativeTime from "../../components/useRelativeTime";
import { StaggerGroup, StaggerItem } from "../../components/StaggerReveal";
 
function todayISO() {
  return new Date().toISOString().slice(0, 10);
}
 
const statusMeta = {
  waiting: { label: "Waiting", cls: "tag-waiting" },
  vitals: { label: "Recording vitals", cls: "tag-vitals" },
  ready: { label: "Ready for doctor", cls: "tag-ready" },
  "with-doctor": { label: "With doctor", cls: "tag-doctor" },
  completed: { label: "Completed", cls: "tag-completed" },
};
 
const badgeClass = {
  upcoming: "badge-upcoming",
  completed: "badge-completed",
  cancelled: "badge-cancelled",
  rescheduled: "badge-rescheduled",
};
 
const emptyVitals = { bp: "", temp: "", pulse: "", weight: "" };
 
export default function NurseDashboard() {
  const { user, ready } = useRoleGuard("nurse");
  const {
    queue,
    lastUpdated,
    refresh,
    startVitals,
    saveVitals,
    sendToDoctor,
    confirmUrgency,
    dismissUrgency,
  } = useQueue();
  const updatedLabel = useRelativeTime(lastUpdated);
  const firstName = user?.name?.split(" ")[0];
  const [draftId, setDraftId] = useState(null);
  const [draft, setDraft] = useState(emptyVitals);
 
  const [doctors, setDoctors] = useState([]);
 
  const [view, setView] = useState("queue"); // 'queue' | 'schedule'
  const [scheduleDate, setScheduleDate] = useState(todayISO());
  const [appointments, setAppointments] = useState([]);
  const [loadingAppts, setLoadingAppts] = useState(false);
  const [apptsError, setApptsError] = useState(false);
 
  useEffect(() => {
    fetchDoctors()
      .then(setDoctors)
      .catch(() => setDoctors([]));
  }, []);
 
  useEffect(() => {
    if (view !== "schedule") return;
    setLoadingAppts(true);
    setApptsError(false);
    fetchAllAppointments({ date: scheduleDate })
      .then(setAppointments)
      .catch(() => setApptsError(true))
      .finally(() => setLoadingAppts(false));
  }, [view, scheduleDate]);
 
  const sortedQueue = useMemo(() => {
    // Once a patient has finished their consultation (status 'completed'), they no
    // longer need any front-desk action, so drop them from the active queue view —
    // they're still visible to the doctor under "completed today".
    return queue
      .filter((p) => p.status !== "completed")
      .sort((a, b) => {
        const aFlag = a.urgent && !a.urgentConfirmed ? 0 : 1;
        const bFlag = b.urgent && !b.urgentConfirmed ? 0 : 1;
        return aFlag - bFlag;
      });
  }, [queue]);
 
  const counts = useMemo(() => {
    const c = { waiting: 0, vitals: 0, ready: 0, "with-doctor": 0 };
    queue.forEach((p) => {
      c[p.status] = (c[p.status] || 0) + 1;
    });
    return c;
  }, [queue]);
 
  const shouldReduceMotion = useReducedMotion();
 
  const waitingFlash = useValueFlash(counts.waiting);
  const vitalsFlash = useValueFlash(counts.vitals);
  const readyFlash = useValueFlash(counts.ready);
  const withDoctorFlash = useValueFlash(counts["with-doctor"]);
 
  if (!ready) {
    return (
      <div className="container" style={{ paddingTop: 80, paddingBottom: 80 }}>
        <p className="muted loading-text">Loading…</p>
      </div>
    );
  }
 
  function handleStartVitals(patient) {
    setDraftId(patient.id);
    setDraft(patient.vitals || emptyVitals);
    startVitals(patient.id);
  }
 
  function handleSaveVitals(id) {
    saveVitals(id, draft);
    setDraftId(null);
    setDraft(emptyVitals);
  }
 
  function updateDraft(field, value) {
    setDraft((d) => ({ ...d, [field]: value }));
  }
 
  return (
    <div className="container">
      <div className="page-head">
        <h1>{firstName ? `Hi, ${firstName} — Nurse station` : "Nurse station"}</h1>
        <p>
          Today's patient queue across all doctors — check patients in, record
          vitals, and hand off when they're ready.
        </p>
      </div>
 
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 8,
          marginBottom: 20,
        }}
      >
        <div style={{ display: "flex", gap: 8 }}>
          <button
            className={`btn ${view === "queue" ? "btn-primary" : "btn-outline"}`}
            onClick={() => setView("queue")}
          >
            Queue
          </button>
          <button
            className={`btn ${view === "schedule" ? "btn-primary" : "btn-outline"}`}
            onClick={() => setView("schedule")}
          >
            Doctors &amp; appointments
          </button>
        </div>
        {view === "queue" && (
          <button
            type="button"
            className="live-indicator"
            style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}
            onClick={() => refresh()}
            title="Queue refreshes automatically — click to refresh now"
          >
            <span className="live-dot" />
            {updatedLabel ? `Live · updated ${updatedLabel}` : "Live"}
          </button>
        )}
      </div>
 
      <div className="tab-panel" key={view}>
      {view === "schedule" ? (
        <>
          <h3 style={{ fontSize: 16, marginBottom: 14 }}>
            Doctor availability
          </h3>
          <div className="queue-list" style={{ marginBottom: 32 }}>
            {doctors.map((d) => {
              const bookedToday = appointments.filter(
                (a) =>
                  (a.doctor?._id || a.doctor?.id) === (d._id || d.id) &&
                  a.status !== "cancelled",
              );
              return (
                <div className="queue-row" key={d._id || d.id}>
                  <div className="queue-main">
                    <div
                      className="doctor-avatar"
                      style={{ width: 42, height: 42, fontSize: 14 }}
                    >
                      {d.initials ||
                        d.name
                          ?.split(" ")
                          .map((n) => n[0])
                          .join("")
                          .slice(0, 2)}
                    </div>
                    <div className="queue-info">
                      <div className="doctor-name">{d.name}</div>
                      <div className="doctor-dept">{d.department}</div>
                    </div>
                    <div className="muted" style={{ fontSize: 13 }}>
                      {bookedToday.length} booked on {scheduleDate}
                    </div>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 6,
                      marginTop: 4,
                    }}
                  >
                    {(d.available || []).length === 0 && (
                      <span className="muted" style={{ fontSize: 13 }}>
                        No slots currently offered
                      </span>
                    )}
                    {(d.available || []).map((s) => {
                      const taken = bookedToday.some((a) => a.time === s);
                      return (
                        <span
                          key={s}
                          className={`slot-btn ${taken ? "disabled" : ""}`}
                          style={{
                            padding: "4px 10px",
                            minHeight: "auto",
                            fontSize: 13,
                            display: "inline-block",
                          }}
                        >
                          {s}
                          {taken ? " · Booked" : ""}
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })}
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
            <h3 style={{ fontSize: 16, margin: 0 }}>Appointments</h3>
            <div className="form-group" style={{ margin: 0 }}>
              <input
                type="date"
                value={scheduleDate}
                onChange={(e) => setScheduleDate(e.target.value)}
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
            <table className="staff-table list-crossfade" key={scheduleDate}>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Time</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((a) => (
                  <tr key={a._id}>
                    <td style={{ fontFamily: "var(--font-mono)" }}>{a.code}</td>
                    <td>{a.patientName}</td>
                    <td>{a.doctor?.name}</td>
                    <td>{a.time}</td>
                    <td>
                      <span className={`badge ${badgeClass[a.status] || "badge-upcoming"}`}>
                        {a.status || "upcoming"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </>
      ) : (
        <>
          <StaggerGroup className="stats" style={{ marginTop: 0 }}>
            <StaggerItem className={waitingFlash ? "stat-flash" : ""}>
              <div className="stat-num"><StatNumber value={counts.waiting} /></div>
              <div className="stat-label">Waiting</div>
            </StaggerItem>
            <StaggerItem className={vitalsFlash ? "stat-flash" : ""}>
              <div className="stat-num"><StatNumber value={counts.vitals} /></div>
              <div className="stat-label">In vitals</div>
            </StaggerItem>
            <StaggerItem className={readyFlash ? "stat-flash" : ""}>
              <div className="stat-num"><StatNumber value={counts.ready} /></div>
              <div className="stat-label">Ready for doctor</div>
            </StaggerItem>
            <StaggerItem className={withDoctorFlash ? "stat-flash" : ""}>
              <div className="stat-num"><StatNumber value={counts["with-doctor"]} /></div>
              <div className="stat-label">With doctor</div>
            </StaggerItem>
          </StaggerGroup>
 
          <div className="queue-list">
            <AnimatePresence initial={false}>
            {sortedQueue.map((p) => {
              const doctor = p.doctor;
              const meta = statusMeta[p.status];
              const isEditing = draftId === p.id;
              return (
                <motion.div
                  key={p.id}
                  className="queue-row-motion-item"
                  layout={!shouldReduceMotion}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: -14, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, transition: { duration: 0.2 } }}
                  transition={{ type: "spring", stiffness: 380, damping: 34 }}
                >
                <div
                  className={`queue-row ${p.urgent && !p.urgentConfirmed ? "queue-row-urgent" : ""}`}
                >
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
                      <div className="doctor-dept">
                        {doctor?.name} · {doctor?.department}
                      </div>
                    </div>
                    <div className="muted data-mono" style={{ fontSize: 13 }}>
                      {p.time}
                    </div>
                    <span className={`tag ${meta.cls}`}>{meta.label}</span>
                    {p.urgent && p.urgentConfirmed && (
                      <span className="tag tag-urgent-confirmed">
                        🚨 Urgent
                      </span>
                    )}
                    {p.urgent && !p.urgentConfirmed && (
                      <span className="tag tag-urgent-pending">
                        🚨 Self-reported urgent — needs confirmation
                      </span>
                    )}
                  </div>
 
                  {!isEditing && p.vitals && (
                    <div className="vitals-summary">
                      <span>BP {p.vitals.bp}</span>
                      <span>Temp {p.vitals.temp}°F</span>
                      <span>Pulse {p.vitals.pulse}</span>
                      <span>Wt {p.vitals.weight}kg</span>
                    </div>
                  )}
 
                  {p.urgent && !p.urgentConfirmed && (
                    <div className="queue-actions">
                      <button
                        className="btn btn-primary"
                        onClick={() => confirmUrgency(p.id)}
                      >
                        Confirm — treat as urgent
                      </button>
                      <button
                        className="btn btn-outline"
                        onClick={() => dismissUrgency(p.id)}
                      >
                        Not urgent — treat normally
                      </button>
                    </div>
                  )}
 
                  <div className="queue-actions">
                    {p.status === "waiting" && (
                      <button
                        className="btn btn-outline"
                        onClick={() => handleStartVitals(p)}
                      >
                        Start vitals
                      </button>
                    )}
                    {p.status === "ready" && (
                      <button
                        className="btn btn-primary"
                        onClick={() => sendToDoctor(p.id)}
                      >
                        Send to doctor
                      </button>
                    )}
                    {p.status === "vitals" && !isEditing && (
                      <button
                        className="btn btn-outline"
                        onClick={() => handleStartVitals(p)}
                      >
                        Edit vitals
                      </button>
                    )}
                  </div>
 
                  {isEditing && (
                    <div className="vitals-panel mount-fade-item">
                      <div className="vitals-grid">
                        <div className="form-group">
                          <label>Blood pressure</label>
                          <input
                            value={draft.bp}
                            onChange={(e) => updateDraft("bp", e.target.value)}
                            placeholder="120/80"
                          />
                        </div>
                        <div className="form-group">
                          <label>Temperature (°F)</label>
                          <input
                            value={draft.temp}
                            onChange={(e) =>
                              updateDraft("temp", e.target.value)
                            }
                            placeholder="98.6"
                          />
                        </div>
                        <div className="form-group">
                          <label>Pulse (bpm)</label>
                          <input
                            value={draft.pulse}
                            onChange={(e) =>
                              updateDraft("pulse", e.target.value)
                            }
                            placeholder="72"
                          />
                        </div>
                        <div className="form-group">
                          <label>Weight (kg)</label>
                          <input
                            value={draft.weight}
                            onChange={(e) =>
                              updateDraft("weight", e.target.value)
                            }
                            placeholder="70"
                          />
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 10 }}>
                        <button
                          className="btn btn-primary"
                          onClick={() => handleSaveVitals(p.id)}
                        >
                          Save vitals
                        </button>
                        <button
                          className="btn btn-outline"
                          onClick={() => setDraftId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                </motion.div>
              );
            })}
            </AnimatePresence>
          </div>
        </>
      )}
      </div>
    </div>
  );
}
 