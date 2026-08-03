import { Router } from "express";
import {
  getQueue,
  getQueueHistory,
  addToQueue,
  startVitals,
  saveVitals,
  sendToDoctor,
  completeConsultation,
  confirmUrgency,
  dismissUrgency,
} from "../controllers/queueController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();

router.get("/", protect, authorize("nurse", "doctor", "receptionist", "admin"), getQueue);
router.get("/history", protect, authorize("nurse", "doctor", "receptionist", "admin"), getQueueHistory);
router.post("/", protect, authorize("nurse", "receptionist", "admin"), addToQueue);
router.patch("/:id/start-vitals", protect, authorize("nurse"), startVitals);
router.patch("/:id/vitals", protect, authorize("nurse"), saveVitals);
router.patch("/:id/send-to-doctor", protect, authorize("nurse"), sendToDoctor);
router.patch("/:id/complete", protect, authorize("doctor"), completeConsultation);
router.patch("/:id/confirm-urgency", protect, authorize("nurse"), confirmUrgency);
router.patch("/:id/dismiss-urgency", protect, authorize("nurse"), dismissUrgency);

export default router;
