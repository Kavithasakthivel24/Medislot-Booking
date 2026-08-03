"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { useRoleGuard } from "../../context/useRoleGuard";
import { useQueue } from "../../context/QueueContext";
import {
  fetchAllAppointments,
  cancelAppointment,
} from "../../api/appointments";
import { fetchDoctors } from "../../api/doctors";
import useValueFlash from "../../components/useValueFlash";
import StatNumber from "../../components/StatNumber";
import RescheduleForm from "../../components/RescheduleForm";
import { StaggerGroup, StaggerItem } from "../../components/StaggerReveal";

const badgeClass = {
  upcoming: "badge-upcoming",
  completed: "badge-completed",
  cancelled: "badge-cancelled",
  rescheduled: "badge-rescheduled",
};

const emptyWalkIn = {
  patient: "",
  age: "",
  doctorId: "",
  time: "",
  urgent: false,
};

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default function ReceptionistDashboard() {
  const { ready } = useRoleGuard("receptionist");
  const { queue, addToQueue } = useQueue();

  const [appointments, setAppointments] = useState([]);
  const [loadingAppts, setLoadingAppts] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [date, setDate] = useState(todayISO());

  const [doctors, setDoctors] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [walkIn, setWalkIn] = useState(emptyWalkIn);
  const [addError, setAddError] = useState("");
  const [adding, setAdding] = useState(false);
  const [rescheduleId, setRescheduleId] = useState(null);
  const [checkingInId, setCheckingInId] = useState(null);
  const [checkInError, setCheckInError] = useState("");

  useEffect(() => {
    fetchDoctors()
      .then(setDoctors)
      .catch(() => setDoctors([]));
  }, []);

  useEffect(() => {
    if (!ready) return;
    setLoadingAppts(true);
    setLoadError(false);
    fetchAllAppointments({ date })
      .then(setAppointments)
      .catch(() => setLoadError(true))
      .finally(() => setLoadingAppts(false));
  }, [ready, date]);

  // Previously this counted every non-completed queue entry ever, regardless
  // of when it was added — so it didn't actually match "today" or whichever
  // date was picked above. Scoping by createdAt ties it to the same `date`
  // state the Appointments table already uses.
  const waitingInQueue = queue.filter((p) => {
    if (p.status === "completed") return false;
    const d = new Date(p.createdAt);
    const dISO = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return dISO === date;
  }).length;

  // "Appointments on {date}" should reflect bookings that are actually still
  // active that day. A reschedule keeps the old record around (status
  // "rescheduled") instead of moving it, and a cancellation keeps its row
  // too — both are still returned by the date-filtered fetch for the
  // history table below, but counting them here double-counts the same
  // patient (once as the old row, once as its replacement) or counts a
  // booking that no longer exists.
  const activeAppointments = appointments.filter(
    (a) => a.status !== "cancelled" && a.status !== "rescheduled",
  );

  const apptFlash = useValueFlash(activeAppointments.length);
  const queueFlash = useValueFlash(waitingInQueue);

  // Appointments that already have a live queue entry linked back to them —
  // used to swap the "Check in" button for a status badge so the same
  // patient can't be checked in twice.
  const checkedInAppointmentIds = useMemo(() => {
    const ids = new Set();
    queue.forEach((entry) => {
      if (entry.appointment) {
        ids.add(String(entry.appointment._id || entry.appointment));
      }
    });
    return ids;
  }, [queue]);

  if (!ready) {
    return (
      <div className="container" style={{ paddingTop: 80, paddingBottom: 80 }}>
        <p className="muted loading-text">Loading…</p>
      </div>
    );
  }

  async function handleCheckIn(appointment) {
    setCheckInError("");
    setCheckingInId(appointment._id);
    try {
      await addToQueue({
        appointmentId: appointment._id,
        patient: appointment.patientName,
        doctorId: appointment.doctor?._id || appointment.doctor?.id,
        time: appointment.time,
        urgent: appointment.urgent,
      });
    } catch (err) {
      setCheckInError(err.message || "Could not check in this patient.");
    } finally {
      setCheckingInId(null);
    }
  }

  async function handleCancel(id) {
    if (!window.confirm("Cancel this appointment?")) return;
    try {
      await cancelAppointment(id);
      setAppointments((list) =>
        list.map((a) => (a._id === id ? { ...a, status: "cancelled" } : a)),
      );
    } catch (err) {
      alert(err.message || "Could not cancel this appointment.");
    }
  }

  function handleRescheduled({ oldAppointment, newAppointment }) {
    setAppointments((list) => {
      const updated = list.map((a) => (a._id === oldAppointment._id ? { ...a, ...oldAppointment } : a));
      // The new appointment only belongs in this list if it falls on the
      // currently-selected date — otherwise just drop it, the date picker
      // will pick it up on its own next time that day is selected.
      const newDateISO = new Date(newAppointment.date).toISOString().slice(0, 10);
      return newDateISO === date ? [...updated, newAppointment] : updated;
    });
    setRescheduleId(null);
  }

  async function handleAddWalkIn(e) {
    e.preventDefault();
    setAddError("");
    if (!walkIn.patient || !walkIn.age || !walkIn.doctorId || !walkIn.time) {
      setAddError("Please fill in patient name, age, doctor, and time.");
      return;
    }
    setAdding(true);
    try {
      await addToQueue(walkIn);
      setWalkIn(emptyWalkIn);
      setShowAddForm(false);
    } catch (err) {
      setAddError(err.message || "Could not check in this patient.");
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="container">
      <div className="page-head">
        <h1>Front desk</h1>
        <p>Today's bookings, walk-in check-in, and cancellations.</p>
      </div>

      <StaggerGroup
        className="stats"
        style={{
          gridTemplateColumns: "repeat(2, 1fr)",
          marginTop: 0,
          marginBottom: 28,
        }}
      >
        <StaggerItem className={apptFlash ? "stat-flash" : ""}>
          <div className="stat-num"><StatNumber value={activeAppointments.length} /></div>
          <div className="stat-label">Appointments on {date}</div>
        </StaggerItem>
        <StaggerItem className={queueFlash ? "stat-flash" : ""}>
          <div className="stat-num"><StatNumber value={waitingInQueue} /></div>
          <div className="stat-label">In queue on {date}</div>
        </StaggerItem>
      </StaggerGroup>

      <div
        style={{
          display: "flex",
          gap: 12,
          alignItems: "center",
          marginBottom: 20,
          flexWrap: "wrap",
        }}
      >
        <div className="form-group" style={{ margin: 0 }}>
          <label>Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <button
          className="btn btn-outline"
          style={{ marginTop: 22 }}
          onClick={() => setShowAddForm((s) => !s)}
        >
          {showAddForm ? "Cancel" : "+ Check in a walk-in patient"}
        </button>
      </div>

      {showAddForm && (
        <form
          className="card mount-fade-item"
          style={{ marginBottom: 24 }}
          onSubmit={handleAddWalkIn}
        >
          <h3 style={{ fontSize: 16, marginBottom: 14 }}>
            Check in a walk-in patient
          </h3>
          <div className="vitals-grid">
            <div className="form-group">
              <label>Patient name</label>
              <input
                value={walkIn.patient}
                onChange={(e) =>
                  setWalkIn({ ...walkIn, patient: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label>Age</label>
              <input
                type="number"
                min="0"
                value={walkIn.age}
                onChange={(e) => setWalkIn({ ...walkIn, age: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Doctor</label>
              <select
                value={walkIn.doctorId}
                onChange={(e) =>
                  setWalkIn({ ...walkIn, doctorId: e.target.value })
                }
              >
                <option value="">Select a doctor</option>
                {doctors.map((d) => (
                  <option key={d._id || d.id} value={d._id || d.id}>
                    {d.name} — {d.department}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Check-in time</label>
              <input
                placeholder="e.g. 10:30 AM"
                value={walkIn.time}
                onChange={(e) => setWalkIn({ ...walkIn, time: e.target.value })}
              />
            </div>
          </div>
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontSize: 14,
              marginBottom: 14,
            }}
          >
            <input
              type="checkbox"
              checked={walkIn.urgent}
              onChange={(e) =>
                setWalkIn({ ...walkIn, urgent: e.target.checked })
              }
            />
            Mark as urgent
          </label>
          {addError && (
            <p
              key={addError}
              className="alert-enter"
              style={{
                color: "var(--danger, #d33)",
                marginBottom: 12,
                fontSize: 14,
              }}
            >
              {addError}
            </p>
          )}
          <button className="btn btn-primary" type="submit" disabled={adding}>
            {adding ? "Checking in…" : "Check in"}
          </button>
        </form>
      )}

      <h3 style={{ fontSize: 16, marginBottom: 14 }}>Appointments</h3>

      {checkInError && (
        <p
          key={checkInError}
          className="alert-enter"
          style={{ color: "var(--danger, #d33)", marginBottom: 12, fontSize: 14 }}
        >
          {checkInError}
        </p>
      )}

      {loadingAppts ? (
        <p className="muted loading-text">Loading appointments…</p>
      ) : loadError ? (
        <p className="muted">
          Couldn't reach the server. Make sure the backend is running.
        </p>
      ) : appointments.length === 0 ? (
        <div className="empty-state">
          <h3>No appointments for this date</h3>
        </div>
      ) : (
        <div className="table-scroll overview-table-wrap">
        <table className="overview-table list-crossfade" key={date}>
          <thead>
            <tr>
              <th>Code</th>
              <th>Patient</th>
              <th>Doctor</th>
              <th>Time</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {appointments.map((a) => (
              <Fragment key={a._id}>
                <tr>
                  <td style={{ fontFamily: "var(--font-mono)" }}>{a.code}</td>
                  <td>
                    {a.patientName}{" "}
                    <span className="muted">· {a.patientPhone}</span>
                  </td>
                  <td>{a.doctor?.name}</td>
                  <td>{a.time}</td>
                  <td>
                    <span className={`badge ${badgeClass[a.status] || "badge-upcoming"}`}>
                      {a.status || "upcoming"}
                    </span>
                  </td>
                  <td style={{ display: "flex", gap: 8 }}>
                    {a.status === "upcoming" && (
                      <>
                        {checkedInAppointmentIds.has(a._id) ? (
                          <span
                            className="badge badge-completed"
                            style={{ padding: "4px 12px", fontSize: 13 }}
                          >
                            Checked in
                          </span>
                        ) : (
                          <button
                            className="btn btn-primary"
                            style={{ padding: "4px 12px", fontSize: 13 }}
                            onClick={() => handleCheckIn(a)}
                            disabled={checkingInId === a._id}
                          >
                            {checkingInId === a._id ? "Checking in…" : "Check in"}
                          </button>
                        )}
                        <button
                          className="btn btn-outline"
                          style={{ padding: "4px 12px", fontSize: 13 }}
                          onClick={() => setRescheduleId(rescheduleId === a._id ? null : a._id)}
                        >
                          {rescheduleId === a._id ? "Close" : "Reschedule"}
                        </button>
                        <button
                          className="btn btn-outline"
                          style={{ padding: "4px 12px", fontSize: 13 }}
                          onClick={() => handleCancel(a._id)}
                        >
                          Cancel
                        </button>
                      </>
                    )}
                    {a.status === "cancelled" && (
                      <button
                        className="btn btn-outline"
                        style={{ padding: "4px 12px", fontSize: 13 }}
                        onClick={() => setRescheduleId(rescheduleId === a._id ? null : a._id)}
                      >
                        {rescheduleId === a._id ? "Close" : "Rebook"}
                      </button>
                    )}
                  </td>
                </tr>
                {rescheduleId === a._id && (
                  <tr>
                    <td colSpan={6} style={{ background: "var(--bg)", padding: 16 }}>
                      <RescheduleForm
                        appointment={a}
                        mode={a.status === "cancelled" ? "rebook" : "reschedule"}
                        onClose={() => setRescheduleId(null)}
                        onRescheduled={handleRescheduled}
                      />
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}