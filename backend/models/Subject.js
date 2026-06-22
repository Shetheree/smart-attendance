const mongoose = require("mongoose");

const subjectSchema = new mongoose.Schema(
  {
    semester: { type: Number, required: true },
    section: { type: String, default: "A" },
    subjectName: { type: String, required: true },
    // List of student names for this subject (used for attendance UI + Excel import)
    students: { type: [String], default: [] },
  },
  { timestamps: true }
);

subjectSchema.index({ semester: 1, section: 1, subjectName: 1 }, { unique: true });

module.exports = mongoose.model("Subject", subjectSchema);

