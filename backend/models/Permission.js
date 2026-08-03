import mongoose from "mongoose";

// One document per (role, resource) pair. Admin isn't stored here — it always
// has full access, enforced in code, not data, so an admin can never lock
// themselves out by misconfiguring this table.
const permissionSchema = new mongoose.Schema({
  role: {
    type: String,
    required: true,
    enum: ["doctor", "nurse", "receptionist"],
  },
  resource: {
    type: String,
    required: true,
    enum: ["patients", "appointments", "doctors", "queue", "reports"],
  },
  level: {
    type: String,
    required: true,
    enum: ["none", "view", "edit"],
    default: "none",
  },
});

permissionSchema.index({ role: 1, resource: 1 }, { unique: true });

export default mongoose.model("Permission", permissionSchema);
