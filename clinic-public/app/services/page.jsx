'use client';

import { useEffect, useState } from "react";
import {
  Stethoscope,
  ScanFace,
  Baby,
  Bone,
  FlaskConical,
  Pill,
  Ambulance,
  Activity,
  Syringe,
  ClipboardCheck,
} from "lucide-react";
import Link from "next/link";
import useInView from "../../components/useInView";
import RevealImage from "../../components/RevealImage";
import StickyCTA from "../../components/StickyCTA";

const TOOTH_IMG =
  "https://cdnjs.cloudflare.com/ajax/libs/twemoji/14.0.2/72x72/1f9b7.png";

function AnatomicalHeartIcon(props) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={22}
      height={22}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M9.3 2.2c1 0 2 .5 2.7 1.4.7-.9 1.7-1.4 2.7-1.4 2.3 0 4.1 1.9 4.1 4.3 0 1.1-.3 2.1-.9 3.1-1.4 2.4-3.9 4.9-5.9 6.6-.6.5-1.4.5-2 0-2-1.7-4.5-4.2-5.9-6.6-.6-1-.9-2-.9-3.1 0-2.4 1.8-4.3 4.1-4.3Z" />
      <path d="M12 22c-.6-1.6-.9-3-.6-4.1.3-1 1-1.5 1.9-2 .8-.4 1.6-.6 1.9-1.5.3-.9-.2-1.8-1-2.5" />
      <path d="M8.2 12.4c-.5.7-.6 1.4-.2 2.1.4.7 1.2.9 1.9 1.4" />
    </svg>
  );
}

const services = [
  {
    icon: Stethoscope,
    title: "General Consultation",
    desc: "Everyday illness, checkups, and referrals for the whole family.",
  },
  {
    icon: AnatomicalHeartIcon,
    title: "Cardiology",
    desc: "Heart health screening, ECG, and preventive cardiac care.",
  },
  {
    icon: ScanFace,
    title: "Dermatology",
    desc: "Skin, hair, and allergy treatment with practical care plans.",
  },
  {
    icon: Baby,
    title: "Pediatrics",
    desc: "Gentle care for infants through teens, including growth checks.",
  },
  {
    icon: Bone,
    title: "Orthopedics",
    desc: "Joint pain, sports injuries, and post-surgical rehab.",
  },
  {
    image: TOOTH_IMG,
    title: "Dental Care",
    desc: "Routine cleanings, root canals, and cosmetic dentistry.",
  },
  {
    icon: FlaskConical,
    title: "Diagnostic Lab",
    desc: "On-site blood work and pathology with same-day results.",
  },
  {
    icon: Pill,
    title: "Pharmacy",
    desc: "In-house pharmacy for prescriptions right after your visit.",
  },
  {
    icon: Ambulance,
    title: "Emergency & Ambulance",
    desc: "24/7 emergency response and ambulance dispatch.",
  },
  {
    icon: Activity,
    title: "Physiotherapy",
    desc: "Guided recovery sessions for injuries and chronic pain.",
  },
  {
    icon: Syringe,
    title: "Vaccination",
    desc: "Routine immunizations for children and adults.",
  },
  {
    icon: ClipboardCheck,
    title: "Health Checkup Packages",
    desc: "Bundled annual screenings at a fixed, transparent price.",
  },
];

const facilities = [
  {
    title: "Reception & Waiting Area",
    desc: "A calm, clean space to check in and wait — never overcrowded.",
    image:
      "https://images.unsplash.com/photo-1706458315547-1a60ada6d278?auto=format&fit=crop&w=800&h=600&q=80",
  },
  {
    title: "Diagnostic Lab",
    desc: "On-site testing equipment for fast, accurate results.",
    image:
      "https://images.unsplash.com/photo-1758206523826-a65d4cf070aa?auto=format&fit=crop&w=800&h=600&q=80",
  },
  {
    title: "In-House Pharmacy",
    desc: "Fully stocked shelves so you can collect prescriptions the same day.",
    image:
      "https://images.unsplash.com/photo-1696861286643-341a8d7a79e9?auto=format&fit=crop&w=800&h=600&q=80",
  },
  {
    title: "Emergency & Ambulance",
    desc: "A dedicated ambulance on standby for round-the-clock emergencies.",
    image:
      "https://images.unsplash.com/photo-1682611561092-8f7dcf689006?auto=format&fit=crop&w=800&h=600&q=80",
  },
  {
    title: "Physiotherapy Room",
    desc: "Dedicated space for guided rehab and recovery sessions.",
    image:
      "https://images.unsplash.com/photo-1540205895360-4ad4cffb3aa8?auto=format&fit=crop&w=800&h=600&q=80",
  },
];

