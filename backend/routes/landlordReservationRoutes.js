const express = require("express");
const pool = require("../config/db");
const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// 1. VIEW RESERVATION REQUESTS FOR THE LANDLORD'S LISTINGS
router.get(
    "/",
    authenticateToken,
    authorizeRoles("landlord"),
    async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT
                    r.reservation_id,
                    r.listing_id,
                    l.title AS listing_title,
                    r.student_id,
                    u.full_name AS student_name,
                    r.start_date,
                    r.end_date,
                    r.status,
                    r.created_at
                 FROM reservations r
                 INNER JOIN listings l
                    ON r.listing_id = l.listing_id
                 INNER JOIN users u
                    ON r.student_id = u.user_id
                 WHERE l.landlord_id = $1
                 ORDER BY r.created_at DESC`,
                [req.user.user_id]
            );

            res.status(200).json({
                success: true,
                count: result.rows.length,
                reservations: result.rows
            });
        } catch (error) {
            console.error("Get reservations error:", error.message);

            res.status(500).json({
                success: false,
                message: "Failed to retrieve reservations"
            });
        }
    }
);

// 2. ACCEPT OR REJECT A RESERVATION
router.patch(
    "/:reservationId/status",
    authenticateToken,
    authorizeRoles("landlord"),
    async (req, res) => {
        try {
            const reservationId = Number(req.params.reservationId);
            const { status } = req.body;

            if (!Number.isInteger(reservationId) || reservationId <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid reservation ID"
                });
            }

            if (!["confirmed", "rejected"].includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Status must be confirmed or rejected"
                });
            }

            const result = await pool.query(
                `UPDATE reservations r
                 SET status = $1
                 FROM listings l
                 WHERE r.reservation_id = $2
                   AND r.listing_id = l.listing_id
                   AND l.landlord_id = $3
                   AND r.status = 'pending'
                 RETURNING
                    r.reservation_id,
                    r.listing_id,
                    r.student_id,
                    r.start_date,
                    r.end_date,
                    r.status`,
                [status, reservationId, req.user.user_id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Reservation not found, not owned by you, or no longer pending"
                });
            }

            res.status(200).json({
                success: true,
                message: 'Reservation ${status} successfully',
                reservation: result.rows[0]
            });
        } catch (error) {
            console.error("Update reservation error:", error.message);

            res.status(500).json({
                success: false,
                message: "Failed to update reservation"
            });
        }
    }
);

module.exports = router;