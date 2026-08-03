'use client';

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { fetchDoctorById } from '../../../api/doctors'
import useInView from '../../../components/useInView'
import StickyCTA from '../../../components/StickyCTA'

export default function DoctorDetail() {
  const { id } = useParams()
  const [doctor, setDoctor] = useState(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const [ctaRef, ctaInView] = useInView({ threshold: 0, once: false })

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetchDoctorById(id)
      .then((data) => {
        if (!cancelled) setDoctor(data)
      })
      .catch(() => {
        if (!cancelled) setDoctor(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  if (loading) {
    return (
      <div className="container page-head center">
        <p className="muted loading-text">Loading doctor…</p>
      </div>
    )
  }

  if (!doctor) {
    return (
      <div className="container page-head center">
        <h1>Doctor not found</h1>
        <Link href="/doctors" className="btn btn-primary" style={{ marginTop: 16 }}>Back to doctors</Link>
      </div>
    )
  }

  return (
    <div className="container">
      <div className="page-head">
        <Link href="/doctors" className="muted">← Back to doctors</Link>
      </div>
      <div className="detail-grid mount-fade-item">
        <div>
          <div className="detail-header">
            <div className="detail-avatar">{doctor.initials}</div>
            <div>
              <h1 style={{ fontSize: 26 }}>{doctor.name}</h1>
              <p style={{ color: 'var(--accent)', fontWeight: 600, fontSize: 14 }}>{doctor.department}</p>
            </div>
          </div>
          <p>{doctor.bio}</p>
          <div className="pill-row">
            <span className="pill">{doctor.qualification}</span>
            <span className="pill">{doctor.experience} yrs experience</span>
            <span className="pill">★ {doctor.rating} rating</span>
          </div>
          <div className="card" style={{ marginTop: 24 }}>
            <h3 style={{ fontSize: 15, marginBottom: 12 }}>Today's open slots</h3>
            {doctor.available && doctor.available.length > 0 ? (
              <div className="slot-grid">
                {doctor.available.map((s, i) => (
                  <div
                    key={s}
                    className="slot-btn mount-fade-item"
                    style={{ pointerEvents: 'none', '--mount-delay': `${Math.min(i, 5) * 60}ms` }}
                  >
                    {s}
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted">
                This doctor hasn't published any time slots yet. Please check back soon, or call the clinic to ask about availability.
              </p>
            )}
          </div>
        </div>

        <div className="side-card">
          <h3>Consultation fee</h3>
          <div className="fee-big">₹{doctor.fee}</div>
          <p className="muted" style={{ marginBottom: 18 }}>Pay at the clinic after your consult. No booking fee.</p>
          <button
            ref={ctaRef}
            className="btn btn-primary btn-full"
            disabled={!doctor.available || doctor.available.length === 0}
            onClick={() => router.push(`/booking?doctor=${doctor.id}`)}
          >
            {doctor.available && doctor.available.length > 0 ? 'Book an appointment' : 'No slots available yet'}
          </button>
        </div>
      </div>

      {doctor.available && doctor.available.length > 0 && (
        <StickyCTA
          show={!ctaInView}
          href={`/booking?doctor=${doctor.id}`}
          label={`Book ${doctor.name.replace('Dr. ', '')}`}
        />
      )}
    </div>
  )
}
