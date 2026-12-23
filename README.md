# Opscare

Opscare is a clinic appointment and patient-flow system. It provides a public website for patients and a separate staff portal for front-desk, nursing, doctor, and administrative work. An Express API and MongoDB database keep bookings, queue entries, user accounts, and clinic records in sync.

## Features

### Patient

- Browse doctors, departments, profiles, fees, and available time slots.
- Use the symptom checker to get a department suggestion and find matching doctors.
- Register or sign in to manage appointments.
- Book an appointment with a doctor, date, and available time slot; account creation is not required.
- Look up a guest booking with a booking code.
- Request and verify a phone OTP before managing a guest booking.
- View appointment status, cancel or reschedule an appointment, and rebook a cancelled one.
- Send a message through the contact form.
- View clinic information, services, emergency guidance, and contact details.

### Receptionist

- View appointments for a selected date.
- Check in booked patients and add walk-in patients to the queue.
- Cancel or reschedule appointments.
- Rebook cancelled appointments.
- Mark walk-in patients as urgent and view queue counts.

### Nurse

- View the live patient queue and appointments.
- Start a vitals entry and save blood pressure, temperature, pulse, and weight.
- Move ready patients to the doctor.
- Confirm or dismiss self-reported urgent status.
- View appointments with the doctor and selected date.

### Doctor

- View the live queue, waiting patients, and completed consultations.
- View and complete appointments assigned to the doctor.
- Complete queue consultations.
- Edit the linked public profile: department, qualification, experience, fee, bio, and available slots.

### Admin

- View clinic-wide staff counts and operational statistics.
- View patients and appointment totals for a selected date or time period.
- Create, edit, activate, deactivate, or delete staff accounts.
- Create linked public doctor profiles for doctor accounts.
- Change role permissions for patients, appointments, doctors, queue, and reports.
- Review recent activity, failed logins, server errors, and activity logs.

## Technologies Used

- **Frontend:** Next.js, React, JavaScript, Framer Motion, Lucide React
- **Backend:** Node.js, Express
- **Database:** MongoDB with Mongoose
- **Authentication:** JSON Web Tokens and bcrypt password hashing
- **Security and middleware:** CORS, Helmet, Express Rate Limit, Morgan
- **Optional SMS:** Twilio or MSG91 support for OTP and booking confirmation messages
- **Development:** Nodemon and Concurrently

## Application Architecture

```text
+--------------------------+       +--------------------------+
| clinic-public :2500      |       | clinic-staff :2505       |
| Patient Next.js site     |       | Staff Next.js portal     |
| patients and guests      |       | receptionist/nurse/doctor|
|                          |       | admin                    |
+------------+-------------+       +-------------+------------+
             |                                   |
             +---------------+-------------------+
                             |
                       /api proxy
                             |
                   +---------v---------+
                   | backend :2501    |
                   | Express REST API |
                   +---------+---------+
                             |
                        Mongoose
                             |
                   +---------v---------+
                   | MongoDB          |
                   | Opscare data     |
                   +------------------+
```

The two Next.js applications proxy `/api/*` requests to the Express server during local development. In production, each frontend can use `NEXT_PUBLIC_API_URL` to call the deployed backend directly.

## Setup and Installation

### Requirements

- Node.js and npm
- MongoDB running locally, or a MongoDB connection URI

### 1. Install dependencies

From the repository root:

```bash
npm install
npm run install:all
```

`npm install` adds the workspace runner dependencies. `npm run install:all` installs dependencies in `backend`, `clinic-public`, and `clinic-staff`.

### 2. Configure the backend

Copy the backend example environment file:

```bash
cp backend/.env.example backend/.env
```

Set at least `MONGO_URI` and `JWT_SECRET` in `backend/.env`. Use a local MongoDB URI such as `mongodb://127.0.0.1:27017/opscare`, or your own MongoDB connection URI. Replace the example JWT secret with a strong, private value.

SMS delivery is optional. The default configuration can print OTP codes in the backend console. SMS provider credentials are only needed if SMS delivery is enabled.

### 3. Configure frontend environment files if needed

Development ports and API proxy destinations are already configured in the Next.js config files. The example frontend environment files can be copied only when custom production URLs or clinic contact details are needed:

```bash
cp clinic-public/.env.local.example clinic-public/.env.local
cp clinic-staff/.env.local.example clinic-staff/.env.local
```

Set `NEXT_PUBLIC_API_URL` to the public backend URL only in a production deployment. Set the staff/public cross-link variables to the correct public URLs.

### 4. Seed the database

With MongoDB running:

```bash
npm run seed
```

The seed command starts with the backend package and creates the initial clinic data. It may include demo accounts; do not use demo credentials in production.

## How to Run the Application

Run all three services from the repository root:

```bash
npm run dev
```

The services will be available at:

- Public patient site: `http://localhost:2500`
- Staff portal: `http://localhost:2505`
- Backend API: `http://localhost:2501`
- Backend health check: `http://localhost:2501/api/health`

To run a service separately:

```bash
npm --prefix backend run dev
npm --prefix clinic-public run dev
npm --prefix clinic-staff run dev
```

To build both frontend applications:

```bash
npm run build
```

To run the built frontend and backend applications:

```bash
npm start
```

## Screenshots

Place application screenshots in the `/screenshots` folder.

### Patient site

![Opscare patient home page](screenshots/patient-home.png)

![Opscare appointment booking](screenshots/patient-booking.png)

![Opscare patient appointments](screenshots/patient-dashboard.png)

### Staff portal

![Opscare receptionist dashboard](screenshots/receptionist-dashboard.png)

![Opscare nurse queue](screenshots/nurse-dashboard.png)

![Opscare doctor dashboard](screenshots/doctor-dashboard.png)

![Opscare admin panel](screenshots/admin-dashboard.png)
