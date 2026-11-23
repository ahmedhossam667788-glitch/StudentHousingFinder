const express = require("express");
const cors = require("cors");
require("dotenv").config();

const path = require("path");
const app = express();
const pool = require("./config/db");

app.use(cors());
app.use(express.json());

// Import routes
const universityRoutes = require("./routes/universityRoutes");
const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRoutes");
const landlordRoutes = require("./routes/landlordRoutes");
const landlordAvailabilityRoutes = require("./routes/landlordAvailabilityRoutes");
const adminRoutes = require("./routes/adminRoutes");
const landlordReservationRoutes = require("./routes/landlordReservationRoutes");
const landlordImageRoutes = require("./routes/landlordImageRoutes")


// Register routes
app.use("/api/admin", adminRoutes);
app.use("/api/landlord", landlordRoutes);
app.use("/api/landlord/availability", landlordAvailabilityRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/universities", universityRoutes);
app.use("/api/landlord/reservations", landlordReservationRoutes);
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/api/landlord/images", landlordImageRoutes);

// Home route
app.get("/", (req, res) => {
    res.json({
        message: "Student Housing Finder API is running!"
    });
});

// Database health check
app.get("/api/health/db", async (req, res) => {
    try {
        const result = await pool.query("SELECT NOW()");

        res.json({
            status: "Connected",
            databaseTime: result.rows[0].now
        });
    } catch (error) {
        console.error("Database error:", error.message);

        res.status(500).json({
            status: "Failed",
            message: "Database connection failed"
        });
    }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log("Server running on port",PORT);
});