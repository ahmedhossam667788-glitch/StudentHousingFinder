const express = require("express");
const router = express.Router();
const pool = require("../config/db");

// Get all universities
router.get("/", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT university_id, university_name, address
             FROM universities
             ORDER BY university_name`
        );

        res.status(200).json({
            success: true,
            universities: result.rows
        });

    } catch (error) {
        console.error("Error fetching universities:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to fetch universities"
        });
    }
});

module.exports = router;