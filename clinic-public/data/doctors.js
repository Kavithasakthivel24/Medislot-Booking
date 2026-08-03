// Static reference data that stays on the frontend — department names and the
// generic slot template are just UI constants, not something that needs a
// database round trip. Actual doctor records, availability, and the front-desk
// queue live in MongoDB and are served by the Node/Express API
// (see api/doctors.js), shared with the clinic-staff app.

export const departments = [
  'All',
  'General Medicine',
  'Cardiology',
  'Dermatology',
  'Pediatrics',
  'Orthopedics',
  'Dental',
]

export const allSlots = ['09:00 AM', '09:30 AM', '10:30 AM', '11:00 AM', '02:00 PM', '02:30 PM', '04:00 PM', '04:30 PM']
