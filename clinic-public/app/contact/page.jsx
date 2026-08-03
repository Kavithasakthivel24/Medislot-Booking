'use client';

import { useState } from 'react'
import { sendContactMessage } from '../../api/contact'
import { CLINIC_PHONE_DISPLAY } from '../../lib/siteConfig'
import SuccessCheck from '../../components/SuccessCheck'

export default function Contact() {
  const [sent, setSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ name: '', email: '', message: '' })

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await sendContactMessage(form)
      setSent(true)
    } catch (err) {
      setError(err.message || 'Could not send your message. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="container" style={{ paddingBottom: 56 }}>
      <div className="page-head">
        <h1>Get in touch</h1>
        <p>Questions about a booking, insurance, or facilities — we usually reply within a day.</p>
      </div>

      <div className="detail-grid">
        <div className="card">
          {sent ? (
            <div className="empty-state">
              <div className="success-check-wrap">
                <SuccessCheck size={44} />
              </div>
              <h3>Message sent</h3>
              <p className="muted">Thanks for reaching out — our team will get back to you soon.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label>Name</label>
                  <input
                    placeholder="Your name"
                    required
                    value={form.name}
                    onChange={(e) => update('name', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    placeholder="you@email.com"
                    required
                    value={form.email}
                    onChange={(e) => update('email', e.target.value)}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Message</label>
                <textarea
                  rows={5}
                  placeholder="How can we help?"
                  required
                  value={form.message}
                  onChange={(e) => update('message', e.target.value)}
                />
              </div>
              {error && (
                <p key={error} className="alert-enter" style={{ color: 'var(--danger, #d33)', marginBottom: 12, fontSize: 14 }}>{error}</p>
              )}
              <button className="btn btn-primary" type="submit" disabled={submitting}>
                {submitting ? 'Sending…' : 'Send message'}
              </button>
            </form>
          )}
        </div>

        <div className="side-card">
          <h3>Clinic hours</h3>
          <p className="muted" style={{ marginBottom: 16 }}>Monday – Saturday, 8:00 AM – 8:00 PM</p>
          <h3>Address</h3>
          <p className="muted" style={{ marginBottom: 16 }}>
            Second Floor, S.V Mini Hall, No:8, 2nd Main Rd, Duraisamy Nagar,
            Keelkattalai, Chennai, Tamil Nadu 600117
          </p>
          <h3>Phone</h3>
          <p className="muted" style={{ marginBottom: 16 }}>{CLINIC_PHONE_DISPLAY}</p>

          <div className="map-embed map-embed-sm">
            <iframe
              title="Clinic location map"
              src="https://maps.google.com/maps?q=12.9544653,80.1870376&z=16&output=embed"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <a
            className="map-directions-link"
            href="https://maps.google.com/?cid=11389346787554169233"
            target="_blank"
            rel="noreferrer"
          >
            Get directions →
          </a>
        </div>
      </div>
    </div>
  )
}
