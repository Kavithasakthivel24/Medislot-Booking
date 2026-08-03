'use client';

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "../../context/AuthContext";

// Doctor/nurse/receptionist/admin signup now lives in the clinic-staff app instead —
// this site only ever creates patient accounts, since that's the only account type
// that needs a presence on the public site.
export default function Register() {
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  const router = useRouter();
  const { register } = useAuth();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const isEmail = identifier.includes("@");
      await register({
        name,
        email: isEmail ? identifier : undefined,
        phone: isEmail ? undefined : identifier,
        password,
        role: "patient",
      });
      // Registration succeeded — send them to login instead of logging in automatically
      router.push("/login");
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
      setShakeKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="container narrow"
      style={{ paddingTop: 56, paddingBottom: 56 }}
    >
      <div className="card">
        <h2 style={{ fontSize: 22, marginBottom: 6 }}>
          Create your Opscare account
        </h2>
        <p className="muted" style={{ marginBottom: 20 }}>
          Sign up to manage your appointments in one place.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full name</label>
            <input
              key={`name-${shakeKey}`}
              className={error ? "field-invalid" : ""}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              required
            />
          </div>
          <div className="form-group">
            <label>Email or phone</label>
            <input
              key={`identifier-${shakeKey}`}
              className={error ? "field-invalid" : ""}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="you@email.com"
              required
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              key={`password-${shakeKey}`}
              className={error ? "field-invalid" : ""}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              minLength={6}
              required
            />
          </div>

          {error && (
            <p
              key={error}
              className="alert-enter"
              style={{
                color: "var(--danger, #d33)",
                marginBottom: 12,
                fontSize: 14,
              }}
            >
              {error}
            </p>
          )}
          <button
            className="btn btn-primary btn-full"
            type="submit"
            disabled={submitting}
          >
            {submitting ? "Please wait…" : "Create account"}
          </button>
        </form>

        <p className="muted center" style={{ marginTop: 16 }}>
          Already have an account?{" "}
          <Link href="/login" className="link-underline" style={{ color: "var(--danger, rgb(235, 13, 13))" }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
