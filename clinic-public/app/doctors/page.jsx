'use client';
 
import { useEffect, useMemo, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { departments } from '../../data/doctors'
import { fetchDoctors } from '../../api/doctors'
import DoctorCard from '../../components/DoctorCard'
import useInView from '../../components/useInView'
import StickyCTA from '../../components/StickyCTA'
 
function DoctorsContent() {
  const searchParams = useSearchParams()
  const deptParam = searchParams.get('department')
  const [query, setQuery] = useState('')
  const [dept, setDept] = useState(deptParam && departments.includes(deptParam) ? deptParam : 'All')
  const [doctors, setDoctors] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
 
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    fetchDoctors({ department: dept, search: query })
      .then((data) => {
        if (!cancelled) setDoctors(data)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Could not load doctors right now.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [dept, query])
 
  const filtered = useMemo(() => doctors, [doctors])
 
  const [gridRef, gridInView] = useInView({ threshold: 0.1 })
  const [entranceDone, setEntranceDone] = useState(false)
  const [jsReady, setJsReady] = useState(false)
  const [headRef, headInView] = useInView({ threshold: 0, once: false })
 
  useEffect(() => {
    setJsReady(true)
  }, [])
 
  useEffect(() => {
    setEntranceDone(false)
    if (!gridInView) return
    const totalMs = (Math.min(filtered.length, 6) - 1) * 70 + 500 + 50
    const timer = setTimeout(() => setEntranceDone(true), totalMs)
    return () => clearTimeout(timer)
  }, [gridInView, filtered.length])
 
  return (
    <div className="container">
      <div className="page-head" ref={headRef}>
        <h1>Find a doctor</h1>
        <p>Filter by specialisation or search by name to see live availability.</p>
      </div>
 
      <input
        className="search-input"
        placeholder="Search doctors or specialisations..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
 
      <div className="filters">
        {departments.map((d) => (
          <button key={d} className={`filter-chip ${dept === d ? 'active' : ''}`} onClick={() => setDept(d)}>
            {d}
          </button>
        ))}
      </div>
 
      {loading ? (
        <p className="muted loading-text" style={{ marginTop: 24 }}>Loading doctors…</p>
      ) : error ? (
        <div className="empty-state">
          <h3>Couldn't load doctors</h3>
          <p className="muted">{error}</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <h3>No doctors match that search</h3>
          <p className="muted">Try a different name or clear the filter.</p>
        </div>
      ) : (
        <div
          className={`doctor-grid reveal-group ${jsReady ? 'js-ready' : ''} ${gridInView ? 'in-view' : ''} ${entranceDone ? 'entrance-done' : ''}`}
          style={{ marginBottom: 56 }}
          ref={gridRef}
        >
          {filtered.map((d, i) => (
            <DoctorCard
              doctor={d}
              key={d.id}
              className="reveal-item"
              style={{ '--reveal-delay': `${Math.min(i, 5) * 70}ms` }}
            />
          ))}
        </div>
      )}
 
      <StickyCTA show={!headInView} href="/booking" label="Book a visit" />
    </div>
  )
}
 
export default function Doctors() {
  return (
    <Suspense fallback={<div className="container">Loading…</div>}>
      <DoctorsContent />
    </Suspense>
  )
}
 