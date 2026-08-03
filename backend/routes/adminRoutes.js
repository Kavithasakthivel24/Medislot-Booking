import { Router } from "express";
import { getStats, getPatientsList, getLogs, getPermissions, updatePermissions } from "../controllers/adminController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();

// Every route here is admin-only — backs the Overview, Activity & errors,
// and Roles & permissions tabs in the clinic-staff admin panel.
router.use(protect, authorize("admin"));

router.get("/stats", getStats);
router.get("/patients", getPatientsList);
router.get("/logs", getLogs);
router.get("/permissions", getPermissions);
router.put("/permissions", updatePermissions);

export default router;
