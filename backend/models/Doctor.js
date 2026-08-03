import mongoose from "mongoose";

const doctorSchema = new mongoose.Schema(
  {
    // Human-friendly slug id like 'd1' so the frontend keeps working with minimal changes.
    // Mongo's own _id is still available on every document as well.
    slug: { type: String, unique: true, sparse: true },
    photo: { type: String },
    name: { type: String, required: true, trim: true },
    department: {
      type: String,
      required: true,
      enum: [
        "General Medicine",
        "Cardiology",
        "Dermatology",
        "Pediatrics",
        "Orthopedics",
        "Dental",
      ],
    },
    qualification: { type: String, required: true },
    experience: { type: Number, required: true, min: 0 },
    rating: { type: Number, default: 4.5, min: 0, max: 5 },
    fee: { type: Number, required: true, min: 0 },
    bio: { type: String, default: "" },
    initials: { type: String, required: true },
    available: { type: [String], default: [] },
  },
  { timestamps: true }
);

doctorSchema.virtual("id").get(function () {
  return this.slug || this._id.toString();
});

doctorSchema.set("toJSON", { virtuals: true });
doctorSchema.set("toObject", { virtuals: true });

export default mongoose.model("Doctor", doctorSchema);
