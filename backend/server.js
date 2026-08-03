// Must run before anything else touches Date. Every "what day is it" /
// "start of today" calculation in this app (dayRange() in
// appointmentController.js, the queue's no-show sweep in queueTime.js,
// getStats() in adminController.js) uses the local Date methods and assumes
// the clinic's own timezone. That's harmless on a dev machine already set
// to IST, but most hosts (Render, Railway, Vercel, etc.) default their
// containers to UTC — which would silently shift every day boundary by
// 5.5 hours once deployed. Set this explicitly instead of relying on
// whatever the host happens to be configured with. Override via a TZ env
// var if this clinic ever isn't IST.
process.env.TZ = process.env.TZ || "Asia/Kolkata";

import dotenv from "dotenv";
dotenv.config();

import app from "./app.js";
import { connectDB } from "./config/db.js";

const PORT = process.env.PORT || 2501;

async function start() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Opscare API running on http://localhost:${PORT}`);
  });
}

start();
