import { Router } from "express";
import {
  getDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
} from "../controllers/doctorController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();

router.get("/", getDoctors);
router.get("/:id", getDoctorById);
router.post("/", protect, authorize("admin"), createDoctor);
// authorize() just checks the role is doctor/admin; the ownership check (a
// doctor can only edit their own profile) happens inside updateDoctor itself.
router.put("/:id", protect, authorize("doctor", "admin"), updateDoctor);

export default router;