export default function Services() {
  const [serviceRef, serviceInView] = useInView({ threshold: 0.2 });
  const [serviceEntranceDone, setServiceEntranceDone] = useState(false);
  const [serviceJsReady, setServiceJsReady] = useState(false);
  const [facilitiesRef, facilitiesInView] = useInView({ threshold: 0.2 });
  const [facilitiesEntranceDone, setFacilitiesEntranceDone] = useState(false);
  const [facilitiesJsReady, setFacilitiesJsReady] = useState(false);
  const [headRef, headInView] = useInView({ threshold: 0, once: false });

  useEffect(() => {
    setServiceJsReady(true);
    setFacilitiesJsReady(true);
  }, []);

  useEffect(() => {
    if (!serviceInView) return;
    const totalMs = (Math.min(services.length, 6) - 1) * 70 + 500 + 50;
    const timer = setTimeout(() => setServiceEntranceDone(true), totalMs);
    return () => clearTimeout(timer);
  }, [serviceInView]);

  useEffect(() => {
    if (!facilitiesInView) return;
    const totalMs = (Math.min(facilities.length, 6) - 1) * 70 + 500 + 50;
    const timer = setTimeout(() => setFacilitiesEntranceDone(true), totalMs);
    return () => clearTimeout(timer);
  }, [facilitiesInView]);

  return (
    <div className="container" style={{ paddingBottom: 56 }}>
      <div className="page-head" ref={headRef}>
        <h1>Facilities at Opscare</h1>
        <p style={{ maxWidth: 560 }}>
          Everything you need under one roof — from a routine checkup to lab
          work and pharmacy pickup, without being sent across town.
        </p>
      </div>

      <div
        className={`service-grid reveal-group ${serviceJsReady ? "js-ready" : ""} ${serviceInView ? "in-view" : ""} ${serviceEntranceDone ? "entrance-done" : ""}`}
        ref={serviceRef}
      >
        {services.map((s, i) => {
          const Icon = s.icon;
          return (
            <div
              className="service-card reveal-item"
              key={s.title}
              style={{ "--reveal-delay": `${Math.min(i, 5) * 70}ms` }}
            >
              <div className="service-icon">
                {s.image ? (
                  <img src={s.image} alt="" className="service-icon-img" />
                ) : (
                  <Icon size={22} />
                )}
              </div>
              <h3 className="service-title">{s.title}</h3>
              <p className="service-desc">{s.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="section-head" style={{ marginTop: 48 }}>
        <div>
          <span className="section-eyebrow">Take a look inside</span>
          <h2>Our facilities</h2>
          <p style={{ maxWidth: 560 }}>
            A quick look at the spaces you'll actually walk through during your visit.
          </p>
        </div>
      </div>
      <div
        className={`facility-grid reveal-group ${facilitiesJsReady ? "js-ready" : ""} ${facilitiesInView ? "in-view" : ""} ${facilitiesEntranceDone ? "entrance-done" : ""}`}
        ref={facilitiesRef}
      >
        {facilities.map((f, i) => (
          <div
            className="facility-card reveal-item"
            key={f.title}
            style={{ "--reveal-delay": `${Math.min(i, 5) * 70}ms` }}
          >
            <RevealImage className="facility-img" src={f.image} alt={f.title} />
            <div className="facility-body">
              <h3 className="facility-title">{f.title}</h3>
              <p className="facility-desc">{f.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginTop: 40, textAlign: "center" }}>
        <h3 style={{ fontSize: 18, marginBottom: 8 }}>
          Not sure which service you need?
        </h3>
        <p className="muted" style={{ marginBottom: 18 }}>
          Start with a general consultation — your doctor will refer you to a
          specialist if needed.
        </p>
        <Link href="/doctors" className="btn btn-primary">
          Find a doctor
        </Link>
      </div>

      {/* <StickyCTA show={!headInView} href="/doctors" label="Find a doctor" />  */}
    </div>
  );
}
