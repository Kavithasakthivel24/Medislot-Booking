# Guest phone lookup — OTP verification

## What changed
The "look up a guest booking" card on the patient dashboard used to accept
any phone number and return that number's full appointment history — no
proof you actually owned it. Booking-code lookup is unaffected (a code acts
as a ticket already handed to that specific patient); phone-based lookup now
requires verifying a texted 6-digit code first.

## New files (backend)
- `backend/models/OtpCode.js` — stores a hashed, salted, short-lived OTP per phone number
- `backend/utils/otp.js` — generates the code, hashes/compares it
- `backend/utils/sms.js` — sends it (console-log in dev, Twilio scaffold for production)

## Modified files
- `backend/controllers/appointmentController.js` — `lookupAppointments` is now
  code-only; added `requestLookupOtp`, `verifyLookupOtp`, `getVerifiedLookup`
- `backend/middleware/auth.js` — added `requireLookupToken`
- `backend/routes/appointmentRoutes.js` — wired up the 3 new routes
- `backend/.env.example` — documents the new `SMS_PROVIDER` / `TWILIO_*` / `OTP_EXPIRY_MINUTES` vars
- `backend/README.md` — API table + notes updated
- `clinic-public/api/client.js` — `apiRequest` accepts an explicit token override
- `clinic-public/api/appointments.js` — split `lookupAppointments` into
  `lookupByCode` / `requestLookupOtp` / `verifyLookupOtp` / `fetchVerifiedLookup`
- `clinic-public/app/dashboard/page.jsx` — guest lookup card now has a
  two-step phone flow (send code → verify code)

## How it works
1. `POST /api/appointments/lookup/request-otp { phone }` — if that phone has
   a booking, texts a 6-digit code (5 min expiry, max 3 sends per 10 min, 30s
   between sends). The response is identical whether or not the phone
   matched anything, so the endpoint itself can't be used to check which
   numbers belong to patients.
2. `POST /api/appointments/lookup/verify-otp { phone, code }` — max 5 wrong
   guesses per code. On success, returns the appointments plus a 30-minute
   `lookupToken`.
3. `GET /api/appointments/lookup/verified` (header `Authorization: Bearer
   <lookupToken>`) — lets the dashboard's existing 8-second background poll
   keep refreshing without asking for a new code every time.

Tested: all backend files pass `node --check` and import cleanly as a full
Express app (`app.js`); the OTP generate/hash/compare primitives were
unit-tested standalone; `dashboard/page.jsx` was transformed cleanly with
esbuild to confirm valid JSX. Not tested: an actual SMS send (needs a live
provider account) and a live MongoDB round trip (needs a running Mongo
instance) — logic was reviewed carefully by hand for both.

## Before this works for real
- `backend/.env` still has the placeholder `JWT_SECRET` from `.env.example`
  — fix that regardless of this change.
- OTPs currently log to the server console (`SMS_PROVIDER=console`, the
  default) — nothing texts out until you set `SMS_PROVIDER` to a real
  provider. Two are scaffolded in `backend/utils/sms.js`:
  - `SMS_PROVIDER=twilio` — add the three `TWILIO_*` vars and
    `npm install twilio`. A Twilio trial account can only send to phone
    numbers you've manually verified in the Twilio console, and
    production-grade delivery to Indian numbers generally needs
    TRAI/DLT sender-ID + template registration.
  - `SMS_PROVIDER=msg91` — add `MSG91_AUTH_KEY` / `MSG91_TEMPLATE_ID` (and
    `MSG91_OTP_VAR_NAME` if your template's variable isn't named `OTP`) from
    an MSG91 account. Sends via MSG91's Flow API (`POST
    /api/v5/flow`), which is a plain `fetch` call — no extra npm dependency.
    The template referenced by `MSG91_TEMPLATE_ID` still needs to be a
    DLT-registered transactional/OTP template for reliable delivery to
    Indian numbers; MSG91's dashboard walks through that registration.
  Any other provider works too; only `backend/utils/sms.js` needs to change.
- No new npm dependencies were added by the base OTP patch — `npm install`
  in `backend/` as usual. (MSG91 uses the runtime's built-in `fetch`, so
  turning it on doesn't add one either; Twilio does, only if you switch to it.)

## Known related gap, not fixed here
`GET /api/appointments/lookup?code=` (booking-code lookup) has no rate
limiting — codes are 4 digits (`MC-1000`–`MC-9999`, ~9,000 combinations), so
it's brute-forceable by script. Left it alone since it wasn't the reported
issue, but it's worth the same kind of throttle if you want to close it too.
