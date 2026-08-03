"use client";

import { useEffect, useState, Fragment } from "react";
import { useRoleGuard } from "../../context/useRoleGuard";
import {
  fetchStats,
  fetchPatientsList,
  fetchLogs,
  fetchPermissions,
  updatePermissions as savePermissions,
} from "../../api/admin";
import {
  fetchStaff,
  createStaff,
  updateStaff,
  deleteStaff,
  deactivateStaff,
  activateStaff,
} from "../../api/staff";
import { updateDoctor } from "../../api/doctors";

const RESOURCES = ["patients", "appointments", "doctors", "queue", "reports"];
const ROLES = ["doctor", "nurse", "receptionist"];
const LEVELS = ["none", "view", "edit"];

// Kept in sync with clinic-public/data/doctors.js `allSlots`.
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

const LOG_TYPE_LABELS = {
  login_success: "Login",
  login_failed: "Failed login",
  staff_created: "Staff created",
  staff_deactivated: "Staff deactivated",
  staff_activated: "Staff reactivated",
  appointment_cancelled: "Appointment cancelled",
  server_error: "Server error",
};

const emptyNewStaff = {
  name: "",
  email: "",
  phone: "",
  password: "",
  role: "nurse",
  department: "",
  qualification: "",
  experience: "",
  fee: "",
  bio: "",
};

export default function AdminDashboard() {
  const { ready } = useRoleGuard("admin");
  const [tab, setTab] = useState("overview");

  // Fetched once here (not per-tab) so switching between Overview and
  // Patients & appointments never re-requests the same stats object —
  // both tabs just render different subsets of it.
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState(false);
  const [day, setDay] = useState(todayISODate());

  useEffect(() => {
    fetchStats(day)
      .then(setStats)
      .catch(() => setStatsError(true));
  }, [day]);

  if (!ready) {
    return (
      <div className="container" style={{ paddingTop: 80, paddingBottom: 80 }}>
        <p className="muted">Loading…</p>
      </div>
    );
  }

  return (
    <div className="container admin-panel">
      <div className="page-head">
        <h1>Admin panel</h1>
        <p>Staff accounts, roles, and clinic-wide activity.</p>
      </div>

      <div className="tabs">
        <button
          className={`tab-btn ${tab === "overview" ? "active" : ""}`}
          onClick={() => setTab("overview")}
        >
          Overview
        </button>
        <button
          className={`tab-btn ${tab === "patients" ? "active" : ""}`}
          onClick={() => setTab("patients")}
        >
          Patients & appointments
        </button>
        <button
          className={`tab-btn ${tab === "staff" ? "active" : ""}`}
          onClick={() => setTab("staff")}
        >
          Staff
        </button>
        <button
          className={`tab-btn ${tab === "roles" ? "active" : ""}`}
          onClick={() => setTab("roles")}
        >
          Roles & permissions
        </button>
        <button
          className={`tab-btn ${tab === "activity" ? "active" : ""}`}
          onClick={() => setTab("activity")}
        >
          Activity & errors
        </button>
      </div>

      <div className="tab-panel" key={tab}>
        {tab === "overview" && <OverviewTab stats={stats} error={statsError} />}
        {tab === "patients" && (
          <PatientsTab stats={stats} error={statsError} day={day} setDay={setDay} />
        )}
        {tab === "staff" && <StaffTab />}
        {tab === "roles" && <RolesTab />}
        {tab === "activity" && <ActivityTab />}
      </div>
    </div>
  );
}

