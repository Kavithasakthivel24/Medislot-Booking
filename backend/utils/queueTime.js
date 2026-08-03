// QueueEntry.time is stored as a display string (e.g. "11:00 AM") with no
// date, since it's just today's check-in time. This resolves it against
// today's date so it can be compared against Date.now() for expiry checks.
export function parseQueueTimeToday(timeStr) {
  const [time, meridiem] = timeStr.trim().split(" ");
  let [hours, minutes] = time.split(":").map(Number);
  if (meridiem?.toUpperCase() === "PM" && hours !== 12) hours += 12;
  if (meridiem?.toUpperCase() === "AM" && hours === 12) hours = 0;
  const d = new Date();
  d.setHours(hours, minutes, 0, 0);
  return d;
}
