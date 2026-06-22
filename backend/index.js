const express = require("express");
const cors = require("cors");
require("dotenv").config();
const connectDB = require("./db");

const app = express();
app.use(cors());
app.use(express.json());

connectDB();

app.get("/", (req, res) => res.send("Attendance API running"));

// Auth routes
app.use("/api/auth", require("./routes/authRoutes"));

// Attendance routes
app.use("/api/attendance", require("./routes/attendanceRoutes"));

// Subject routes
app.use("/api/subjects", require("./routes/subjectRoutes"));

app.listen(5000, () => console.log("Server started on port 5000"));

