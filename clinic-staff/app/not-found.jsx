import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container narrow entrance-pop" style={{ paddingTop: 80, paddingBottom: 80, textAlign: 'center' }}>
      <h1 style={{ fontSize: 22, marginBottom: 10 }}>Page not found</h1>
      <p className="muted" style={{ marginBottom: 20 }}>That page doesn't exist in the staff portal.</p>
      <Link href="/" className="btn btn-primary">Back to dashboard</Link>
    </div>
  );
}
