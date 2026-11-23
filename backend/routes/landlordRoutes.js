const express = require("express");
const pool = require("../config/db");
const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// ==========================================
// 1. VIEW ALL LISTINGS OWNED BY THE LANDLORD
// ==========================================

router.get(
    "/listings",
    authenticateToken,
    authorizeRoles("landlord"),
    async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT *
                 FROM listings
                 WHERE landlord_id = $1
                 ORDER BY listing_id DESC`,
                [req.user.user_id]
            );

            res.status(200).json({
                success: true,
                count: result.rows.length,
                listings: result.rows
            });

        } catch (error) {
            console.error("Get landlord listings error:", error.message);

            res.status(500).json({
                success: false,
                message: "Failed to retrieve listings"
            });
        }
    }
);

// ==========================================
// 2. EDIT AN EXISTING LISTING
// ==========================================

router.put(
    "/listings/:listingId",
    authenticateToken,
    authorizeRoles("landlord"),
    async (req, res) => {
        try {
            const listingId = Number(req.params.listingId);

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

            if (!Number.isInteger(listingId) || listingId <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid listing ID"
                });
            }

          if (
    typeof title !== "string" ||
    !title.trim() ||
    typeof address !== "string" ||
    !address.trim() ||
    price === undefined ||
    price === null ||
    price === "" ||
    !Number.isFinite(Number(price)) ||
    Number(price) <= 0 ||
    !gender_policy
) {
    return res.status(400).json({
        success: false,
        message: "Valid title, address, price and gender policy are required"
    });
}

            if (!["male", "female", "any"].includes(gender_policy)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid gender policy"
                });
            }

            const result = await pool.query(
                `UPDATE listings
                 SET title = $1,
                     description = $2,
                     address = $3,
                     city = $4,
                     price = $5,
                     gender_policy = $6,
                     latitude = $7,
                     longitude = $8,
                     house_rules = $9,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE listing_id = $10 AND landlord_id = $11
                 RETURNING *`,
                [
                    title.trim(),
                    description || null,
                    address.trim(),
                    city || null,
                    Number(price),
                    gender_policy,
                    latitude ?? null,
                    longitude ?? null,
                    house_rules || null,
                    listingId,
                    req.user.user_id
                ]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Listing not found or you do not own this listing"
                });
            }

            res.status(200).json({
                success: true,
                message: "Listing updated successfully",
                listing: result.rows[0]
            });

        } catch (error) {
            console.error("Update listing error:", error.message);

            res.status(500).json({
                success: false,
                message: "Failed to update listing"
            });
        }
    }
);

// ==========================================
// 3. CREATE A NEW LISTING
// ==========================================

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

            if (
    typeof title !== "string" ||
    !title.trim() ||
    typeof address !== "string" ||
    !address.trim() ||
    price === undefined ||
    price === null ||
    price === "" ||
    !Number.isFinite(Number(price)) ||
    Number(price) <= 0 ||
    !gender_policy
) {
    return res.status(400).json({
        success: false,
        message: "Valid title, address, price and gender policy are required"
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
    title.trim(),
    description || null,
    address.trim(),
    city || null,
    Number(price),
    gender_policy,
    latitude ?? null,
    longitude ?? null,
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