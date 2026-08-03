import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    // Login can be done with email OR phone, so keep both but only require one.
    email: { type: String, trim: true, lowercase: true, sparse: true, unique: true },
    phone: { type: String, trim: true, sparse: true, unique: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: {
      type: String,
      enum: ["patient", "nurse", "doctor", "receptionist", "admin"],
      default: "patient",
    },
    // Only set when role === 'doctor', links the login account to a Doctor profile/document
    doctorProfile: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor" },
    // Lets an admin deactivate a staff account (e.g. someone who left) without deleting
    // their history. Deactivated accounts can't log in or use an existing token.
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.pre("save", async function hashPassword(next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = function matchPassword(enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    phone: this.phone,
    role: this.role,
    doctorProfile: this.doctorProfile,
    isActive: this.isActive,
  };
};

export default mongoose.model("User", userSchema);
