const express = require("express");
const pool = require("../config/db");
const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// Validate date format and actual calendar date
const isValidDate = (date) => {
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
    }

    const parsedDate = new Date('${date}T00:00:00.000Z');

    return !Number.isNaN(parsedDate.getTime()) &&
        parsedDate.toISOString().slice(0, 10) === date;
};

// 1. VIEW AVAILABILITY OF OWN LISTINGS
router.get("/", authenticateToken, authorizeRoles("landlord"), async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT listing_id, title, is_available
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
        console.error("Get availability error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve availability"
        });
    }
});

// 2. CHANGE LISTING AVAILABILITY
router.put("/:listingId", authenticateToken, authorizeRoles("landlord"), async (req, res) => {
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
             RETURNING listing_id, title, is_available`,
            [is_available, listingId, req.user.user_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Listing not found or you do not own this listing"
            });
        }

        res.status(200).json({
            success: true,
            message: "Availability updated successfully",
            listing: result.rows[0]
        });
    } catch (error) {
        console.error("Update availability error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to update availability"
        });
    }
});

// 3. VIEW UNAVAILABLE PERIODS FOR A LISTING
router.get("/:listingId/unavailable-periods", authenticateToken, authorizeRoles("landlord"), async (req, res) => {
    try {
        const listingId = Number(req.params.listingId);

        if (!Number.isInteger(listingId) || listingId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid listing ID"
            });
        }

        const result = await pool.query(
            `SELECT p.*
             FROM listing_unavailable_periods p
             INNER JOIN listings l ON l.listing_id = p.listing_id
             WHERE p.listing_id = $1 AND l.landlord_id = $2
             ORDER BY p.start_date ASC`,
            [listingId, req.user.user_id]
        );

        res.status(200).json({
            success: true,
            count: result.rows.length,
            unavailablePeriods: result.rows
        });
    } catch (error) {
        console.error("Get unavailable periods error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve unavailable periods"
        });
    }
});

// 4. ADD AN UNAVAILABLE PERIOD
router.post("/:listingId/unavailable-periods", authenticateToken, authorizeRoles("landlord"), async (req, res) => {
    try {
        const listingId = Number(req.params.listingId);
        const { start_date, end_date, reason } = req.body;

        if (!Number.isInteger(listingId) || listingId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid listing ID"
            });
        }

        if (!isValidDate(start_date) || !isValidDate(end_date)) {
            return res.status(400).json({
                success: false,
                message: "Valid start_date and end_date are required in YYYY-MM-DD format"
            });
        }

        if (end_date < start_date) {
            return res.status(400).json({
                success: false,
                message: "End date cannot be before start date"
            });
        }

        const result = await pool.query(
            `INSERT INTO listing_unavailable_periods
                (listing_id, start_date, end_date, reason)
             SELECT l.listing_id, $1, $2, $3
             FROM listings l
             WHERE l.listing_id = $4 AND l.landlord_id = $5
             RETURNING *`,
            [
                start_date,
                end_date,
                reason || null,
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

        res.status(201).json({
            success: true,
            message: "Unavailable period added successfully",
            period: result.rows[0]
        });
    } catch (error) {
        console.error("Add unavailable period error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to add unavailable period"
        });
    }
});

// 5. DELETE AN UNAVAILABLE PERIOD
router.delete("/:listingId/unavailable-periods/:periodId", authenticateToken, authorizeRoles("landlord"), async (req, res) => {
    try {
        const listingId = Number(req.params.listingId);
        const periodId = Number(req.params.periodId);

        if (
            !Number.isInteger(listingId) || listingId <= 0 ||
            !Number.isInteger(periodId) || periodId <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid listing ID or period ID"
            });
        }

        const result = await pool.query(
            `DELETE FROM listing_unavailable_periods p
             USING listings l
             WHERE p.period_id = $1
               AND p.listing_id = $2
               AND l.listing_id = p.listing_id
               AND l.landlord_id = $3
             RETURNING p.*`,
            [periodId, listingId, req.user.user_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Unavailable period not found or you do not own this listing"
            });
        }

        res.status(200).json({
            success: true,
            message: "Unavailable period deleted successfully",
            period: result.rows[0]
        });
    } catch (error) {
        console.error("Delete unavailable period error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to delete unavailable period"
        });
    }
});

module.exports = router;