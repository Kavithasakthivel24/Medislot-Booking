# Opscare — Backend

Node.js + Express + MongoDB API for the Opscare clinic booking frontend.

## Setup

```bash
cd backend
npm install
cp .env.example .env   # then edit MONGO_URI / JWT_SECRET as needed
```

Make sure MongoDB is running (local `mongod`, or point `MONGO_URI` at an Atlas cluster).

Seed static reference/demo data — doctors, staff logins (admin/nurse/
receptionist/one doctor), role permissions, and up to 5 sample rows each for
appointments, queue entries, contact messages, OTP codes, and activity logs
(run once, or again any time; it's upsert-safe and never touches real data
you've created since):

```bash
npm run seed
```

This also creates your first admin login (`admin@opscare.com` /
`admin123` by default — override with `SEED_ADMIN_EMAIL` /
`SEED_ADMIN_PASSWORD` env vars). See `seed/seed.js` for the full list of
accounts it creates and their default passwords, and change them after
first login.

To remove everything this script created (and only what it created):

```bash
npm run seed:destroy
```

Start the API:

```bash
npm run dev      # nodemon, auto-restarts on changes
# or
npm start
```

By default the API runs on `http://localhost:5000`. In dev it's called via each
frontend's own proxy (`clinic-public` on :3000, `clinic-staff` on :3001), so
CORS doesn't come into play locally. `.env`'s `CLIENT_ORIGIN` / `STAFF_ORIGIN`
matter once you deploy, when the browser calls this API directly.

## Roles

Five roles now exist: `patient`, `doctor`, `nurse`, `receptionist`, `admin`.

- **`POST /api/auth/register`** is patient-only and public — it ignores any
  `role` sent in the body. (Previously this endpoint trusted a client-supplied
  role, which meant anyone could self-register as a doctor or nurse — closed now.)
- **`POST /api/staff`** (admin-only) is how doctor/nurse/receptionist/admin
  accounts get created. Creating a `doctor` account also creates their public
  `Doctor` profile in the same call.
- **`GET /api/staff`**, **`PATCH /api/staff/:id/deactivate`**,
  **`PATCH /api/staff/:id/activate`** — admin manages staff accounts.
  Deactivated accounts can't log in or use an existing token.
- **`PUT /api/doctors/:id`** — a doctor can only edit their own profile; admin
  can edit any.
- **`GET /api/appointments`** (new) — staff view of bookings. A doctor sees
  only their own; nurse/receptionist/admin see everyone's. Supports
  `?date=`, `?doctorId=`, `?status=` filters.
- **`GET /api/queue`** / **`POST /api/queue`** — now also open to
  `receptionist`/`admin` (front-desk check-in), alongside `nurse`. The
  clinical steps (vitals, send-to-doctor, complete) stay nurse/doctor-only.

**First-time setup** — `npm run seed` (above) already creates your first
admin login along with a nurse, receptionist, and one login per seeded
doctor. Log in as admin from `clinic-staff`, then use `POST /api/staff` (or
its UI) to create any additional real staff accounts.

## Project layout

```
backend/
  config/db.js            MongoDB connection
  models/                 Mongoose schemas: User, Doctor, Appointment, QueueEntry, ContactMessage
  controllers/             Route handlers
  routes/                  Express routers, mounted under /api/*
  middleware/auth.js        JWT verification + role guard (protect / authorize)
  middleware/errorHandler.js
  seed/seed.js               Seeds static data for every reference/demo collection (doctors, staff/patient logins, permissions, demo appointments/queue/contact messages)
  utils/generateToken.js
  app.js                    Express app (middleware + routes)
  server.js                 Entry point — connects to Mongo, then starts listening
```

## Auth & roles

Three roles: `patient`, `nurse`, `doctor`. Register/login return a JWT; send it as
`Authorization: Bearer <token>` on protected routes.

- Patients can book appointments (with or without an account) and view their own bookings.
- Nurses manage the front-desk queue: start vitals, save vitals, send patients to a doctor.
- Doctors mark consultations complete.

## API reference

| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create an account (`name`, `password`, `email` or `phone`, optional `role`) |
| POST | `/api/auth/login` | Public | Log in with `identifier` (email or phone) + `password` |
| GET | `/api/auth/me` | Private | Get the logged-in user |
| GET | `/api/doctors` | Public | List doctors, optional `?department=` and `?search=` |
| GET | `/api/doctors/:id` | Public | Get one doctor (accepts slug like `d1` or Mongo `_id`) |
| POST | `/api/doctors` | nurse/doctor | Create a doctor profile |
| PUT | `/api/doctors/:id` | nurse/doctor | Update a doctor profile |
| POST | `/api/appointments` | Public* | Book an appointment (also creates a queue entry) |
| GET | `/api/appointments/me` | Private | List the logged-in patient's appointments |
| GET | `/api/appointments/lookup` | Public | Guest lookup via `?code=` (booking code only — a bare phone number isn't proof you own it) |
| POST | `/api/appointments/lookup/request-otp` | Public | Text a 6-digit code to `phone`, if that number has a booking |
| POST | `/api/appointments/lookup/verify-otp` | Public | Check `phone` + `code`; returns the appointments plus a 30-min `lookupToken` |
| GET | `/api/appointments/lookup/verified` | `lookupToken` | Re-fetch the same guest's appointments without a new OTP |
| PATCH | `/api/appointments/:id/cancel` | Private | Cancel an appointment |
| GET | `/api/queue` | nurse/doctor | Full front-desk queue |
| POST | `/api/queue` | nurse | Add a walk-in patient directly |
| PATCH | `/api/queue/:id/start-vitals` | nurse | Move a patient into vitals |
| PATCH | `/api/queue/:id/vitals` | nurse | Save vitals (`bp`, `temp`, `pulse`, `weight`) |
| PATCH | `/api/queue/:id/send-to-doctor` | nurse | Mark ready → with the doctor |
| PATCH | `/api/queue/:id/complete` | doctor | Mark consultation complete |
| PATCH | `/api/queue/:id/confirm-urgency` | nurse | Confirm a self-reported urgent flag |
| PATCH | `/api/queue/:id/dismiss-urgency` | nurse | Dismiss a self-reported urgent flag |
| POST | `/api/contact` | Public | Save a contact-form message |

\* `/api/appointments` works for guests; if a valid token is sent, the booking is linked to that account automatically.

## Notes

- Passwords are hashed with bcrypt; never stored in plain text.
- Ticket codes (`MC-1234`) are generated server-side and guaranteed unique.
- CORS is restricted to `CLIENT_ORIGIN` from `.env`.
- Guest phone lookup requires a texted OTP (never stored in plain text, 5-minute
  expiry, 5 wrong guesses max, 3 sends per number per 10 minutes). `SMS_PROVIDER=console`
  (the default) logs the code to this terminal instead of texting it, so the
  whole flow works before you've set up an SMS account — see `.env.example`.
