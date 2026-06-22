const router = require("express").Router();
const subjectController = require("../controllers/subjectController");

// GET /api/subjects/:semester/:section
router.get("/:semester/:section", subjectController.getSubjects);

// POST /api/subjects/:semester/:section
router.post("/:semester/:section", subjectController.addSubject);

// DELETE /api/subjects/:semester/:section/:subject
router.delete("/:semester/:section/:subject", subjectController.deleteSubject);

// GET /api/subjects/:semester/:section/:subject/students
router.get(
  "/:semester/:section/:subject/students",
  subjectController.getStudents
);

// POST /api/subjects/:semester/:section/:subject/students
router.post(
  "/:semester/:section/:subject/students",
  subjectController.setStudents
);

module.exports = router;

