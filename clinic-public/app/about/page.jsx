'use client';

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck, Clock, Wallet, Star } from "lucide-react";
import { departments } from "../../data/doctors";
import { fetchDoctors } from "../../api/doctors";
import useInView from "../../components/useInView";
import StatNumber from "../../components/StatNumber";
import RevealImage from "../../components/RevealImage";

const values = [
  {
    icon: Clock,
    title: "Real-time availability",
    text: "No calling around to ask if a slot is free — what you see in the app is what's actually open.",
  },
  {
    icon: Wallet,
    title: "Transparent fees",
    text: "Consultation fees are shown upfront on every doctor's profile, so there are no surprises at checkout.",
  },
  {
    icon: ShieldCheck,
    title: "Verified doctors",
    text: "Every doctor on Opscare is credential-checked before they're allowed to take bookings.",
  },
  {
    icon: Star,
    title: "Rated by real patients",
    text: "Ratings come from people who actually completed a visit, not anonymous reviews.",
  },
];

const facilities = [
  {
    title: "Consultation & treatment rooms",
    desc: "Private rooms equipped for exams, minor procedures, and follow-ups.",
    img: "/assets/treatment-room.jpg",
  },
  {
    title: "Comfortable waiting areas",
    desc: "Bright, calm spaces designed to make the wait feel shorter.",
    img: "https://images.pexels.com/photos/8459996/pexels-photo-8459996.jpeg?auto=compress&cs=tinysrgb&w=800",
  },
  {
    title: "Patient canteen",
    desc: "A small café on-site for patients and visiting family between appointments.",
    img: "/assets/canteen-image.jpg",
  },
];

