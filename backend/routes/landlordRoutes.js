
const express = require("express");
const pool = require("../config/db");
const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const { sendBookingToLambda } = require("../aws/bookingApiService");

const router = express.Router();

router.use(authenticateToken, authorizeRoles("landlord"));

// ==========================================
// GET LANDLORD LISTINGS
// ==========================================

router.get("/listings", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT l.*
             FROM listings l
             WHERE l.landlord_id = $1
             ORDER BY l.created_at DESC`,
            [req.user.user_id]
        );

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            listings: result.rows
        });

    } catch (error) {
        console.error("Get landlord listings:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve landlord listings"
        });
    }
});

// ==========================================
// UPDATE LANDLORD LISTING
// Every edit requires admin re-approval
// ==========================================

router.put("/listings/:listingId", async (req, res) => {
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

        // Validate listing ID
        if (!Number.isInteger(listingId) || listingId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid listing ID"
            });
        }

        // Validate required fields
        if (
            typeof title !== "string" ||
            !title.trim() ||
            typeof address !== "string" ||
            !address.trim() ||
            typeof city !== "string" ||
            !city.trim() ||
            price === undefined ||
            latitude === undefined ||
            longitude === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required listing fields"
            });
        }

        // Validate numeric fields
        const numericPrice = Number(price);
        const numericLatitude = Number(latitude);
        const numericLongitude = Number(longitude);

        if (
            !Number.isFinite(numericPrice) ||
            numericPrice <= 0 ||
            !Number.isFinite(numericLatitude) ||
            numericLatitude < -90 ||
            numericLatitude > 90 ||
            !Number.isFinite(numericLongitude) ||
            numericLongitude < -180 ||
            numericLongitude > 180
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid price or location coordinates"
            });
        }

        // Validate gender policy
        if (!["any", "male", "female"].includes(gender_policy)) {
            return res.status(400).json({
                success: false,
                message: "Invalid gender policy"
            });
        }

        // Update only the listing owned by the logged-in landlord
        // Reset status to pending after every edit
        const result = await pool.query(
            `UPDATE listings
             SET
                title = $1,
                description = $2,
                address = $3,
                city = $4,
                price = $5,
                gender_policy = $6,
                latitude = $7,
                longitude = $8,
                house_rules = $9,
                status = 'pending'
             WHERE listing_id = $10
               AND landlord_id = $11
             RETURNING *`,
            [
                title.trim(),
                description || "",
                address.trim(),
                city.trim(),
                numericPrice,
                gender_policy,
                numericLatitude,
                numericLongitude,
                house_rules || "",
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

        return res.status(200).json({
            success: true,
            message: "Listing updated successfully. Waiting for admin approval.",
            listing: result.rows[0]
        });

    } catch (error) {
        console.error("Update landlord listing:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to update listing"
        });
    }
});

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

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            reservations: result.rows
        });

    } catch (error) {
        console.error("Get landlord reservations:", error.message);

        return res.status(500).json({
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
    let transactionStarted = false;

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
        transactionStarted = true;

        // Get reservation and verify landlord ownership
        const reservationResult = await client.query(
            `SELECT
                r.reservation_id,
                r.listing_id,
                r.student_id,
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
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "Reservation not found"
            });
        }

        const reservation = reservationResult.rows[0];

        if (reservation.status !== "pending") {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(409).json({
                success: false,
                message: "Only pending reservations can be updated"
            });
        }

        // Verify deposit payment
        if (reservation.payment_status !== "paid") {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(409).json({
                success: false,
                message: "The student must pay the deposit before approval"
            });
        }

        if (status === "confirmed") {

            // Lock listing to serialize confirmations
            const lockedListing = await client.query(
                `SELECT listing_id, is_available, status
                 FROM listings
                 WHERE listing_id = $1
                 FOR UPDATE`,
                [reservation.listing_id]
            );

            if (
                lockedListing.rows.length === 0 ||
                !lockedListing.rows[0].is_available ||
                lockedListing.rows[0].status !== "approved"
            ) {
                await client.query("ROLLBACK");
                transactionStarted = false;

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
                transactionStarted = false;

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
                transactionStarted = false;

                return res.status(409).json({
                    success: false,
                    message: "This period overlaps with an unavailable period"
                });
            }
        }

        // Update reservation status in PostgreSQL
        const updated = await client.query(
            `UPDATE reservations
             SET status = $1
             WHERE reservation_id = $2
             RETURNING reservation_id, listing_id, student_id, status`,
            [status, reservationId]
        );

        // Commit database transaction first
        await client.query("COMMIT");
        transactionStarted = false;

        const updatedReservation = updated.rows[0];

        // Send the new event to AWS after successful database update
        const eventType =
            status === "confirmed"
                ? "BOOKING_CONFIRMED"
                : "BOOKING_REJECTED";

        try {
            const awsResult = await sendBookingToLambda({
                reservationId: updatedReservation.reservation_id,
                listingId: updatedReservation.listing_id,
                studentId: updatedReservation.student_id,
                eventType
            });

            console.log("AWS booking event sent successfully:", {
                reservationId,
                eventType,
                awsResult
            });

            return res.status(200).json({
                success: true,
                message: `Reservation ${status} successfully`,
                reservation: updatedReservation,
                awsEventSent: true,
                eventType
            });

        } catch (awsError) {
            console.error("AWS booking event failed:", awsError.message);

            return res.status(200).json({
                success: true,
                message: `Reservation ${status} successfully, but AWS event delivery failed`,
                reservation: updatedReservation,
                awsEventSent: false,
                eventType,
                awsError: awsError.message
            });
        }

    } catch (error) {
        if (client && transactionStarted) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Update landlord reservation:", error.message);

        return res.status(500).json({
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
