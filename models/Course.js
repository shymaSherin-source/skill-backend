// models/Course.js
const courseSchema = new mongoose.Schema({
  title: String,
  category: String,
  level: String,
  price: { type: Number, default: 0 },
  type: String, // "Free" or "Paid"
  image: String,
  videoUrl: String, // Store the YouTube link here
  enrolledStudents: { type: Number, default: 0 }
});

const Course = mongoose.model("Course", courseSchema);