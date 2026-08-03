import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="container center entrance-pop" style={{ padding: '100px 20px' }}>
      <h1 style={{ fontSize: 40, marginBottom: 12 }}>Page not found</h1>
      <p className="muted" style={{ marginBottom: 24 }}>The page you're looking for doesn't exist.</p>
      <Link href="/" className="btn btn-primary">Back to home</Link>
    </div>
  )
}
