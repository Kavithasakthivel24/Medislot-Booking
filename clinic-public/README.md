# clinic-public (Next.js)

Patient-facing site for Opscare — migrated from the Vite/React app to Next.js
(App Router) as the first half of splitting the project into a public site
and a staff portal (`clinic-staff`, coming next).

## Setup

```
npm install
cp .env.local.example .env.local
npm run dev
```

Runs on http://localhost:3000. Your Express backend should be running on
port 5000 (unchanged) — `next.config.js` proxies `/api/*` to it in dev, same
job the old `vite.config.js` proxy did.

## What changed from the Vite app

- **Routing:** `react-router-dom` → Next.js App Router. Each page now lives at
  `app/<route>/page.jsx` instead of being listed in `App.jsx`. `Link to=`
  became `Link href=` (from `next/link`), `useNavigate()` became `useRouter()`
  (from `next/navigation`), `useParams`/`useSearchParams` now come from
  `next/navigation` instead of `react-router-dom` — same API, so page logic
  didn't need to change.
- **Env vars:** `import.meta.env.VITE_API_URL` → `process.env.NEXT_PUBLIC_API_URL`.
- **Images:** local imports (`import logo from '../assets/logo.png'`) →
  static files under `public/assets/`, referenced as plain string paths
  (`/assets/logo.png`). Simpler than wiring up `next/image` for a straight
  port, and behaves identically to the old `<img src={...}>` usage.
- **Doctor & Nurse dashboards removed.** They now belong in `clinic-staff`
  since patients never see them. `QueueContext` went with them — it's staff-only
  and public pages never called it.
- **`/register` is patient-only now.** Doctor/nurse signup — which used to
  double as creating a public doctor profile — moves to `clinic-staff`. The
  role dropdown is gone; every signup here is a patient.
- **`/dashboard` simplified.** It no longer has the old `Navigate to="/doctor"`
  / `Navigate to="/nurse"` redirect logic (that was subtly broken — it ran
  *before* the component's other hooks, an inconsistent-hook-count bug).
  If a staff account signs in here, the page now just shows a "you're signed
  in as staff" card linking to the staff portal (`NEXT_PUBLIC_STAFF_URL`).

## Still shared with clinic-staff

Same Express + MongoDB backend, same `/api/*` endpoints. When a doctor
updates their profile from the staff app, it's the same `Doctor` document
this app reads from — no syncing needed.
