const express = require("express");
const router = express.Router();
const Enrollment = require("../models/Enrollment");

// 1. Route to save student registration (Called by CourseRegistration.jsx)
router.post("/enroll", async (req, res) => {
  try {
    const newEnrollment = new Enrollment(req.body);
    await newEnrollment.save();
    res.status(201).json({ message: "Student enrolled successfully!" });
  } catch (error) {
    res.status(500).json({ message: "Error saving enrollment", error });
  }
});

// 2. Route to get all students (Called by TeacherDashboard.jsx)
router.get("/all-students", async (req, res) => {
  try {
    const students = await Enrollment.find().sort({ enrolledAt: -1 });
    res.status(200).json(students);
  } catch (error) {
    res.status(500).json({ message: "Error fetching students", error });
  }
});

module.exports = router;