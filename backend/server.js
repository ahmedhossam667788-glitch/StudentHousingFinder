
const express = require("express");
const cors = require("cors");
require("dotenv").config();
const notificationRoutes = require("./routes/notificationRoutes");
const app = express();
const pool = require("./config/db");
app.use(cors());
app.use(express.json());
const universityRoutes = require("./routes/universityRoutes");
const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRoutes");
const landlordRoutes = require("./routes/landlordRoutes");
const adminRoutes = require("./routes/adminRoutes");
const paymentRoutes = require("./routes/paymentRoutes.js");
app.use("/api/payments", paymentRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/landlord", landlordRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/universities", universityRoutes);
app.use("/api/notifications", notificationRoutes);
const landlordReservationRoutes = require("./routes/landlordReservationRoutes");
app.use("/api/landlord", landlordReservationRoutes);
const landlordAvailabilityRoutes = require("./routes/landlordAvailabilityRoutes");
app.use("/api/landlord", landlordAvailabilityRoutes);
const landlordImageRoutes = require("./routes/landlordImageRoutes");
app.use("/api/landlord", landlordImageRoutes);
app.get("/", (req, res) => {
    res.json({
        message: "Student Housing Finder API is running!"
    });
});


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
    console.log(`Server running on port ${PORT}`);
});