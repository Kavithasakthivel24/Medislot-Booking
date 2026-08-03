'use client';

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  fetchQueue,
  addToQueueApi,
  startVitalsApi,
  saveVitalsApi,
  sendToDoctorApi,
  completeConsultationApi,
  confirmUrgencyApi,
  dismissUrgencyApi,
} from "../api/queue";
import { useAuth } from "./AuthContext";

const QueueContext = createContext(null);

// Normalizes a queue entry coming back from the API (doctor populated as an object,
// Mongo _id) into the shape the components expect (doctorId, id).
function normalize(entry) {
  return {
    ...entry,
    id: entry._id || entry.id,
    doctorId: entry.doctor?.id || entry.doctor?._id || entry.doctor || entry.doctorId,
  };
}

// Passive poll cadence while the tab is in the foreground. Kept short enough
// that the queue feels "live" without hammering the backend.
const LIVE_POLL_MS = 5000;
// Slower cadence while the tab is backgrounded — still catches changes made
// by other staff, but there's no one looking at it right now.
const BACKGROUND_POLL_MS = 30000;

export function QueueProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Nurse/doctor/receptionist/admin need the live queue; this endpoint is
  // staff-only on the backend anyway.
  const canViewQueue =
    isAuthenticated && ["nurse", "doctor", "receptionist", "admin"].includes(user?.role);

  const refresh = useCallback(async () => {
    if (!canViewQueue) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchQueue();
      setQueue(data.map(normalize));
      setLastUpdated(Date.now());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [canViewQueue]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // The backend sweeps out no-shows / stale completions on every GET, so a
  // periodic poll is what actually clears them from this list without a
  // manual reload. Mutation call sites still call refresh() directly for an
  // immediate update — this interval is the passive fallback that keeps the
  // screen live for changes made elsewhere (another nurse, a doctor, etc).
  // The interval speeds up while the tab is visible and backs off once it's
  // hidden, and an immediate refresh fires the moment the tab regains focus
  // so the queue never looks stale when someone tabs back in.
  useEffect(() => {
    if (!canViewQueue) return;

    let interval = setInterval(refresh, document.hidden ? BACKGROUND_POLL_MS : LIVE_POLL_MS);

    function handleVisibilityChange() {
      clearInterval(interval);
      if (!document.hidden) refresh();
      interval = setInterval(refresh, document.hidden ? BACKGROUND_POLL_MS : LIVE_POLL_MS);
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", refresh);
    };
  }, [canViewQueue, refresh]);

  async function startVitals(id) {
    const updated = await startVitalsApi(id);
    setQueue((q) => q.map((p) => (p.id === id ? normalize(updated) : p)));
  }

  async function saveVitals(id, vitals) {
    const updated = await saveVitalsApi(id, vitals);
    setQueue((q) => q.map((p) => (p.id === id ? normalize(updated) : p)));
  }

  async function sendToDoctor(id) {
    const updated = await sendToDoctorApi(id);
    setQueue((q) => q.map((p) => (p.id === id ? normalize(updated) : p)));
  }

  async function completeConsultation(id) {
    const updated = await completeConsultationApi(id);
    setQueue((q) => q.map((p) => (p.id === id ? normalize(updated) : p)));
  }

  // Used by the front desk (nurse/receptionist/admin) to add a walk-in patient,
  // or to check in a patient who already has a booking (pass appointmentId —
  // see addToQueue in queueController.js for how that path is resolved).
  async function addToQueue(patient) {
    const created = await addToQueueApi({
      appointmentId: patient.appointmentId,
      patient: patient.patient,
      age: patient.age,
      doctorId: patient.doctorId,
      time: patient.time,
      urgent: patient.urgent,
    });
    setQueue((q) => [normalize(created), ...q]);
  }

  async function confirmUrgency(id) {
    const updated = await confirmUrgencyApi(id);
    setQueue((q) => q.map((p) => (p.id === id ? normalize(updated) : p)));
  }

  async function dismissUrgency(id) {
    const updated = await dismissUrgencyApi(id);
    setQueue((q) => q.map((p) => (p.id === id ? normalize(updated) : p)));
  }

  return (
    <QueueContext.Provider
      value={{
        queue,
        loading,
        error,
        lastUpdated,
        refresh,
        startVitals,
        saveVitals,
        sendToDoctor,
        completeConsultation,
        addToQueue,
        confirmUrgency,
        dismissUrgency,
      }}
    >
      {children}
    </QueueContext.Provider>
  );
}

export function useQueue() {
  return useContext(QueueContext);
}