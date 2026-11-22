const express = require("express");
const pool = require("../config/db");
const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// Create a new listing
router.post(
    "/listings",
    authenticateToken,
    authorizeRoles("landlord"),
    async (req, res) => {
        try {
            const {
                title,
                description,
                address,
                city,
                price,
                gender_policy,
                latitude,
                longitude,
                house_rules
            } = req.body;

            if (!title || !address || !price || !gender_policy) {
                return res.status(400).json({
                    success: false,
                    message: "Title, address, price and gender policy are required"
                });
            }

            if (!["male", "female", "any"].includes(gender_policy)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid gender policy"
                });
            }

            const result = await pool.query(
                `INSERT INTO listings
                (
                    landlord_id,
                    title,
                    description,
                    address,
                    city,
                    price,
                    gender_policy,
                    latitude,
                    longitude,
                    house_rules
                )
                VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
                RETURNING *`,
                [
                    req.user.user_id,
                    title,
                    description || null,
                    address,
                    city || null,
                    price,
                    gender_policy,
                    latitude || null,
                    longitude || null,
                    house_rules || null
                ]
            );

            res.status(201).json({
                success: true,
                message: "Listing created successfully and is pending admin approval",
                listing: result.rows[0]
            });

        } catch (error) {
            console.error("Create listing error:", error.message);

            res.status(500).json({
                success: false,
                message: "Failed to create listing"
            });
        }
    }
);

module.exports = router;