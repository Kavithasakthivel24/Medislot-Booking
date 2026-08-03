'use client';

import Link from 'next/link';
import RevealNextImage from './RevealNextImage';

export default function DoctorCard({ doctor, className = '', style }) {
  return (
    <div className={`doctor-card ${className}`.trim()} style={style}>
      <div className="doctor-top">
        {doctor.photo ? (
          <RevealNextImage
            className="doctor-avatar-photo"
            src={doctor.photo}
            alt={doctor.name}
            width={56}
            height={56}
            onError={(e) => {
              e.currentTarget.style.display = "none";
              e.currentTarget.nextSibling.style.display = "flex";
            }}
          />
        ) : null}
        <div className="doctor-avatar" style={{ display: doctor.photo ? "none" : "flex" }}>
          {doctor.initials}
        </div>
        <div>
          <div className="doctor-name">{doctor.name}</div>
          <div className="doctor-dept">{doctor.department}</div>
        </div>
      </div>
      <div className="doctor-meta">
        <span>{doctor.experience} yrs exp</span>
      </div>
      <p className="doctor-bio">{doctor.bio}</p>
      {(!doctor.available || doctor.available.length === 0) && (
        <p className="muted" style={{ fontSize: 13, marginTop: -4, marginBottom: 8 }}>
          No slots available right now
        </p>
      )}
      <div className="doctor-foot">
        <Link href={`/doctors/${doctor.id}`} className="btn btn-outline btn-full">
          View slots
        </Link>
      </div>
    </div>
  );
}
