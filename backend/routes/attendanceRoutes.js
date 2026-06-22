const router = require("express").Router();
const {
  markAttendance,
  getSemesterAttendance,
  getAttendanceByDate,
  getDatesForSemesterSection,
} = require("../controllers/attendanceController");

router.post("/mark", markAttendance);

// Date-wise attendance (editable)
router.get("/dates/:semester/:section/:subject", getDatesForSemesterSection);
router.get(
  "/date/:semester/:section/:subject/:date",
  getAttendanceByDate
);

// Totals for a subject
router.get("/:semester/:section/:subject", getSemesterAttendance);

// Backwards-compatible (returns General)
router.get("/:semester/:section", (req, res, next) => {
  req.params.subject = "General";
  return getSemesterAttendance(req, res, next);
});

module.exports = router;
