const mongoose = require("mongoose");

const enrollmentSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  email: { type: String, required: true },
  regNo: { type: String, required: true },
  gender: { type: String, required: true },
  phone: { type: String, required: true },
  program: { type: String, required: true },
  enrolledAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Enrollment", enrollmentSchema);