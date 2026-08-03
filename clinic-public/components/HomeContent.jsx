"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import RevealNextImage from "./RevealNextImage";
import {
  HeartPulse,
  Stethoscope,
  Baby,
  Bone,
  ScanFace,
  Sparkles,
  ArrowRight,
  Droplet,
  Moon,
  Footprints,
  Salad,
  Brain,
  WifiOff,
  Users,
} from "lucide-react";
import { departments } from "../data/doctors";
import { fetchDoctors } from "../api/doctors";
import { CLINIC_PHONE_DISPLAY, CLINIC_PHONE_TEL } from "../lib/siteConfig";
import QuickAppointmentForm from "./QuickAppointmentForm";
import HomeSkeleton from "./HomeSkeleton";
import EmptyState from "./EmptyState";
import useInView from "./useInView";
import useParallax from "./useParallax";

const deptIcons = {
  "General Medicine": Stethoscope,
  Cardiology: HeartPulse,
  Dermatology: ScanFace,
  Pediatrics: Baby,
  Orthopedics: Bone,
  Dental: Sparkles,
};

// Shown on hover behind each department card — purely decorative, so a
// generic-but-relevant stock photo per department is fine here.
const deptImages = {
  "General Medicine":
    "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=600&h=400&q=80",
  Cardiology:
    "https://images.unsplash.com/photo-1460672985063-6764ac8b9c74?auto=format&fit=crop&w=600&h=400&q=80",
  Dermatology:
    "https://images.unsplash.com/photo-1552693673-1bf958298935?auto=format&fit=crop&w=600&h=400&q=80",
  Pediatrics:
    "https://images.unsplash.com/photo-1632053002928-1919605ee6f7?auto=format&fit=crop&w=600&h=400&q=80",
  Orthopedics:
    "https://images.unsplash.com/photo-1631651365457-d52b7b3a7e79?auto=format&fit=crop&w=600&h=400&q=80",
  Dental:
    "https://images.unsplash.com/photo-1593022356769-11f762e25ed9?auto=format&fit=crop&w=600&h=400&q=80",
};

const healthTips = [
  {
    icon: Droplet,
    title: "Stay hydrated",
    tip: "Aim for at least 8 glasses of water a day.",
  },
  {
    icon: Moon,
    title: "Sleep well",
    tip: "Adults need 7–8 hours of sleep each night.",
  },
  {
    icon: Footprints,
    title: "Move daily",
    tip: "30 minutes of activity keeps your heart healthy.",
  },
  {
    icon: Salad,
    title: "Eat balanced",
    tip: "More fibre, less processed sugar.",
  },
  {
    icon: Stethoscope,
    title: "Regular checkups",
    tip: "Get an annual health checkup, even if you feel fine.",
  },
  {
    icon: Brain,
    title: "Manage stress",
    tip: "Take breaks — mental health matters too.",
  },
];

