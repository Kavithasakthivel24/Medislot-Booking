import { Router } from "express";
import {
  listStaff,
  createStaff,
  updateStaff,
  deleteStaff,
  deactivateStaff,
  activateStaff,
} from "../controllers/staffController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();

// Every route here is admin-only — this is how doctor/nurse/receptionist/admin
// accounts get created and managed from the clinic-staff app.
router.use(protect, authorize("admin"));

router.get("/", listStaff);
router.post("/", createStaff);
router.patch("/:id", updateStaff);
router.delete("/:id", deleteStaff);
router.patch("/:id/deactivate", deactivateStaff);
router.patch("/:id/activate", activateStaff);

export default router;
