
const express = require("express");
const pool = require("../config/db");
const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();

router.use(authenticateToken, authorizeRoles("landlord"));

// ==========================================
// GET PAID RESERVATION REQUESTS
// ==========================================

router.get("/reservations", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                r.reservation_id,
                r.listing_id,
                l.title AS listing_title,
                r.student_id,
                u.full_name AS student_name,
                u.email AS student_email,
                r.start_date,
                r.end_date,
                r.status,
                r.created_at,

                p.payment_id,
                p.amount AS deposit_amount,
                p.currency,
                p.status AS payment_status,
                p.paid_at

             FROM reservations r

             JOIN listings l
                ON l.listing_id = r.listing_id

             JOIN users u
                ON u.user_id = r.student_id

             JOIN payments p
                ON p.reservation_id = r.reservation_id

             WHERE l.landlord_id = $1
               AND r.status = 'pending'
               AND p.payment_type = 'deposit'
               AND p.status = 'paid'

             ORDER BY r.created_at DESC`,
            [req.user.user_id]
        );

        res.status(200).json({
            success: true,
            count: result.rows.length,
            reservations: result.rows
        });

    } catch (error) {
        console.error("Get landlord reservations:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve reservations"
        });
    }
});

// ==========================================
// CONFIRM OR REJECT PAID RESERVATION
// ==========================================

router.patch("/reservations/:reservationId", async (req, res) => {
    let client;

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

        client = await pool.connect();

        await client.query("BEGIN");

        const reservationResult = await client.query(
            `SELECT
                r.reservation_id,
                r.listing_id,
                r.start_date,
                r.end_date,
                r.status,
                p.payment_id,
                p.amount AS deposit_amount,
                p.status AS payment_status

             FROM reservations r

             JOIN listings l
                ON l.listing_id = r.listing_id

             JOIN payments p
                ON p.reservation_id = r.reservation_id

             WHERE r.reservation_id = $1
               AND l.landlord_id = $2
               AND p.payment_type = 'deposit'

             FOR UPDATE OF r, p`,
            [reservationId, req.user.user_id]
        );

        if (reservationResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                success: false,
                message: "Reservation not found"
            });
        }

        const reservation = reservationResult.rows[0];

        if (reservation.status !== "pending") {
            await client.query("ROLLBACK");

            return res.status(409).json({
                success: false,
                message: "Only pending reservations can be updated"
            });
        }

        // Verify that the deposit has been paid
        if (reservation.payment_status !== "paid") {
            await client.query("ROLLBACK");

            return res.status(409).json({
                success: false,
                message: "The student must pay the deposit before approval"
            });
        }

        if (status === "confirmed") {

            // Lock listing to serialize confirmations
            await client.query(
                `SELECT listing_id
                 FROM listings
                 WHERE listing_id = $1
                 FOR UPDATE`,
                [reservation.listing_id]
            );

            const listingResult = await client.query(
                `SELECT is_available, status
                 FROM listings
                 WHERE listing_id = $1`,
                [reservation.listing_id]
            );

            if (
                !listingResult.rows[0].is_available ||
                listingResult.rows[0].status !== "approved"
            ) {
                await client.query("ROLLBACK");

                return res.status(409).json({
                    success: false,
                    message: "This listing is not currently available"
                });
            }

            // Check overlapping confirmed reservations
            const overlapResult = await client.query(
                `SELECT reservation_id
                 FROM reservations
                 WHERE listing_id = $1
                   AND reservation_id <> $4
                   AND status = 'confirmed'
                   AND start_date < COALESCE($3::date, 'infinity'::date)
                   AND COALESCE(end_date, 'infinity'::date) > $2::date
                 LIMIT 1`,
                [
                    reservation.listing_id,
                    reservation.start_date,
                    reservation.end_date,
                    reservationId
                ]
            );

            if (overlapResult.rows.length > 0) {
                await client.query("ROLLBACK");

                return res.status(409).json({
                    success: false,
                    message: "This period conflicts with an existing confirmed reservation"
                });
            }

            // Check unavailable periods
            const unavailableResult = await client.query(
                `SELECT period_id
                 FROM listing_unavailable_periods
                 WHERE listing_id = $1
                   AND start_date < COALESCE($3::date, 'infinity'::date)
                   AND end_date >= $2::date
                 LIMIT 1`,
                [
                    reservation.listing_id,
                    reservation.start_date,
                    reservation.end_date
                ]
            );

            if (unavailableResult.rows.length > 0) {
                await client.query("ROLLBACK");

                return res.status(409).json({
                    success: false,
                    message: "This period overlaps with an unavailable period"
                });
            }
        }

        // Update reservation status
        const updated = await client.query(
            `UPDATE reservations
             SET status = $1
             WHERE reservation_id = $2
             RETURNING reservation_id, listing_id, status`,
            [status, reservationId]
        );

        await client.query("COMMIT");

        res.status(200).json({
            success: true,
            message: `Reservation ${status} successfully`,
            reservation: updated.rows[0]
        });

    } catch (error) {
        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Update landlord reservation:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to update reservation"
        });

    } finally {
        if (client) {
            client.release();
        }
    }
});

module.exports = router;