export default function About() {
  const [doctors, setDoctors] = useState([]);
  const [valuesRef, valuesInView] = useInView({ threshold: 0.2 });
  const [valuesEntranceDone, setValuesEntranceDone] = useState(false);
  const [valuesJsReady, setValuesJsReady] = useState(false);
  const [facilitiesRef, facilitiesInView] = useInView({ threshold: 0.2 });
  const [facilitiesEntranceDone, setFacilitiesEntranceDone] = useState(false);
  const [facilitiesJsReady, setFacilitiesJsReady] = useState(false);

  useEffect(() => {
    fetchDoctors()
      .then(setDoctors)
      .catch(() => setDoctors([]));
  }, []);

  useEffect(() => {
    setValuesJsReady(true);
    setFacilitiesJsReady(true);
  }, []);

  useEffect(() => {
    if (!valuesInView) return;
    const totalMs = (Math.min(values.length, 6) - 1) * 70 + 500 + 50;
    const timer = setTimeout(() => setValuesEntranceDone(true), totalMs);
    return () => clearTimeout(timer);
  }, [valuesInView]);

  useEffect(() => {
    if (!facilitiesInView) return;
    const totalMs = (Math.min(facilities.length, 6) - 1) * 70 + 500 + 50;
    const timer = setTimeout(() => setFacilitiesEntranceDone(true), totalMs);
    return () => clearTimeout(timer);
  }, [facilitiesInView]);

  const deptCount = departments.filter((d) => d !== "All").length;
  const avgExperience = doctors.length
    ? Math.round(
        doctors.reduce((sum, d) => sum + d.experience, 0) / doctors.length,
      )
    : 0;
  const avgRatingNum = doctors.length
    ? doctors.reduce((sum, d) => sum + d.rating, 0) / doctors.length
    : null;

  return (
    <div className="container" style={{ paddingBottom: 56 }}>
      <div className="page-head">
        <h1>About Opscare</h1>
        <p style={{ maxWidth: 560 }}>
          We built Opscare to remove the friction between feeling unwell and
          seeing someone who can help — real-time slots, transparent fees, no
          hold music.
        </p>
      </div>

      <div className="stats mount-fade-item">
        <div>
          <div className="stat-num"><StatNumber value={doctors.length} suffix="+" /></div>
          <div className="stat-label">Doctors</div>
        </div>
        <div>
          <div className="stat-num"><StatNumber value={deptCount} /></div>
          <div className="stat-label">Departments</div>
        </div>
        <div>
          <div className="stat-num"><StatNumber value={avgExperience} suffix=" yrs" /></div>
          <div className="stat-label">Avg. experience</div>
        </div>
        <div>
          <div className="stat-num">
            {avgRatingNum !== null ? <StatNumber value={avgRatingNum} decimals={1} suffix="★" /> : "—★"}
          </div>
          <div className="stat-label">Avg. patient rating</div>
        </div>
      </div>

      <div
        className="doctor-grid"
        style={{ gridTemplateColumns: "repeat(3, 1fr)", marginBottom: 48 }}
      >
        <div className="card">
          <RevealImage
            src="/assets/choose-doctor.webp"
            alt="Choose a doctor"
            style={{
              width: "100%",
              maxWidth: 180,
              height: 140,
              objectFit: "contain",
              margin: "0 auto 16px",
              display: "block",
            }}
          />
          <h3 style={{ fontSize: 16, marginBottom: 8 }}>1. Choose a doctor</h3>
          <p style={{ fontSize: 13.5 }}>
            Filter by specialisation, compare experience and fees, and read a
            short bio before you commit.
          </p>
        </div>
        <div className="card">
          <RevealImage
            src="/assets/pick-slot.jpg"
            alt="Pick a real slot"
            style={{
              width: "100%",
              maxWidth: 180,
              height: 140,
              objectFit: "contain",
              margin: "0 auto 16px",
              display: "block",
            }}
          />
          <h3 style={{ fontSize: 16, marginBottom: 8 }}>2. Pick a real slot</h3>
          <p style={{ fontSize: 13.5 }}>
            Availability shown is live — what you see is what you get, with no
            double-booking.
          </p>
        </div>
        <div className="card">
          <RevealImage
            src="/assets/walk-in-time.webp"
            alt="Walk in on time"
            style={{
              width: "100%",
              maxWidth: 180,
              height: 140,
              objectFit: "contain",
              margin: "0 auto 16px",
              display: "block",
            }}
          />
          <h3 style={{ fontSize: 16, marginBottom: 8 }}>3. Walk in on time</h3>
          <p style={{ fontSize: 13.5 }}>
            Get a ticket-style confirmation with your slot code, so check-in at
            the clinic takes seconds.
          </p>
        </div>
      </div>

      <div className="section-head">
        <div>
          <span className="section-eyebrow">Why Opscare</span>
          <h2>Built around the patient, not the front desk</h2>
          <p>The details that make booking care feel less like a chore.</p>
        </div>
      </div>

      <div
        className={`reveal-grid reveal-group ${valuesJsReady ? "js-ready" : ""} ${valuesInView ? "in-view" : ""} ${valuesEntranceDone ? "entrance-done" : ""}`}
        style={{ marginBottom: 48 }}
        ref={valuesRef}
      >
        {values.map((v, i) => (
          <div
            className="reveal-card reveal-item"
            tabIndex={0}
            key={v.title}
            style={{ "--reveal-delay": `${Math.min(i, 5) * 70}ms` }}
          >
            <div className="reveal-card-top">
              <span className="dept-icon">
                <v.icon size={18} />
              </span>
              <h3>{v.title}</h3>
            </div>
            <p className="reveal-card-text">{v.text}</p>
          </div>
        ))}
      </div>

      <div className="section-head">
        <div>
          <span className="section-eyebrow">Our facilities</span>
          <h2>What you'll find on-site</h2>
          <p>A look at the spaces behind the bookings.</p>
        </div>
      </div>

      <div
        className={`facility-grid reveal-group ${facilitiesJsReady ? "js-ready" : ""} ${facilitiesInView ? "in-view" : ""} ${facilitiesEntranceDone ? "entrance-done" : ""}`}
        style={{ marginBottom: 48 }}
        ref={facilitiesRef}
      >
        {facilities.map((f, i) => (
          <div
            className="facility-card reveal-item"
            key={f.title}
            style={{ "--reveal-delay": `${Math.min(i, 5) * 70}ms` }}
          >
            <RevealImage src={f.img} alt={f.title} className="facility-img" />
            <div className="facility-body">
              <h3 className="facility-title">{f.title}</h3>
              <p className="facility-desc">{f.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginBottom: 48 }}>
        <h3 style={{ fontSize: 18, marginBottom: 8 }}>Our facilities</h3>
        <p style={{ marginBottom: 16 }}>
          Opscare runs {deptCount} departments across general medicine,
          cardiology, dermatology, pediatrics, orthopedics, and dental care,
          staffed by doctors with an average of {avgExperience} years of
          practice.
        </p>
        <Link href="/services" className="callout-link">
          See all facilities & services →
        </Link>
      </div>

      <div className="cta-banner">
        <div className="cta-banner-copy">
          <h2>Ready to book your first visit?</h2>
          <p>
            Real-time slots, no phone tag, and a queue you can actually see.
          </p>
        </div>
        <Link href="/doctors" className="btn btn-primary">
          Find a doctor
        </Link>
      </div>
    </div>
  );
}
