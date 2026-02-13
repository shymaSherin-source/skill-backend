const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");

// 1. Import Routes
const authRoutes = require("./routes/auth");
const enrollmentRoutes = require("./routes/enrollment");

const app = express();

// 2. Middleware
app.use(cors());
app.use(express.json());

// Serve static video files
app.use("/public/videos", express.static(path.join(__dirname, "public/videos")));

// 3. Database Connection
mongoose.connect("mongodb://127.0.0.1:27017/skillforge")
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch(err => console.error("❌ Could not connect to MongoDB", err));

// --- 4. Schemas & Models ---

const courseSchema = new mongoose.Schema({
  title: { type: String, required: true },
  category: String,
  level: String,
  price: { type: Number, default: 0 },
  type: { type: String }, 
  image: String,     
  videoUrl: { type: String, required: true }, 
  description: String,
  // CRITICAL: Define the quiz structure here
  quiz: [{
    question: { type: String, required: true },
    options: [{ type: String, required: true }],
    correctAnswer: { type: String, required: true }
  }],
  createdAt: { type: Date, default: Date.now }
});
const Course = mongoose.model("Course", courseSchema);

const AIQuery = mongoose.model("AIQuery", new mongoose.Schema({
  studentEmail: String,
  queryText: String,
  aiResponse: String,
  timestamp: { type: Date, default: Date.now }
}));

const QuizResult = mongoose.model("QuizResult", new mongoose.Schema({
  studentEmail: String,
  courseName: String,
  score: Number,
  totalQuestions: Number,
  completedAt: { type: Date, default: Date.now }
}));

const Contact = mongoose.model("Contact", new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  subject: String,
  message: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
}));

// --- 5. Course API Endpoints ---

// GET all courses
app.get("/api/courses", async (req, res) => {
  try {
    const courses = await Course.find().sort({ createdAt: -1 });
    res.json(courses);
  } catch (err) {
    res.status(500).json({ message: "Error fetching courses" });
  }
});

// GET single course (Used by VideoPlayer and QuizPage)
app.get("/api/course/:id", async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ message: "Course not found" });
    res.json(course);
  } catch (err) {
    res.status(500).json({ message: "Invalid ID format" });
  }
});

// POST a new course
app.post("/api/add-course", async (req, res) => {
  try {
    const courseData = { 
        ...req.body, 
        type: Number(req.body.price) > 0 ? "Paid" : "Free" 
    };
    const newCourse = new Course(courseData);
    await newCourse.save();
    res.status(201).json({ message: "Course created successfully" });
  } catch (err) {
    console.error(err);
    res.status(400).json({ message: "Error creating course" });
  }
});

// PUT (Update) existing course
app.put("/api/course/:id", async (req, res) => {
  try {
    const { title, category, level, price, image, videoUrl, quiz, description } = req.body;
    
    const updateData = {
      title,
      category,
      level,
      price: Number(price),
      type: Number(price) > 0 ? "Paid" : "Free",
      image,
      videoUrl,
      quiz, // Important: updates the quiz array
      description
    };

    const updatedCourse = await Course.findByIdAndUpdate(
      req.params.id, 
      updateData, 
      { new: true, runValidators: true }
    );

    if (!updatedCourse) return res.status(404).json({ message: "Course not found" });
    res.json({ message: "Course updated successfully", updatedCourse });
  } catch (err) {
    console.error("Update Error:", err);
    res.status(400).json({ message: "Error updating course" });
  }
});

// DELETE course
app.delete("/api/course/:id", async (req, res) => {
  try {
    const deletedCourse = await Course.findByIdAndDelete(req.params.id);
    if (!deletedCourse) return res.status(404).json({ message: "Course not found" });
    res.json({ message: "Course deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting course" });
  }
});

// --- 6. AI Workflow & Dashboard API ---

app.get("/api/student-dashboard/:email", async (req, res) => {
  try {
    const { email } = req.params;
    const Enrollment = mongoose.model("Enrollment");
    const [enrollments, queries, quizzes] = await Promise.all([
      Enrollment.find({ email }),
      AIQuery.countDocuments({ studentEmail: email }),
      QuizResult.find({ studentEmail: email })
    ]);
    
    const avgScore = quizzes.length > 0 
      ? (quizzes.reduce((acc, curr) => acc + curr.score, 0) / quizzes.length).toFixed(1) 
      : 0;

    res.json({
      courses: enrollments.map(enrol => ({
        id: enrol._id,
        courseName: enrol.program,
        progress: enrol.progress || 85,
      })),
      stats: {
        totalQueries: queries,
        avgQuizScore: `${avgScore}%`,
        coursesCount: enrollments.length
      }
    });
  } catch (err) {
    res.status(500).json({ message: "Error fetching dashboard data" });
  }
});

app.post("/api/ai-query", async (req, res) => {
  try {
    const newQuery = new AIQuery(req.body);
    await newQuery.save();
    res.status(201).json({ message: "Query stored" });
  } catch (err) {
    res.status(500).json({ message: "Error saving query" });
  }
});

app.post("/api/submit-quiz", async (req, res) => {
  try {
    const result = new QuizResult(req.body);
    await result.save();
    res.status(201).json({ message: "Performance data saved" });
  } catch (err) {
    res.status(500).json({ message: "Error saving quiz" });
  }
});

// --- 7. Recommendations ---
app.get("/api/recommendations/:email", async (req, res) => {
  try {
    const { email } = req.params;
    const Enrollment = mongoose.model("Enrollment");
    const userEnrollments = await Enrollment.find({ email });
    const enrolledTitles = userEnrollments.map(e => e.program);
    const recommendations = await Course.find({ title: { $nin: enrolledTitles } }).limit(3);
    res.json(recommendations);
  } catch (err) {
    res.status(500).json({ message: "Error fetching recommendations" });
  }
});

// --- 8. Contact & Routes ---
app.post("/api/contact", async (req, res) => {
  try {
    const newContact = new Contact(req.body);
    await newContact.save();
    res.status(201).json({ message: "Message sent!" });
  } catch (err) {
    res.status(500).json({ message: "Error saving contact" });
  }
});

app.use("/api", authRoutes);       
app.use("/api", enrollmentRoutes); 

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send({ message: "Critical Server Error" });
});

const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));