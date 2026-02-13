const express = require("express");
const User = require("../models/User");
const router = express.Router();


// ================== SIGNUP ==================
router.post("/signup", async (req, res) => {
  try {
    const { username, email, password, role } = req.body;

    const exists = await User.findOne({
      $or: [{ username }, { email }]
    });

    if (exists) {
      return res.status(400).json({
        message:
          exists.email === email
            ? "Email already registered. Login instead."
            : "Username already taken."
      });
    }

    await User.create({
      username,
      email,
      password,
      role,
      quizMarks: 0,
      enrolledCourses: []
    });

    res.status(201).json({ message: "Signup successful" });

  } catch (error) {
    res.status(500).json({ message: "Server error during signup" });
  }
});


// ================== LOGIN ==================
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email, password });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    res.json({
      message: "Login successful",
      role: user.role,
      username: user.username,
      email: user.email
    });

  } catch (error) {
    res.status(500).json({ message: "Server error during login" });
  }
});


// ================== STUDENT DASHBOARD ==================
router.get("/student-dashboard/:email", async (req, res) => {
  try {
    const { email } = req.params;

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      courses: user.enrolledCourses,
      stats: {
        quizMarks: user.quizMarks,
        coursesCount: user.enrolledCourses.length
      }
    });

  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});


// ================== ENROLL COURSE ==================
router.post("/enroll-course", async (req, res) => {
  try {
    const { email, courseId, courseName } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const alreadyEnrolled = user.enrolledCourses.find(
      c => c.courseId === courseId
    );

    if (alreadyEnrolled) {
      return res.json({ message: "Already enrolled" });
    }

    user.enrolledCourses.push({
      courseId,
      courseName,
      progress: 0
    });

    await user.save();

    res.json({ message: "Course enrolled successfully" });

  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});


// ================== UPDATE QUIZ MARKS ==================
router.post("/update-quiz-marks", async (req, res) => {
  try {
    const { email, marks } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.quizMarks = marks;
    await user.save();

    res.json({ message: "Quiz marks updated" });

  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});


module.exports = router;
