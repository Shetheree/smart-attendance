const Attendance = require("../models/Attendance");

function toIsoDateString(value) {
  if (!value) return null;
  // Expecting YYYY-MM-DD from <input type="date" />
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function recomputeTotals(doc) {
  const total = doc.sessions.length;
  const attended = doc.sessions.reduce((acc, s) => acc + (s.present ? 1 : 0), 0);
  doc.totalClasses = total;
  doc.attendedClasses = attended;
}

exports.markAttendance = async (req, res) => {
  const { studentName, semester, section, subject, present, date } = req.body;
  const sec = section || "A";
  const subj = subject || "General";
  const isoDate = toIsoDateString(date) || toIsoDateString(new Date());

  if (!studentName || typeof semester === "undefined" || !subj) {
    return res
      .status(400)
      .json({ message: "studentName, semester and subject are required" });
  }

  let student = await Attendance.findOne({
    studentName,
    semester,
    section: sec,
    subject: subj,
  });
  if (!student)
    student = new Attendance({ studentName, semester, section: sec, subject: subj });

  // Upsert session for this date (so it becomes editable)
  const idx = student.sessions.findIndex(s => s.date === isoDate);
  if (idx >= 0) {
    student.sessions[idx].present = Boolean(present);
  } else {
    student.sessions.push({ date: isoDate, present: Boolean(present) });
  }

  recomputeTotals(student);

  await student.save();
  res.json(student);
};

exports.getSemesterAttendance = async (req, res) => {
  const { semester, section, subject } = req.params;
  const sec = section || "A";
  const subj = subject || "General";
  const data = await Attendance.find({
    semester: Number(semester),
    section: sec,
    subject: subj,
  });
  res.json(data);
};

exports.getAttendanceByDate = async (req, res) => {
  const { semester, section, subject, date } = req.params;
  const sec = section || "A";
  const subj = subject || "General";
  const isoDate = toIsoDateString(date);
  if (!isoDate) return res.status(400).json({ message: "Invalid date" });

  const rows = await Attendance.find({
    semester: Number(semester),
    section: sec,
    subject: subj,
  });
  const payload = rows.map(r => {
    const sess = r.sessions.find(s => s.date === isoDate);
    return {
      _id: r._id,
      studentName: r.studentName,
      present: sess ? Boolean(sess.present) : false,
    };
  });
  res.json({
    date: isoDate,
    semester: Number(semester),
    section: sec,
    subject: subj,
    students: payload,
  });
};

exports.getDatesForSemesterSection = async (req, res) => {
  const { semester, section, subject } = req.params;
  const sec = section || "A";
  const subj = subject || "General";
  const rows = await Attendance.find({
    semester: Number(semester),
    section: sec,
    subject: subj,
  });

  const set = new Set();
  for (const r of rows) {
    for (const s of r.sessions) set.add(s.date);
  }

  const dates = Array.from(set).sort().reverse();
  res.json({ semester: Number(semester), section: sec, subject: subj, dates });
};