export default function HomeContent() {
  const parallaxRef = useParallax();
  const [doctors, setDoctors] = useState([]);
  const [current, setCurrent] = useState(0);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [current]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  function loadDoctors() {
    setLoading(true);
    fetchDoctors()
      .then((data) => {
        setDoctors(data);
        setLoadError(false);
      })
      .catch(() => {
        setDoctors([]);
        setLoadError(true);
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadDoctors();
  }, []);

  // Zigzag hero collage entrance. "zigzag-ready" is only ever set from JS
  // (see globals.css — the CSS never hides the images by default, only
  // .zigzag-ready does), so if JS fails the images just stay visible. This
  // is above-the-fold content that's on screen immediately, so it's
  // triggered on mount rather than via IntersectionObserver.
  const [zigzagReady, setZigzagReady] = useState(false);
  const [zigzagIn, setZigzagIn] = useState(false);

  useEffect(() => {
    setZigzagReady(true);
    const timer = setTimeout(() => setZigzagIn(true), 50);
    return () => clearTimeout(timer);
  }, []);

  const deptList = departments.filter((d) => d !== "All");
  const [deptGridRef, deptInView] = useInView({ threshold: 0.2 });
  const [deptEntranceDone, setDeptEntranceDone] = useState(false);
  // Only JS setting this class is allowed to hide the cards (see globals.css
  // — the CSS never hides them by default). If JS fails for any reason,
  // this never flips and the cards stay at their visible resting state.
  const [deptJsReady, setDeptJsReady] = useState(false);

  useEffect(() => {
    setDeptJsReady(true);
  }, []);

  useEffect(() => {
    if (!deptInView) return;
    // Matches the CSS: last card's stagger delay + the fade-up duration,
    // plus a small buffer — after this, entrance-done clears the keyframe
    // animation so the hover-lift transform isn't blocked by it.
    const totalMs = (deptList.length - 1) * 60 + 500 + 50;
    const timer = setTimeout(() => setDeptEntranceDone(true), totalMs);
    return () => clearTimeout(timer);
  }, [deptInView, deptList.length]);

  const featured = doctors.slice(0, 3);
  const activeDoctor = doctors[current];

  function prevSlide() {
    setCurrent((i) => (i - 1 + doctors.length) % doctors.length);
  }
  function nextSlide() {
    setCurrent((i) => (i + 1) % doctors.length);
  }

  useEffect(() => {
    if (doctors.length === 0) return;
    const timer = setInterval(nextSlide, 4000);
    return () => clearInterval(timer);
  }, [doctors.length]);

  if (loading) {
    return <HomeSkeleton />;
  }

  if (loadError) {
    return (
      <div className="container" style={{ paddingTop: 80, paddingBottom: 80 }}>
        <EmptyState
          icon={WifiOff}
          title="Couldn't reach the clinic server"
          message="Make sure the backend is running on port 5000, then try again."
          actionLabel="Retry"
          onAction={loadDoctors}
        />
      </div>
    );
  }

  if (doctors.length === 0) {
    return (
      <div className="container" style={{ paddingTop: 80, paddingBottom: 80 }}>
        <EmptyState
          icon={Users}
          title="No doctors are listed yet"
          message="Check back soon — new doctors are added regularly."
        />
      </div>
    );
  }

  return (
    <div>
      {/* <div
        className={`hero-collage ${zigzagReady ? "zigzag-ready" : ""} ${zigzagIn ? "zigzag-in" : ""}`}
      >
        <div className="hero-collage-item hero-collage-item-1">
          <RevealNextImage
            className="hero-collage-img"
            src="https://images.unsplash.com/photo-1758691461957-474a7686e388?auto=format&fit=crop&w=1200&h=900&q=80"
            alt="Doctor and patient in consultation at Opscare clinic"
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            priority
          />
        </div>
        <div className="hero-collage-item hero-collage-item-2">
          <RevealNextImage
            className="hero-collage-img"
            src="https://images.unsplash.com/photo-1758691462863-9e1b8a863140?auto=format&fit=crop&w=700&h=500&q=80"
            alt="Doctor reviewing patient records at Opscare clinic"
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            loading="eager"
          />
        </div>
        <div className="hero-collage-item hero-collage-item-3">
          <RevealNextImage
            className="hero-collage-img"
            src="https://images.unsplash.com/photo-1758691461932-d0aa0ebf6b31?auto=format&fit=crop&w=700&h=500&q=80"
            alt="Doctor conducting a telehealth video consultation at Opscare"
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            loading="eager"
          />
        </div>
      </div> */}

      <section className="hero container" ref={parallaxRef}>
        <div className="hero-blob" />
        <div className="hero-grid">
          <div>
            <span className="eyebrow">
              <span className="eyebrow-dot" /> Same-day slots open
            </span>
            <h1>
              Book a doctor without the{" "}
              <em className="text-gradient hero-accent">waiting-room guesswork</em>.
            </h1>
            <p className="lead">
              See real availability, pick a time that works, and walk in knowing
              exactly when you'll be seen. No phone tag, no front-desk queue.
            </p>
            <div className="hero-actions">
              <Link href="/doctors" className="btn btn-primary">
                Find a doctor
              </Link>
              <Link href="/about" className="btn btn-outline">
                How it works
              </Link>
            </div>
          </div>
          <div className="hero-card">
            <div className="hero-card-title">Next available today</div>
            {featured.map((d) => (
              <div className="hero-slot-row" key={d.id}>
                <div className="hero-doc">
                  {d.photo ? (
                    <Image
                      className="avatar-img"
                      src={d.photo}
                      alt={d.name}
                      width={36}
                      height={36}
                      loading="lazy"
                    />
                  ) : (
                    <div className="avatar">
                      {(d.initials || d.name || "?").toString().slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="hero-doc-name">{d.name}</div>
                    <div className="hero-doc-dept">{d.department}</div>
                  </div>
                </div>
                <span className="slot-pill">{d.available[0]}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <QuickAppointmentForm />

      <section className="section container">
        <div className="section-head">
          <div>
            <span className="section-eyebrow">Department directory</span>
            <h2>Find care by department</h2>
            <p>
              Every department is staffed, tracked, and bookable in real time.
            </p>
          </div>
        </div>
        <div
          className={`dept-grid ${deptJsReady ? "js-ready" : ""} ${deptInView ? "in-view" : ""} ${deptEntranceDone ? "entrance-done" : ""}`}
          ref={deptGridRef}
        >
          {deptList.map((d, i) => {
              const Icon = deptIcons[d] || Stethoscope;
              const count = doctors.filter(
                (doc) => doc.department === d,
              ).length;
              return (
                <Link
                  href={`/doctors?department=${encodeURIComponent(d)}`}
                  className="dept-card"
                  key={d}
                  style={{ "--dept-delay": `${i * 60}ms` }}
                >
                  <Image
                    className="dept-card-image"
                    src={deptImages[d]}
                    alt=""
                    aria-hidden="true"
                    fill
                    sizes="(max-width: 600px) 100vw, (max-width: 900px) 50vw, 33vw"
                    loading="lazy"
                  />
                  <div className="dept-card-content">
                    <div className="dept-card-top">
                      <span className="dept-icon">
                        <Icon size={20} />
                      </span>
                      <span className="dept-code">
                        DPT&nbsp;/&nbsp;{String(i + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <div className="dept-name">{d}</div>
                    <div className="dept-count">
                      {count} {count === 1 ? "doctor" : "doctors"} available
                    </div>
                    <span className="dept-link">
                      View doctors <ArrowRight size={14} />
                    </span>
                  </div>
                </Link>
              );
            })}
        </div>
      </section>

      <section className="section container">
        <div className="callout-grid">
          <Link href="/symptom-checker" className="callout-card">
            <span className="callout-icon">🩺</span>
            <h3>Not sure who to see?</h3>
            <p>
              Answer a few quick questions and we'll point you to the right
              department.
            </p>
            <span className="callout-link">Try the symptom checker →</span>
          </Link>
          <div className="callout-card callout-card-emergency">
            <span className="callout-icon">🚨</span>
            <h3>Need urgent care?</h3>
            <p>
              For sudden or severe symptoms, don't wait for a routine slot —
              call us directly or jump straight into an urgent booking.
            </p>
            <div className="emergency-actions">
              <a
                href={`tel:${CLINIC_PHONE_TEL}`}
                className="btn btn-primary"
                style={{ padding: "10px 20px", minHeight: 40 }}
              >
                Call now: {CLINIC_PHONE_DISPLAY}
              </a>
              <Link href="/booking?urgent=true" className="callout-link">
                Book an urgent visit →
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section container">
        <div className="section-head">
          <div>
            <h2>Popular with patients this week</h2>
            <p>
              A mix of general and specialist care, all bookable in a few taps.
            </p>
          </div>
          <Link href="/doctors" className="btn btn-outline">
            View all doctors
          </Link>
        </div>
        <div className="feature-slider" aria-live="polite">
          <button
            className="feature-arrow feature-arrow-left"
            onClick={prevSlide}
            aria-label="Previous doctor"
          >
            ‹
          </button>

          <div className="feature-slide" key={activeDoctor.id}>
            {activeDoctor.photo && !imgError ? (
              <div className="feature-photo">
                <RevealNextImage
                  src={activeDoctor.photo}
                  alt={activeDoctor.name}
                  fill
                  sizes="(max-width: 700px) 200px, 260px"
                  style={{ objectFit: "cover" }}
                  loading="lazy"
                  onError={() => setImgError(true)}
                />
              </div>
            ) : (
              <div className="feature-photo feature-photo-fallback">
                {(activeDoctor.initials || activeDoctor.name || "?")
                  .toString()
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
            )}
            <div className="feature-info">
              <span className="pill">{activeDoctor.department}</span>
              <h3>{activeDoctor.name}</h3>
              <p>{activeDoctor.bio}</p>
              <div className="feature-actions">
                <Link
                  href={`/booking?doctor=${activeDoctor.id}`}
                  className="btn btn-primary"
                >
                  Book {activeDoctor.name.replace("Dr. ", "")}
                </Link>
                <Link
                  href={`/doctors/${activeDoctor.id}`}
                  className="btn btn-outline"
                >
                  View profile
                </Link>
              </div>
            </div>
          </div>

          <button
            className="feature-arrow feature-arrow-right"
            onClick={nextSlide}
            aria-label="Next doctor"
          >
            ›
          </button>

          <div className="feature-dots">
            {doctors.map((d, i) => (
              <button
                key={d.id}
                className={`feature-dot ${i === current ? "active" : ""}`}
                onClick={() => setCurrent(i)}
                aria-label={`Show ${d.name}`}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="section container">
        <div className="cta-banner">
          <div className="cta-banner-copy">
            <h2>Your next appointment is a few taps away.</h2>
            <p>
              Real-time slots, no phone tag, and a queue you can actually see.
            </p>
          </div>
          <Link href="/booking" className="btn btn-primary">
            Book a visit
          </Link>
        </div>
      </section>

      <section className="section container">
        <div className="section-head">
          <div>
            <h2>Quick health tips</h2>
            <p>Hover a card to flip it and see the tip.</p>
          </div>
        </div>
        <div className="tips-slider">
          <div className="tips-track">
            {[...healthTips, ...healthTips].map((t, i) => {
              const TipIcon = t.icon;
              return (
                <div className="flip-card" key={t.title + "-" + i}>
                  <div className="flip-card-inner">
                    <div className="flip-card-front">
                      <div className="flip-card-icon">
                        <TipIcon size={26} />
                      </div>
                      <div className="flip-card-title">{t.title}</div>
                    </div>
                    <div className="flip-card-back">
                      <p>{t.tip}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
