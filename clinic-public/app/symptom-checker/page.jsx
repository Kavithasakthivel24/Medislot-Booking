'use client';

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchDoctors } from "../../api/doctors";

const symptoms = [
  { id: "s1", label: "Fever or cold", dept: "General Medicine" },
  { id: "s2", label: "Fatigue or body ache", dept: "General Medicine" },
  { id: "s3", label: "Chest pain", dept: "Cardiology" },
  { id: "s4", label: "Palpitations or racing heart", dept: "Cardiology" },
  { id: "s5", label: "Skin rash or itching", dept: "Dermatology" },
  { id: "s6", label: "Acne or pigmentation", dept: "Dermatology" },
  { id: "s7", label: "Child fever or growth concern", dept: "Pediatrics" },
  { id: "s8", label: "Vaccination due", dept: "Pediatrics" },
  { id: "s9", label: "Joint or back pain", dept: "Orthopedics" },
  { id: "s10", label: "Sports injury", dept: "Orthopedics" },
  { id: "s11", label: "Toothache or gum pain", dept: "Dental" },
  { id: "s12", label: "Sensitive teeth", dept: "Dental" },
];

export default function SymptomChecker() {
  const [selected, setSelected] = useState([]);
  const [checked, setChecked] = useState(false);
  const [doctors, setDoctors] = useState([]);

  useEffect(() => {
    fetchDoctors()
      .then(setDoctors)
      .catch(() => setDoctors([]));
  }, []);

  function toggle(id) {
    setChecked(false);
    setSelected((s) =>
      s.includes(id) ? s.filter((x) => x !== id) : [...s, id],
    );
  }

  function recommend() {
    const counts = {};
    selected.forEach((id) => {
      const dept = symptoms.find((s) => s.id === id)?.dept;
      if (dept) counts[dept] = (counts[dept] || 0) + 1;
    });
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    return entries[0]?.[0] || null;
  }

  const recommendedDept = checked ? recommend() : null;
  const matchingDoctors = recommendedDept
    ? doctors.filter((d) => d.department === recommendedDept)
    : [];

  return (
    <div className="container" style={{ paddingBottom: 56 }}>
      <div className="page-head">
        <h1>Symptom checker</h1>
        <p style={{ maxWidth: 560 }}>
          Select what you're feeling and we'll point you to the right
          department. This isn't a diagnosis — just a starting point.
        </p>
      </div>

      <div className="symptom-grid">
        {symptoms.map((s, i) => (
          <button
            key={s.id}
            className={`symptom-chip mount-fade-item ${selected.includes(s.id) ? "selected" : ""}`}
            onClick={() => toggle(s.id)}
            style={{ color: "var(--ink)", "--mount-delay": `${Math.min(i, 5) * 50}ms` }}
          >
            <span className="symptom-check">
              {selected.includes(s.id) ? "✓" : ""}
            </span>
            {s.label}
          </button>
        ))}
      </div>

      <button
        className="btn btn-primary"
        disabled={selected.length === 0}
        onClick={() => setChecked(true)}
      >
        Check symptoms
      </button>

      {checked && recommendedDept && (
        <div className="result-card" style={{ marginTop: 28 }}>
          <span
            style={{
              fontSize: 12,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              opacity: 0.85,
            }}
          >
            Recommended department
          </span>
          <h3>{recommendedDept}</h3>
          <p>
            Based on what you selected, this is the best place to start. A
            doctor here can refer you further if needed.
          </p>
        </div>
      )}

      {checked && recommendedDept && matchingDoctors.length > 0 && (
        <>
          <h3 style={{ fontSize: 16, margin: "28px 0 14px" }}>
            Doctors in {recommendedDept}
          </h3>
          <div className="doctor-grid">
            {matchingDoctors.map((d, i) => (
              <div
                className="doctor-card mount-fade-item"
                style={{ '--mount-delay': `${Math.min(i, 5) * 70}ms` }}
                key={d.id}
              >
                <div className="doctor-top">
                  <div className="doctor-avatar">{d.initials}</div>
                  <div>
                    <div className="doctor-name">{d.name}</div>
                    <div className="doctor-dept">{d.department}</div>
                  </div>
                </div>
                <p className="doctor-bio">{d.bio}</p>
                <Link
                  href={`/booking?doctor=${d.id}`}
                  className="btn btn-primary btn-full"
                >
                  Book with {d.name.replace("Dr. ", "")}
                </Link>
              </div>
            ))}
          </div>
        </>
      )}

      {checked && !recommendedDept && (
        <p className="muted" style={{ marginTop: 20 }}>
          Select at least one symptom above to get a recommendation.
        </p>
      )}
    </div>
  );
}
