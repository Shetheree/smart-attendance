const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema(
  {
    date: { type: String, required: true }, // YYYY-MM-DD
    present: { type: Boolean, required: true },
  },
  { _id: false }
);

const attendanceSchema = new mongoose.Schema({
  studentName: String,
  semester: Number,
  section: { type: String, default: "A" },
  subject: { type: String, default: "General" },
  sessions: { type: [sessionSchema], default: [] },
  totalClasses: { type: Number, default: 0 },
  attendedClasses: { type: Number, default: 0 }
});

module.exports = mongoose.model("Attendance", attendanceSchema);
