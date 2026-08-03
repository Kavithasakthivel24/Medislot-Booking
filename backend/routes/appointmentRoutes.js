import { Router } from "express";
import {
  createAppointment,
  getAllAppointments,
  getMyAppointments,
  lookupAppointments,
  requestLookupOtp,
  verifyLookupOtp,
  getVerifiedLookup,
  cancelAppointment,
  rescheduleAppointment,
  getAvailability,
} from "../controllers/appointmentController.js";
import { protect, authorize, attachUserIfPresent, requireLookupToken, protectOrLookup } from "../middleware/auth.js";

const router = Router();

router.post("/", attachUserIfPresent, createAppointment);
router.get("/", protect, authorize("doctor", "nurse", "receptionist", "admin"), getAllAppointments);
router.get("/me", protect, getMyAppointments);
// Booking-code lookup only now — phone-based lookup requires the OTP pair below.
router.get("/lookup", lookupAppointments);
router.post("/lookup/request-otp", requestLookupOtp);
router.post("/lookup/verify-otp", verifyLookupOtp);
router.get("/lookup/verified", requireLookupToken, getVerifiedLookup);
// Must come before any "/:id" style routes so "availability" isn't parsed as an id.
router.get("/availability", getAvailability);
// protectOrLookup (not plain protect): a signed-in patient has a normal user
// token, but a guest who only ever verified their phone via the OTP flow
// has a lookup token instead — both need to be able to cancel/reschedule
// their own appointment. See protectOrLookup's doc comment in middleware/auth.js.
router.patch("/:id/cancel", protectOrLookup, cancelAppointment);
router.patch("/:id/reschedule", protectOrLookup, rescheduleAppointment);

export default router;
