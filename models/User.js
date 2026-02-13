const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  username: { type: String, unique: true },
  email: { type: String, unique: true },
  password: String,
  role: String,
  // ✅ Quiz Marks Field
  quizMarks: { type: Number, default: 0 },
  // ✅ Add this field
  enrolledCourses: [
    {
      courseId: String,
      courseName: String,
      progress: { type: Number, default: 0 }
    }
  ]
});

module.exports = mongoose.model("User", userSchema);
