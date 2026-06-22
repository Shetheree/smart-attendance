const Subject = require("../models/Subject");

function normalizeNameList(list) {
  if (!Array.isArray(list)) return [];
  const cleaned = list
    .map(s => (typeof s === "string" ? s.trim() : ""))
    .filter(Boolean);

  // Dedupe case-insensitively, preserve first casing
  const seen = new Set();
  const out = [];
  for (const name of cleaned) {
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(name);
  }
  return out;
}

exports.getSubjects = async (req, res) => {
  const { semester, section } = req.params;
  const sec = section || "A";
  const subjects = await Subject.find({ semester: Number(semester), section: sec }).select(
    "subjectName"
  );

  res.json(subjects.map(s => ({ _id: s._id, subjectName: s.subjectName })));
};

exports.addSubject = async (req, res) => {
  const { semester, section } = req.params;
  const sec = section || "A";
  const { subjectName } = req.body;

  if (!subjectName || typeof subjectName !== "string" || !subjectName.trim()) {
    return res.status(400).json({ message: "subjectName is required" });
  }

  const name = subjectName.trim();

  const existing = await Subject.findOne({
    semester: Number(semester),
    section: sec,
    subjectName: name,
  });

  if (existing) return res.status(400).json({ message: "Subject already exists" });

  const subject = await Subject.create({
    semester: Number(semester),
    section: sec,
    subjectName: name,
  });

  res.status(201).json({ _id: subject._id, subjectName: subject.subjectName });
};

exports.deleteSubject = async (req, res) => {
  const { semester, section, subject } = req.params;
  const sec = section || "A";
  const name = subject;

  await Subject.deleteOne({
    semester: Number(semester),
    section: sec,
    subjectName: name,
  });

  res.json({ message: "Subject deleted" });
};

exports.getStudents = async (req, res) => {
  const { semester, section, subject } = req.params;
  const sec = section || "A";
  const name = subject;

  const doc = await Subject.findOne({
    semester: Number(semester),
    section: sec,
    subjectName: name,
  });

  res.json({ students: doc?.students || [] });
};

exports.setStudents = async (req, res) => {
  const { semester, section, subject } = req.params;
  const sec = section || "A";
  const name = subject;

  const { students, mode } = req.body;
  const modeValue = mode || "replace"; // replace | merge
  const normalized = normalizeNameList(students);

  let doc = await Subject.findOne({
    semester: Number(semester),
    section: sec,
    subjectName: name,
  });

  if (!doc) {
    doc = new Subject({
      semester: Number(semester),
      section: sec,
      subjectName: name,
      students: [],
    });
  }

  if (modeValue === "merge") {
    const merged = normalizeNameList([...(doc.students || []), ...normalized]);
    doc.students = merged;
  } else {
    doc.students = normalized;
  }

  await doc.save();
  res.json({ students: doc.students });
};

