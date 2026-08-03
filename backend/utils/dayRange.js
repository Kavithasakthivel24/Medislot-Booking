// Returns [start, end) UTC instants covering one calendar day, given either a
// "YYYY-MM-DD" string or a Date/ISO timestamp.
//
// This is deliberately based on UTC calendar components (getUTCFullYear /
// getUTCMonth / getUTCDate) rather than setHours(0,0,0,0), which resets to
// midnight in the *server's local timezone*. That distinction matters: a
// "YYYY-MM-DD" string always parses as UTC midnight, so if this helper used
// local-time midnight instead, the two would drift apart by the server's UTC
// offset (e.g. 5:30h on an IST machine) — which is exactly what caused
// appointments booked "today" to fall just outside the day range the doctor
// dashboard queried for "today". Keeping every date-range comparison in this
// app anchored to UTC calendar days avoids that class of bug entirely,
// regardless of what timezone the server happens to run in.
export function dayRange(dateInput) {
  const d = new Date(dateInput);
  const start = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  return { start, end };
}
