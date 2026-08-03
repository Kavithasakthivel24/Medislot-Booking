'use client';

import Link from "next/link";
import { CLINIC_PHONE_DISPLAY, CLINIC_PHONE_TEL } from "../../lib/siteConfig";

const warningSigns = [
  "Chest pain or pressure, or difficulty breathing",
  "Sudden weakness, numbness, or trouble speaking",
  "Severe or uncontrolled bleeding",
  "Loss of consciousness or a serious head injury",
  "Severe allergic reaction (swelling, trouble breathing)",
];

export default function Emergency() {
  return (
    <div className="container" style={{ paddingBottom: 56 }}>
      <div className="page-head">
        <h1>Emergency & urgent care</h1>
        <p style={{ maxWidth: 560 }}>
          If something feels seriously wrong, don't wait for a routine slot.
          Here's how to get help fast.
        </p>
      </div>

      <div
        className="callout-card callout-card-emergency mount-fade-item"
        style={{ marginBottom: 32 }}
      >
        <span className="callout-icon">🚨</span>
        <h3>Call our emergency line now</h3>
        <p>Available 24/7 for ambulance dispatch and urgent guidance.</p>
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

      <div className="detail-grid detail-grid-equal">
        <div className="card">
          <h3 style={{ fontSize: 16, marginBottom: 14 }}>Find us fast</h3>
          <p className="muted" style={{ marginBottom: 16 }}>
            Second Floor, S.V Mini Hall, No:8, 2nd Main Rd, Duraisamy Nagar,
            Keelkattalai, Chennai, Tamil Nadu 600117
          </p>
          <div className="map-embed map-embed-sm">
            <iframe
              title="Clinic location map"
              src="https://maps.google.com/maps?q=12.9544653,80.1870376&z=16&output=embed"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <a
            className="btn btn-primary"
            style={{ marginTop: 16, padding: "10px 20px", minHeight: 40 }}
            href="https://maps.google.com/?cid=11389346787554169233"
            target="_blank"
            rel="noreferrer"
          >
            Get directions
          </a>
        </div>

        <div className="card">
          <h3 style={{ fontSize: 16, marginBottom: 14 }}>
            Call an ambulance or go to the ER if you notice:
          </h3>
          <ul
            style={{
              margin: 0,
              paddingLeft: 20,
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            {warningSigns.map((sign) => (
              <li key={sign} className="muted" style={{ fontSize: 14.5 }}>
                {sign}
              </li>
            ))}
          </ul>
          <p className="muted" style={{ marginTop: 18 }}>
            For anything less severe but still time-sensitive, use "Book an
            urgent visit" above and we'll prioritize your slot for today.
          </p>
        </div>
      </div>
    </div>
  );
}
