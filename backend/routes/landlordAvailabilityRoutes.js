
const express = require("express");
const pool = require("../config/db");
const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();

router.use(authenticateToken, authorizeRoles("landlord"));

// Check that the listing belongs to the logged-in landlord
const ownsListing = async (listingId, landlordId) => {
    const result = await pool.query(
        `SELECT listing_id
         FROM listings
         WHERE listing_id = $1 AND landlord_id = $2`,
        [listingId, landlordId]
    );

    return result.rows.length > 0;
};

// GET: View availability of an owned listing
router.get("/listings/:listingId/availability", async (req, res) => {
    try {
        const listingId = Number(req.params.listingId);

        if (!Number.isInteger(listingId) || listingId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid listing ID"
            });
        }

        if (!(await ownsListing(listingId, req.user.user_id))) {
            return res.status(404).json({
                success: false,
                message: "Listing not found"
            });
        }

        const result = await pool.query(
            `SELECT is_available
             FROM listings
             WHERE listing_id = $1`,
            [listingId]
        );

        const periods = await pool.query(
            `SELECT period_id, start_date, end_date, reason, created_at
             FROM listing_unavailable_periods
             WHERE listing_id = $1
             ORDER BY start_date`,
            [listingId]
        );

        res.status(200).json({
            success: true,
            is_available: result.rows[0].is_available,
            unavailable_periods: periods.rows
        });
    } catch (error) {
        console.error("Get availability:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to retrieve availability"
        });
    }
});

// PATCH: Open or close a listing
router.patch("/listings/:listingId/availability", async (req, res) => {
    try {
        const listingId = Number(req.params.listingId);
        const { is_available } = req.body;

        if (!Number.isInteger(listingId) || listingId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid listing ID"
            });
        }

        if (typeof is_available !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "is_available must be true or false"
            });
        }

        const result = await pool.query(
            `UPDATE listings
             SET is_available = $1,
                 updated_at = CURRENT_TIMESTAMP
             WHERE listing_id = $2 AND landlord_id = $3
             RETURNING listing_id, is_available`,
            [is_available, listingId, req.user.user_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Listing not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Availability updated successfully",
            listing: result.rows[0]
        });
    } catch (error) {
        console.error("Update availability:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to update availability"
        });
    }
});

// POST: Add an unavailable period
router.post("/listings/:listingId/unavailable-periods", async (req, res) => {
    try {
        const listingId = Number(req.params.listingId);
        const { start_date, end_date, reason } = req.body;

        if (!Number.isInteger(listingId) || listingId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid listing ID"
            });
        }

        if (
            typeof start_date !== "string" ||
            typeof end_date !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(start_date) ||
            !/^\d{4}-\d{2}-\d{2}$/.test(end_date) ||
            Number.isNaN(Date.parse(start_date)) ||
            Number.isNaN(Date.parse(end_date)) ||
            end_date < start_date
        ) {
            return res.status(400).json({
                success: false,
                message: "Provide valid dates. End date must not be before start date."
            });
        }

        if (!(await ownsListing(listingId, req.user.user_id))) {
            return res.status(404).json({
                success: false,
                message: "Listing not found"
            });
        }

        const result = await pool.query(
            `INSERT INTO listing_unavailable_periods
                (listing_id, start_date, end_date, reason)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [listingId, start_date, end_date, reason || null]
        );

        res.status(201).json({
            success: true,
            message: "Unavailable period added successfully",
            period: result.rows[0]
        });
    } catch (error) {
        console.error("Add unavailable period:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to add unavailable period"
        });
    }
});

// DELETE: Remove an unavailable period
router.delete(
    "/listings/:listingId/unavailable-periods/:periodId",
    async (req, res) => {
        try {
            const listingId = Number(req.params.listingId);
            const periodId = Number(req.params.periodId);

            if (
                !Number.isInteger(listingId) || listingId <= 0 ||
                !Number.isInteger(periodId) || periodId <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid listing or period ID"
                });
            }

            const result = await pool.query(
                `DELETE FROM listing_unavailable_periods p
                 USING listings l
                 WHERE p.period_id = $1
                   AND p.listing_id = $2
                   AND l.listing_id = p.listing_id
                   AND l.landlord_id = $3
                 RETURNING p.period_id`,
                [periodId, listingId, req.user.user_id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Unavailable period not found"
                });
            }

            res.status(200).json({
                success: true,
                message: "Unavailable period deleted successfully"
            });
        } catch (error) {
            console.error("Delete unavailable period:", error.message);
            res.status(500).json({
                success: false,
                message: "Failed to delete unavailable period"
            });
        }
    }
);

module.exports = router;
