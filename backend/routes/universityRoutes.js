
const express = require("express");
const router = express.Router();
const pool = require("../config/db");

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

// =====================================
// Get All Universities
// =====================================

router.get("/", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                university_id,
                university_name,
                address,
                latitude,
                longitude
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

// =====================================
// Admin: Add New University
// =====================================

router.post(
    "/",
    authenticateToken,
    authorizeRoles("admin"),
    async (req, res) => {
        try {
            const {
                university_name,
                address,
                latitude,
                longitude
            } = req.body;

            // Validate university name
            if (
                typeof university_name !== "string" ||
                !university_name.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "University name is required"
                });
            }

            const universityName = university_name.trim();
            const universityAddress =
                typeof address === "string" && address.trim()
                    ? address.trim()
                    : null;

            // Validate coordinates
            const lat = Number(latitude);
            const lng = Number(longitude);

            if (
                latitude === undefined ||
                longitude === undefined ||
                latitude === null ||
                longitude === null ||
                latitude === "" ||
                longitude === "" ||
                !Number.isFinite(lat) ||
                !Number.isFinite(lng) ||
                lat < -90 ||
                lat > 90 ||
                lng < -180 ||
                lng > 180
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Valid latitude and longitude are required"
                });
            }

            // Check duplicate university
            const existingUniversity = await pool.query(
                `SELECT university_id
                 FROM universities
                 WHERE LOWER(TRIM(university_name)) = LOWER($1)`,
                [universityName]
            );

            if (existingUniversity.rows.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: "This university already exists"
                });
            }

            // Insert university
            const result = await pool.query(
                `INSERT INTO universities
                    (university_name, address, latitude, longitude)
                 VALUES ($1, $2, $3, $4)
                 RETURNING
                    university_id,
                    university_name,
                    address,
                    latitude,
                    longitude`,
                [universityName, universityAddress, lat, lng]
            );

            res.status(201).json({
                success: true,
                message: "University added successfully",
                university: result.rows[0]
            });

        } catch (error) {
            console.error("Error adding university:", error.message);

            res.status(500).json({
                success: false,
                message: "Failed to add university"
            });
        }
    }
);

// =====================================
// Admin: Delete University
// =====================================

router.delete(
    "/:id",
    authenticateToken,
    authorizeRoles("admin"),
    async (req, res) => {
        try {
            const universityId = req.params.id;

            if (!/^\d+$/.test(universityId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid university ID"
                });
            }

            // Check if students are registered
            const students = await pool.query(
                `SELECT user_id
                 FROM users
                 WHERE university_id = $1
                 LIMIT 1`,
                [universityId]
            );

            if (students.rows.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: "Cannot delete this university because students are registered at it."
                });
            }

            // Delete university
            const result = await pool.query(
                `DELETE FROM universities
                 WHERE university_id = $1
                 RETURNING university_id, university_name`,
                [universityId]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "University not found"
                });
            }

            res.status(200).json({
                success: true,
                message: "University deleted successfully",
                university: result.rows[0]
            });

        } catch (error) {
            console.error("Error deleting university:", error.message);

            res.status(500).json({
                success: false,
                message: "Failed to delete university"
            });
        }
    }
);

module.exports = router;