function todayISODate() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Staff-only: headcounts and the operational/security signals about the
// system itself (failed logins, server errors, the activity feed). No
// patient or booking data lives here anymore — see PatientsTab.
function OverviewTab({ stats, error }) {
  if (error)
    return (
      <p className="muted">
        Couldn't load stats — make sure the backend is running.
      </p>
    );
  if (!stats) return <p className="muted loading-text">Loading stats…</p>;

  return (
    <>
      <div className="overview-table-wrap">
        <h3>Users by role (all time)</h3>
        <table className="overview-table">
          <thead>
            <tr>
              {["doctor", "nurse", "receptionist", "admin"].map((r) => (
                <th key={r} style={{ textTransform: "capitalize" }}>
                  {r}s
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {["doctor", "nurse", "receptionist", "admin"].map((r) => (
                <td key={r}>{stats.usersByRole[r] ?? 0}</td>
              ))}
            </tr>
          </tbody>
        </table>
        {stats.usersByRole.doctor > stats.usersByRole.doctorsWithProfile && (
          <p className="muted" style={{ fontSize: 12.5, marginTop: 8 }}>
            {stats.usersByRole.doctor - stats.usersByRole.doctorsWithProfile} of {stats.usersByRole.doctor} doctor account(s) have no linked profile and aren't bookable.
          </p>
        )}
      </div>

      <div className="overview-table-wrap">
        <h3>Last 24 hours</h3>
        <table className="overview-table">
          <thead>
            <tr>
              <th>Failed logins</th>
              <th>Server errors</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{stats.last24h.failedLogins}</td>
              <td>{stats.last24h.serverErrors}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="overview-table-wrap">
        <h3>Recent activity</h3>
        {stats.recentActivity.length === 0 ? (
          <p className="muted">Nothing yet.</p>
        ) : (
          <table className="overview-table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {stats.recentActivity.map((log) => (
                <tr key={log._id}>
                  <td style={{ textAlign: "left" }}>
                    {LOG_TYPE_LABELS[log.type] || log.type}: {log.message}
                  </td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

// Everything patient/booking related — split out of Overview so staff
// headcounts and patient activity stop reading as one confused mix.
function PatientsTab({ stats, error, day, setDay }) {
  if (error)
    return (
      <p className="muted">
        Couldn't load stats — make sure the backend is running.
      </p>
    );
  if (!stats) return <p className="muted loading-text">Loading stats…</p>;

  return (
    <>
      <div className="overview-table-wrap">
        <div className="overview-card-header">
          <h3 style={{ margin: 0 }}>New patients this week</h3>
        </div>
        <table className="overview-table">
          <thead>
            <tr>
              <th>Distinct phone numbers booked in the last 7 days</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{stats.newPatientsThisWeek}</td>
            </tr>
          </tbody>
        </table>
        <PatientListToggle scope="week" />
      </div>

      <div className="overview-table-wrap">
        <div className="overview-card-header">
          <h3 style={{ margin: 0 }}>Total patients seen (all time)</h3>
        </div>
        <table className="overview-table">
          <thead>
            <tr>
              <th>Distinct phone numbers across every appointment</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{stats.totalUniquePatients}</td>
            </tr>
          </tbody>
        </table>
        <PatientListToggle scope="all" />
      </div>

      <div className="overview-table-wrap">
        <div className="overview-card-header">
          <h3>Appointments</h3>
          <input
            type="date"
            value={day}
            max={todayISODate()}
            onChange={(e) => setDay(e.target.value)}
            className="overview-day-picker"
          />
        </div>
        <table className="overview-table list-crossfade" key={day}>
          <thead>
            <tr>
              <th>
                {day === todayISODate()
                  ? "Today's appointments"
                  : `Appointments — ${new Date(`${day}T00:00:00`).toLocaleDateString()}`}
              </th>
              <th>
                {day === todayISODate()
                  ? "Today's cancellations"
                  : "Cancellations that day"}
              </th>
              <th>
                {day === todayISODate()
                  ? "Today's reschedules"
                  : "Reschedules that day"}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{stats.appointments.forDay}</td>
              <td>{stats.appointments.cancelledForDay}</td>
              <td>{stats.appointments.rescheduledForDay}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}

// One "Show" button per stat card — fetches the underlying patient list
// (name, phone, last visit, visit count) only when opened, then toggles
// it away on a second click without re-fetching.
function PatientListToggle({ scope }) {
  const [open, setOpen] = useState(false);
  const [patients, setPatients] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  function handleClick() {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    if (patients) return; // already fetched once — just re-show it
    setLoading(true);
    setError(false);
    fetchPatientsList(scope)
      .then((data) => setPatients(data.patients))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }

  return (
    <div className="patient-list-wrap">
      <button type="button" className="btn btn-outline show-list-btn" onClick={handleClick}>
        {open ? "Hide" : "Show"}
      </button>

      {open && (
        <>
          {loading ? (
            <p className="muted loading-text">Loading…</p>
          ) : error ? (
            <p className="muted">Couldn't load the patient list.</p>
          ) : patients.length === 0 ? (
            <p className="muted">No patients in this range yet.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Last visit</th>
                  <th>Visits</th>
                </tr>
              </thead>
              <tbody>
                {patients.map((p) => (
                  <tr key={p.phone}>
                    <td>{p.name}</td>
                    <td>{p.phone}</td>
                    <td>{new Date(p.lastVisit).toLocaleDateString()}</td>
                    <td>{p.appointmentsCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  );
}

function StaffTab() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyNewStaff);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [editingDoctorId, setEditingDoctorId] = useState(null); // doctor profile id currently being edited
  const [slotDraft, setSlotDraft] = useState([]);
  const [savingSlots, setSavingSlots] = useState(false);
  const [slotError, setSlotError] = useState("");

  const [editingId, setEditingId] = useState(null); // staff member _id currently being edited
  const [editForm, setEditForm] = useState(emptyNewStaff);
  const [editError, setEditError] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  function loadStaff() {
    setLoading(true);
    setError(false);
    fetchStaff()
      .then(setStaff)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadStaff();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setFormError("");
    if (!form.name || !form.password || (!form.email && !form.phone)) {
      setFormError("Name, password, and an email or phone are required.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = { ...form };
      if (form.role !== "doctor") {
        delete payload.department;
        delete payload.qualification;
        delete payload.experience;
        delete payload.fee;
        delete payload.bio;
      } else {
        payload.experience = Number(payload.experience);
        payload.fee = Number(payload.fee);
      }
      await createStaff(payload);
      setForm(emptyNewStaff);
      setShowForm(false);
      loadStaff();
    } catch (err) {
      setFormError(err.message || "Could not create this account.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleActive(member) {
    try {
      if (member.isActive) {
        if (!window.confirm(`Deactivate ${member.name}'s account?`)) return;
        await deactivateStaff(member.id);
      } else {
        await activateStaff(member.id);
      }
      loadStaff();
    } catch (err) {
      alert(err.message || "Could not update this account.");
    }
  }

  function startEditing(member) {
    setEditingDoctorId(null); // close slot editor if open, so only one editor row shows at a time
    setEditingId(member.id);
    setEditError("");
    setEditForm({
      name: member.name || "",
      email: member.email || "",
      phone: member.phone || "",
      password: "",
      role: member.role,
      department: member.doctorProfile?.department || "",
      qualification: member.doctorProfile?.qualification || "",
      experience: member.doctorProfile?.experience ?? "",
      fee: member.doctorProfile?.fee ?? "",
      bio: member.doctorProfile?.bio || "",
    });
  }

  async function handleSaveEdit(member) {
    setEditError("");
    setSavingEdit(true);
    try {
      const payload = {
        name: editForm.name,
        email: editForm.email,
        phone: editForm.phone,
      };
      if (editForm.password) payload.password = editForm.password;
      if (member.role === "doctor") {
        payload.department = editForm.department;
        payload.qualification = editForm.qualification;
        payload.experience = editForm.experience;
        payload.fee = editForm.fee;
        payload.bio = editForm.bio;
      }
      await updateStaff(member.id, payload);
      setEditingId(null);
      loadStaff();
    } catch (err) {
      setEditError(err.message || "Could not save these changes.");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete(member) {
    if (
      !window.confirm(
        `Permanently delete ${member.name}'s account? This can't be undone.`,
      )
    )
      return;
    setDeletingId(member.id);
    try {
      await deleteStaff(member.id);
      loadStaff();
    } catch (err) {
      alert(err.message || "Could not delete this account.");
    } finally {
      setDeletingId(null);
    }
  }

  function startEditingSlots(member) {
    setEditingId(null); // close account editor if open
    const doctorId = member.doctorProfile?._id || member.doctorProfile?.id;
    setEditingDoctorId(doctorId);
    setSlotDraft(member.doctorProfile?.available || []);
    setSlotError("");
  }

  function toggleSlotDraft(s) {
    setSlotDraft((list) =>
      list.includes(s) ? list.filter((x) => x !== s) : [...list, s],
    );
  }

  async function handleSaveSlots() {
    setSavingSlots(true);
    setSlotError("");
    try {
      await updateDoctor(editingDoctorId, { available: slotDraft });
      setEditingDoctorId(null);
      loadStaff();
    } catch (err) {
      setSlotError(err.message || "Could not save slots.");
    } finally {
      setSavingSlots(false);
    }
  }

  return (
    <>
      <div className="staff-toolbar">
        <button
          className={showForm ? "btn btn-outline" : "btn btn-primary"}
          onClick={() => setShowForm((s) => !s)}
        >
          {showForm ? "Cancel" : "＋ Create staff account"}
        </button>
      </div>

      {showForm && (
        <form
          className="card mount-fade-item"
          style={{ marginBottom: 24 }}
          onSubmit={handleCreate}
        >
          <h3 style={{ fontSize: 16, marginBottom: 14 }}>New staff account</h3>
          <div className="vitals-grid">
            <div className="form-group">
              <label>Name</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                <option value="doctor">Doctor</option>
                <option value="nurse">Nurse</option>
                <option value="receptionist">Receptionist</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
            </div>
          </div>

          {form.role === "doctor" && (
            <>
              <p
                className="muted"
                style={{ fontSize: 13, margin: "4px 0 12px" }}
              >
                Doctor accounts also need a public profile — fill these in too:
              </p>
              <div className="vitals-grid">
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
              </div>
              <div className="form-group">
                <label>Bio</label>
                <textarea
                  rows={2}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  required
                />
              </div>
            </>
          )}

          {formError && (
            <p
              key={formError}
              className="alert-enter"
              style={{
                color: "var(--danger, #d33)",
                marginBottom: 12,
                fontSize: 14,
              }}
            >
              {formError}
            </p>
          )}
          <button
            className="btn btn-primary"
            type="submit"
            disabled={submitting}
          >
            {submitting ? "Creating…" : "Create account"}
          </button>
        </form>
      )}

      {loading ? (
        <p className="muted">Loading staff…</p>
      ) : error ? (
        <p className="muted">
          Couldn't load staff — make sure the backend is running.
        </p>
      ) : staff.length === 0 ? (
        <div className="empty-state">
          <h3>No staff accounts yet</h3>
        </div>
      ) : (
        <div className="staff-table-card">
          <table className="staff-table staff-table-fancy">
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th>Contact</th>
                <th>Status</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {staff.map((m) => {
                const doctorId = m.doctorProfile?._id || m.doctorProfile?.id;
                const isEditingSlots =
                  m.role === "doctor" && editingDoctorId === doctorId;
                const isEditingAccount = editingId === m.id;
                const initial = (m.name || "?").trim().charAt(0).toUpperCase();
                return (
                  <Fragment key={m.id}>
                    <tr>
                      <td>
                        <div className="staff-name-cell">
                          <span
                            className={`staff-avatar staff-avatar-${m.role}`}
                          >
                            {initial}
                          </span>
                          {m.name}
                        </div>
                      </td>
                      <td>
                        <span className={`role-pill role-pill-${m.role}`}>
                          {m.role}
                        </span>
                      </td>
                      <td className="muted">{m.email || m.phone}</td>
                      <td>
                        <span
                          className={`status-pill ${m.isActive ? "status-pill-active" : "status-pill-inactive"}`}
                        >
                          <span className="status-dot" />
                          {m.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>
                        <div className="staff-actions">
                          {m.role === "doctor" && doctorId && (
                            <button
                              className="action-btn action-btn-neutral"
                              onClick={() =>
                                isEditingSlots
                                  ? setEditingDoctorId(null)
                                  : startEditingSlots(m)
                              }
                            >
                              {isEditingSlots ? "Close" : "🕘 Slots"}
                            </button>
                          )}
                          <button
                            className="action-btn action-btn-edit"
                            onClick={() =>
                              isEditingAccount
                                ? setEditingId(null)
                                : startEditing(m)
                            }
                          >
                            {isEditingAccount ? "Close" : "✎ Edit"}
                          </button>
                          <button
                            className={`action-btn ${m.isActive ? "action-btn-warn" : "action-btn-success"}`}
                            onClick={() => handleToggleActive(m)}
                          >
                            {m.isActive ? "⏸ Deactivate" : "▶ Reactivate"}
                          </button>
                          <button
                            className="action-btn action-btn-danger"
                            disabled={deletingId === m.id}
                            onClick={() => handleDelete(m)}
                          >
                            {deletingId === m.id ? "Deleting…" : "🗑 Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                    {isEditingAccount && (
                      <tr key={`${m.id}-edit`}>
                        <td
                          colSpan={5}
                          style={{ background: "var(--bg)", padding: 16 }}
                        >
                          <p
                            className="muted"
                            style={{ fontSize: 13, marginBottom: 8 }}
                          >
                            Editing {m.name} — leave password blank to keep it
                            unchanged. Role can't be changed here.
                          </p>
                          <div className="vitals-grid">
                            <div className="form-group">
                              <label>Name</label>
                              <input
                                value={editForm.name}
                                onChange={(e) =>
                                  setEditForm({
                                    ...editForm,
                                    name: e.target.value,
                                  })
                                }
                              />
                            </div>
                            <div className="form-group">
                              <label>Email</label>
                              <input
                                type="email"
                                value={editForm.email}
                                onChange={(e) =>
                                  setEditForm({
                                    ...editForm,
                                    email: e.target.value,
                                  })
                                }
                              />
                            </div>
                            <div className="form-group">
                              <label>Phone</label>
                              <input
                                value={editForm.phone}
                                onChange={(e) =>
                                  setEditForm({
                                    ...editForm,
                                    phone: e.target.value,
                                  })
                                }
                              />
                            </div>
                            <div className="form-group">
                              <label>New password</label>
                              <input
                                type="password"
                                minLength={6}
                                placeholder="Leave blank to keep current"
                                value={editForm.password}
                                onChange={(e) =>
                                  setEditForm({
                                    ...editForm,
                                    password: e.target.value,
                                  })
                                }
                              />
                            </div>
                          </div>

                          {m.role === "doctor" && (
                            <>
                              <p
                                className="muted"
                                style={{ fontSize: 13, margin: "4px 0 12px" }}
                              >
                                Public profile details:
                              </p>
                              <div className="vitals-grid">
                                <div className="form-group">
                                  <label>Department</label>
                                  <input
                                    value={editForm.department}
                                    onChange={(e) =>
                                      setEditForm({
                                        ...editForm,
                                        department: e.target.value,
                                      })
                                    }
                                  />
                                </div>
                                <div className="form-group">
                                  <label>Qualification</label>
                                  <input
                                    value={editForm.qualification}
                                    onChange={(e) =>
                                      setEditForm({
                                        ...editForm,
                                        qualification: e.target.value,
                                      })
                                    }
                                  />
                                </div>
                                <div className="form-group">
                                  <label>Experience (years)</label>
                                  <input
                                    type="number"
                                    min="0"
                                    value={editForm.experience}
                                    onChange={(e) =>
                                      setEditForm({
                                        ...editForm,
                                        experience: e.target.value,
                                      })
                                    }
                                  />
                                </div>
                                <div className="form-group">
                                  <label>Consultation fee</label>
                                  <input
                                    type="number"
                                    min="0"
                                    value={editForm.fee}
                                    onChange={(e) =>
                                      setEditForm({
                                        ...editForm,
                                        fee: e.target.value,
                                      })
                                    }
                                  />
                                </div>
                              </div>
                              <div className="form-group">
                                <label>Bio</label>
                                <textarea
                                  rows={2}
                                  value={editForm.bio}
                                  onChange={(e) =>
                                    setEditForm({
                                      ...editForm,
                                      bio: e.target.value,
                                    })
                                  }
                                />
                              </div>
                            </>
                          )}

                          {editError && (
                            <p
                              style={{
                                color: "var(--danger, #d33)",
                                marginBottom: 10,
                                fontSize: 14,
                              }}
                            >
                              {editError}
                            </p>
                          )}
                          <div style={{ display: "flex", gap: 10 }}>
                            <button
                              className="btn btn-primary"
                              style={{ padding: "6px 16px", fontSize: 13 }}
                              disabled={savingEdit}
                              onClick={() => handleSaveEdit(m)}
                            >
                              {savingEdit ? "Saving…" : "Save changes"}
                            </button>
                            <button
                              className="btn btn-outline"
                              style={{ padding: "6px 16px", fontSize: 13 }}
                              onClick={() => setEditingId(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                    {isEditingSlots && (
                      <tr key={`${m.id}-slots`}>
                        <td
                          colSpan={5}
                          style={{ background: "var(--bg)", padding: 16 }}
                        >
                          <p
                            className="muted"
                            style={{ fontSize: 13, marginBottom: 8 }}
                          >
                            Available time slots for {m.name} — this is exactly
                            what the doctor can also edit themselves from their
                            own dashboard, and it updates the public booking
                            page immediately.
                          </p>
                          <div
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              gap: 8,
                              marginBottom: 12,
                            }}
                          >
                            {ALL_SLOTS.map((s) => {
                              const checked = slotDraft.includes(s);
                              return (
                                <button
                                  type="button"
                                  key={s}
                                  onClick={() => toggleSlotDraft(s)}
                                  className={`slot-btn ${checked ? "selected" : ""}`}
                                  style={{
                                    padding: "8px 12px",
                                    minHeight: "auto",
                                  }}
                                >
                                  {s}
                                </button>
                              );
                            })}
                          </div>
                          {slotError && (
                            <p
                              style={{
                                color: "var(--danger, #d33)",
                                marginBottom: 10,
                                fontSize: 14,
                              }}
                            >
                              {slotError}
                            </p>
                          )}
                          <button
                            className="btn btn-primary"
                            style={{ padding: "6px 16px", fontSize: 13 }}
                            disabled={savingSlots}
                            onClick={handleSaveSlots}
                          >
                            {savingSlots ? "Saving…" : "Save slots"}
                          </button>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

const RESOURCE_LABELS = {
  patients: "Patients",
  appointments: "Appointments",
  doctors: "Doctors",
  queue: "Queue",
  reports: "Reports",
};

function permLabel(resource, kind) {
  const r = RESOURCE_LABELS[resource] || resource;
  return kind === "edit" ? `Edit ${r}` : `View ${r}`;
}

// Flattens { resource: level } into the list of granted chip labels, e.g.
// level "edit" grants both the View and Edit chip for that resource.
function grantedChips(roleGrid) {
  const chips = [];
  RESOURCES.forEach((resource) => {
    const level = roleGrid[resource];
    if (level === "view" || level === "edit")
      chips.push(permLabel(resource, "view"));
    if (level === "edit") chips.push(permLabel(resource, "edit"));
  });
  return chips;
}

function RolesTab() {
  const [permissions, setPermissions] = useState(null);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [overviewRole, setOverviewRole] = useState(null);
  const [editRole, setEditRole] = useState(null);

  function loadPermissions() {
    setError(false);
    fetchPermissions()
      .then((list) => {
        const grid = {};
        ROLES.forEach((r) => {
          grid[r] = {};
          RESOURCES.forEach((res) => {
            grid[r][res] = "none";
          });
        });
        list.forEach((p) => {
          if (grid[p.role]) grid[p.role][p.resource] = p.level;
        });
        setPermissions(grid);
      })
      .catch(() => setError(true));
  }

  useEffect(() => {
    loadPermissions();
  }, []);

  function handleLevelChange(role, resource, level) {
    setPermissions((g) => ({
      ...g,
      [role]: { ...g[role], [resource]: level },
    }));
    setSaveMsg("");
  }

  async function persist(nextGrid) {
    setSaving(true);
    setSaveMsg("");
    try {
      const updates = [];
      ROLES.forEach((role) => {
        RESOURCES.forEach((resource) => {
          updates.push({ role, resource, level: nextGrid[role][resource] });
        });
      });
      await savePermissions(updates);
      setSaveMsg("Saved — takes effect immediately.");
      setEditRole(null);
    } catch (err) {
      setSaveMsg(err.message || "Could not save changes.");
    } finally {
      setSaving(false);
    }
  }

  if (error)
    return (
      <p className="muted">
        Couldn't load permissions — make sure the backend is running.
      </p>
    );
  if (!permissions) return <p className="muted">Loading permissions…</p>;

  return (
    <>
      <p className="muted" style={{ fontSize: 13, marginBottom: 16 }}>
        Controls what doctor/nurse/receptionist accounts can actually reach on
        the backend — this isn't just a reference, changing a permission here
        changes what that role's endpoints allow. Admin always has full access
        everywhere and isn't editable here, so an admin can never lock
        themselves out.
      </p>

      <div className="staff-table-card">
        <table className="staff-table staff-table-fancy perm-table">
          <thead>
            <tr>
              <th>User type / role</th>
              <th>Permissions assigned</th>
              <th style={{ textAlign: "right" }}>Manage</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <div className="staff-name-cell">
                  <span className="staff-avatar staff-avatar-admin">A</span>
                  <span className="role-pill role-pill-admin">admin</span>
                </div>
              </td>
              <td>
                <span className="perm-chip perm-chip-full">
                  Full access (fixed)
                </span>
              </td>
              <td>
                <div className="staff-actions">
                  <button
                    type="button"
                    className="action-btn action-btn-neutral"
                    title="View overview"
                    onClick={() => setOverviewRole("admin")}
                  >
                    👁 View
                  </button>
                </div>
              </td>
            </tr>
            {ROLES.map((role) => {
              const chips = grantedChips(permissions[role]);
              const shown = chips.slice(0, 5);
              const extra = chips.length - shown.length;
              const initial = role.charAt(0).toUpperCase();
              return (
                <tr key={role}>
                  <td>
                    <div className="staff-name-cell">
                      <span className={`staff-avatar staff-avatar-${role}`}>
                        {initial}
                      </span>
                      <span className={`role-pill role-pill-${role}`}>
                        {role}
                      </span>
                    </div>
                  </td>
                  <td>
                    {chips.length === 0 ? (
                      <span className="muted">No permissions</span>
                    ) : (
                      <div className="perm-chip-row">
                        {shown.map((label) => (
                          <span className="perm-chip" key={label}>
                            {label}
                          </span>
                        ))}
                        {extra > 0 && (
                          <span className="perm-chip-more">+{extra} more</span>
                        )}
                      </div>
                    )}
                  </td>
                  <td>
                    <div className="staff-actions">
                      <button
                        type="button"
                        className="action-btn action-btn-neutral"
                        title="View overview"
                        onClick={() => setOverviewRole(role)}
                      >
                        👁 View
                      </button>
                      <button
                        type="button"
                        className="action-btn action-btn-edit"
                        title="Edit permissions"
                        onClick={() => setEditRole(role)}
                      >
                        ✎ Edit
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {saveMsg && (
        <p className="muted" style={{ fontSize: 13, marginTop: 12 }}>
          {saveMsg}
        </p>
      )}

      {overviewRole && (
        <RoleOverviewModal
          role={overviewRole}
          grid={overviewRole === "admin" ? null : permissions[overviewRole]}
          onClose={() => setOverviewRole(null)}
          onEdit={
            overviewRole === "admin"
              ? null
              : () => {
                  setEditRole(overviewRole);
                  setOverviewRole(null);
                }
          }
        />
      )}

      {editRole && (
        <EditRoleModal
          role={editRole}
          grid={permissions[editRole]}
          saving={saving}
          onChange={(resource, level) =>
            handleLevelChange(editRole, resource, level)
          }
          onCancel={() => setEditRole(null)}
          onSave={() => persist(permissions)}
        />
      )}
    </>
  );
}

function RoleOverviewModal({ role, grid, onClose, onEdit }) {
  return (
    <div className="perm-modal-overlay" onClick={onClose}>
      <div className="perm-modal" onClick={(e) => e.stopPropagation()}>
        <div className="perm-modal-header">
          <div>
            <span className="perm-overview-badge">Role overview</span>
            <h2 className="perm-modal-title">{role}</h2>
          </div>
          <button type="button" className="perm-modal-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="perm-modal-body">
          {role === "admin" ? (
            <>
              <p className="perm-category-label">All access</p>
              <div className="perm-check-grid">
                {RESOURCES.map((r) => (
                  <span className="perm-check-item" key={r}>
                    <span className="perm-check-icon">✓</span>
                    {RESOURCE_LABELS[r]} (full)
                  </span>
                ))}
              </div>
            </>
          ) : (
            RESOURCES.map((resource) => {
              const level = grid[resource];
              if (level === "none") return null;
              return (
                <div key={resource}>
                  <p className="perm-category-label">
                    {RESOURCE_LABELS[resource]}
                  </p>
                  <div className="perm-check-grid">
                    <span className="perm-check-item">
                      <span className="perm-check-icon">✓</span>
                      {permLabel(resource, "view")}
                    </span>
                    {level === "edit" && (
                      <span className="perm-check-item">
                        <span className="perm-check-icon">✓</span>
                        {permLabel(resource, "edit")}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
          {role !== "admin" && grantedChips(grid).length === 0 && (
            <p className="muted">No permissions assigned.</p>
          )}
        </div>

        {onEdit && (
          <div className="perm-modal-footer">
            <button type="button" className="btn btn-primary" onClick={onEdit}>
              ✎ Edit permissions
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function EditRoleModal({ role, grid, saving, onChange, onCancel, onSave }) {
  const [search, setSearch] = useState("");

  function levelHas(resource, kind) {
    const level = grid[resource];
    return kind === "edit"
      ? level === "edit"
      : level === "view" || level === "edit";
  }

  function toggle(resource, kind) {
    const has = levelHas(resource, kind);
    if (kind === "view") {
      // Turning view off also clears edit; turning it on keeps existing edit state.
      onChange(
        resource,
        has ? "none" : grid[resource] === "edit" ? "edit" : "view",
      );
    } else {
      // Turning edit on implies view; turning it off drops back to view-only.
      onChange(resource, has ? "view" : "edit");
    }
  }

  function selectAllForResource(resource) {
    onChange(resource, "edit");
  }

  const visibleResources = RESOURCES.filter((resource) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      RESOURCE_LABELS[resource].toLowerCase().includes(q) ||
      permLabel(resource, "view").toLowerCase().includes(q) ||
      permLabel(resource, "edit").toLowerCase().includes(q)
    );
  });

  return (
    <div className="perm-modal-overlay" onClick={onCancel}>
      <div className="perm-modal" onClick={(e) => e.stopPropagation()}>
        <div className="perm-modal-header">
          <h2 className="perm-modal-title" style={{ fontSize: 22 }}>
            Edit role profile
          </h2>
          <button type="button" className="perm-modal-close" onClick={onCancel}>
            ✕
          </button>
        </div>

        <div className="perm-modal-body">
          <label className="perm-field-label" htmlFor="perm-role-name">
            User type name
          </label>
          <input
            id="perm-role-name"
            value={role}
            disabled
            className="perm-role-input"
          />

          <div className="perm-search-row">
            <span className="perm-field-label" style={{ marginBottom: 0 }}>
              🔒 Assign permissions
            </span>
            <input
              className="perm-search"
              placeholder="Search keys…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {visibleResources.map((resource) => (
            <div key={resource} className="perm-category">
              <div className="perm-category-header">
                <span className="perm-category-label">
                  {RESOURCE_LABELS[resource]}
                </span>
                <button
                  type="button"
                  className="perm-select-all"
                  onClick={() => selectAllForResource(resource)}
                >
                  Select all
                </button>
              </div>
              <div className="perm-toggle-grid">
                <button
                  type="button"
                  className={`perm-toggle-chip ${levelHas(resource, "view") ? "active" : ""}`}
                  onClick={() => toggle(resource, "view")}
                >
                  {levelHas(resource, "view") && (
                    <span className="perm-check-icon">✓</span>
                  )}
                  {permLabel(resource, "view")}
                </button>
                <button
                  type="button"
                  className={`perm-toggle-chip ${levelHas(resource, "edit") ? "active" : ""}`}
                  onClick={() => toggle(resource, "edit")}
                >
                  {levelHas(resource, "edit") && (
                    <span className="perm-check-icon">✓</span>
                  )}
                  {permLabel(resource, "edit")}
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="perm-modal-footer">
          <button type="button" className="btn btn-outline" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onSave}
            disabled={saving}
          >
            {saving ? "Saving…" : "Save user role"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ActivityTab() {
  const [type, setType] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setLoading(true);
    setError(false);
    fetchLogs({ type: type || undefined, page })
      .then(setData)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [type, page]);

  const filters = [
    { value: "", label: "All" },
    { value: "login_failed", label: "Failed logins" },
    { value: "server_error", label: "Server errors" },
    { value: "appointment_cancelled", label: "Cancellations" },
    { value: "staff_created", label: "Staff created" },
    { value: "staff_deactivated", label: "Staff deactivated" },
  ];

  return (
    <>
      <div className="tabs" style={{ borderBottom: "none", marginBottom: 16 }}>
        {filters.map((f) => (
          <button
            key={f.value}
            className={`tab-btn ${type === f.value ? "active" : ""}`}
            onClick={() => {
              setType(f.value);
              setPage(1);
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="muted loading-text">Loading…</p>
      ) : error ? (
        <p className="muted">
          Couldn't load the log — make sure the backend is running.
        </p>
      ) : data.logs.length === 0 ? (
        <div className="empty-state">
          <h3>No entries</h3>
        </div>
      ) : (
        <>
          <div className="card list-crossfade" key={`${type}-${page}`}>
            {data.logs.map((log) => (
              <div className="log-row" key={log._id}>
                <span>
                  <strong>{LOG_TYPE_LABELS[log.type] || log.type}</strong>
                  {log.user?.name
                    ? ` — ${log.user.name} (${log.user.role})`
                    : ""}
                  : {log.message}
                </span>
                <span className="log-time">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
          {data.pages > 1 && (
            <div
              style={{
                display: "flex",
                gap: 8,
                justifyContent: "center",
                marginTop: 16,
              }}
            >
              <button
                className="btn btn-outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <span
                className="muted"
                style={{ alignSelf: "center", fontSize: 13 }}
              >
                Page {data.page} of {data.pages}
              </span>
              <button
                className="btn btn-outline"
                disabled={page >= data.pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}