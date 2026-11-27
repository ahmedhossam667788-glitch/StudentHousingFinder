
const express = require("express");
const pool = require("../config/db");
const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();

router.use(authenticateToken, authorizeRoles("student"));

// ==========================================
// Create Kashier Checkout Session
// ==========================================
router.post("/reservations/:reservationId/checkout", async (req, res) => {
    const client = await pool.connect();

    try {
        const studentId = req.user.user_id;
        const { reservationId } = req.params;

        if (!reservationId || isNaN(Number(reservationId))) {
            return res.status(400).json({
                message: "Invalid reservation ID."
            });
        }

        const {
            KASHIER_MERCHANT_ID,
            KASHIER_API_KEY,
            KASHIER_SECRET_KEY,
            KASHIER_MODE,
            FRONTEND_URL
        } = process.env;

        if (
            !KASHIER_MERCHANT_ID ||
            !KASHIER_API_KEY ||
            !KASHIER_SECRET_KEY ||
            KASHIER_MODE !== "test"
        ) {
            return res.status(500).json({
                message: "Kashier test configuration is incomplete."
            });
        }

        if (!FRONTEND_URL) {
            return res.status(500).json({
                message: "FRONTEND_URL is missing from backend .env."
            });
        }

        // Validate frontend URL
        let frontendUrl;

        try {
            frontendUrl = new URL(FRONTEND_URL.trim());

            const isLocalhost =
                frontendUrl.hostname === "localhost" ||
                frontendUrl.hostname === "127.0.0.1";

            if (
                frontendUrl.protocol !== "https:" &&
                !(frontendUrl.protocol === "http:" && isLocalhost)
            ) {
                throw new Error(
                    "Frontend URL must use HTTPS except for localhost."
                );
            }
        } catch (error) {
            return res.status(500).json({
                message: "Invalid FRONTEND_URL configuration.",
                details: error.message
            });
        }

        // Build redirect URL
        const redirect = new URL(
            "/payment-result",
            frontendUrl.origin
        );

        redirect.searchParams.set(
            "reservationId",
            String(reservationId)
        );

        const redirectUrl = redirect.toString();

        console.log("KASHIER FRONTEND URL:", frontendUrl.origin);
        console.log("KASHIER REDIRECT URL:", redirectUrl);
        console.log("REDIRECT IS VALID:", URL.canParse(redirectUrl));

        // Get reservation and deposit payment
        const reservationResult = await client.query(
            `SELECT
                r.reservation_id,
                r.student_id,
                p.payment_id,
                p.amount,
                p.currency,
                p.status AS payment_status
             FROM reservations r
             JOIN payments p
                ON p.reservation_id = r.reservation_id
             WHERE r.reservation_id = $1
               AND r.student_id = $2
               AND r.status = 'pending_payment'
               AND p.payment_type = 'deposit'
             ORDER BY p.created_at DESC
             LIMIT 1`,
            [reservationId, studentId]
        );

        if (reservationResult.rows.length === 0) {
            return res.status(404).json({
                message: "Pending reservation or deposit payment not found."
            });
        }

        const reservation = reservationResult.rows[0];

        if (reservation.payment_status === "paid") {
            return res.status(400).json({
                message: "This deposit has already been paid."
            });
        }

        if (reservation.payment_status !== "pending") {
            return res.status(400).json({
                message: "This payment is not available for checkout."
            });
        }

        const orderReference =
            `SHF-${reservation.payment_id}-${Date.now()}`;

        // Kashier payment session payload
        const payload = {
            expireAt: new Date(
                Date.now() + 30 * 60 * 1000
            ).toISOString(),

            maxFailureAttempts: 3,
            paymentType: "credit",
            amount: Number(reservation.amount).toFixed(2),
            currency: reservation.currency || "EGP",
            order: orderReference,
            merchantId: KASHIER_MERCHANT_ID,
            merchantRedirect: redirectUrl,
            display: "ar",
            type: "external",
            allowedMethods: "card",
            defaultMethod: "card",
            description: `Student Housing Reservation ${reservationId}`,

            customer: {
                reference: String(studentId)
            },

            saveCard: "optional",
            retrieveSavedCard: false,
            interactionSource: "ECOMMERCE"
        };

        // Send request to Kashier
        const kashierResponse = await fetch(
            "https://test-api.kashier.io/v3/payment/sessions",
            {
                method: "POST",
                headers: {
                    Authorization: KASHIER_SECRET_KEY,
                    "api-key": KASHIER_API_KEY,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            }
        );

        const responseData = await kashierResponse.json();

        if (!kashierResponse.ok) {
            console.error(
                "Kashier checkout error:",
                responseData
            );

            return res.status(502).json({
                message: "Could not create Kashier checkout session.",
                details: responseData
            });
        }

        const sessionUrl =
            responseData?.sessionUrl ||
            responseData?.data?.sessionUrl;

        const sessionId =
            responseData?._id ||
            responseData?.data?._id;

        if (!sessionUrl || !sessionId) {
            console.error(
                "Invalid Kashier response:",
                responseData
            );

            return res.status(502).json({
                message: "Kashier returned an invalid checkout session."
            });
        }

        // Save Kashier session information
        await client.query(
            `UPDATE payments
             SET payment_provider = 'kashier',
                 intention_id = $1,
                 provider_order_id = $2
             WHERE payment_id = $3`,
            [
                sessionId,
                orderReference,
                reservation.payment_id
            ]
        );

        return res.status(200).json({
            message: "Checkout session created successfully.",
            sessionUrl,
            reservationId: reservation.reservation_id,
            amount: reservation.amount,
            currency: reservation.currency
        });

    } catch (error) {
        console.error("Create checkout error:", error);

        return res.status(500).json({
            message: "Internal server error while creating checkout."
        });

    } finally {
        client.release();
    }
});


// ==========================================
// Verify Payment with Kashier
// ==========================================
router.get("/reservations/:reservationId/verify", async (req, res) => {
    const client = await pool.connect();
    let transactionStarted = false;

    try {
        const studentId = req.user.user_id;
        const { reservationId } = req.params;

        if (!reservationId || isNaN(Number(reservationId))) {
            return res.status(400).json({
                verified: false,
                message: "Invalid reservation ID."
            });
        }

        const {
            KASHIER_MERCHANT_ID,
            KASHIER_SECRET_KEY,
            KASHIER_MODE
        } = process.env;

        if (
            !KASHIER_MERCHANT_ID ||
            !KASHIER_SECRET_KEY ||
            KASHIER_MODE !== "test"
        ) {
            return res.status(500).json({
                verified: false,
                message: "Kashier verification configuration is incomplete."
            });
        }

        // Get payment record
        const paymentResult = await client.query(
            `SELECT
                r.reservation_id,
                r.status AS reservation_status,
                p.payment_id,
                p.amount,
                p.currency,
                p.status AS payment_status,
                p.intention_id,
                p.provider_order_id
             FROM reservations r
             JOIN payments p
                ON p.reservation_id = r.reservation_id
             WHERE r.reservation_id = $1
               AND r.student_id = $2
               AND p.payment_type = 'deposit'
               AND p.payment_provider = 'kashier'
             ORDER BY p.created_at DESC
             LIMIT 1`,
            [reservationId, studentId]
        );

        if (paymentResult.rows.length === 0) {
            return res.status(404).json({
                verified: false,
                message: "Payment record not found."
            });
        }

        const payment = paymentResult.rows[0];

        if (
            payment.payment_status === "paid" &&
            payment.reservation_status === "pending"
        ) {
            return res.status(200).json({
                verified: true,
                message: "Payment has already been verified.",
                reservationId: payment.reservation_id
            });
        }

        if (
            payment.payment_status !== "pending" ||
            payment.reservation_status !== "pending_payment" ||
            !payment.intention_id ||
            !payment.provider_order_id
        ) {
            return res.status(400).json({
                verified: false,
                message: "Payment cannot be verified in its current state."
            });
        }

        // Ask Kashier for payment status
        const kashierResponse = await fetch(
            `https://test-api.kashier.io/v3/payment/sessions/${encodeURIComponent(
                payment.intention_id
            )}/payment`,
            {
                method: "GET",
                headers: {
                    Authorization: KASHIER_SECRET_KEY
                }
            }
        );

        const responseData = await kashierResponse.json();

        if (!kashierResponse.ok) {
            console.error(
                "Kashier verification error:",
                responseData
            );

            return res.status(502).json({
                verified: false,
                message: "Could not verify payment with Kashier."
            });
        }

        const data = responseData?.data || responseData;

        const receivedAmount = Number(data.amount).toFixed(2);
        const expectedAmount = Number(payment.amount).toFixed(2);

        const isValidPayment =
            receivedAmount === expectedAmount &&
            data.currency === payment.currency &&
            String(data.merchantOrderId) ===
                String(payment.provider_order_id) &&
            String(data.merchantId) ===
                String(KASHIER_MERCHANT_ID);

        const isSuccessful =
            data.status === "PAID" ||
            data.status === "AUTHORIZED";

        if (!isValidPayment || !isSuccessful) {
            return res.status(200).json({
                verified: false,
                message: "Payment has not been successfully verified.",
                paymentStatus: data.status || "UNKNOWN"
            });
        }

        // Start database transaction
        await client.query("BEGIN");
        transactionStarted = true;

        const lockedPayment = await client.query(
            `SELECT
                p.payment_id,
                p.status AS payment_status,
                r.status AS reservation_status
             FROM payments p
             JOIN reservations r
                ON r.reservation_id = p.reservation_id
             WHERE p.payment_id = $1
             FOR UPDATE OF p, r`,
            [payment.payment_id]
        );

        if (lockedPayment.rows.length === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(404).json({
                verified: false,
                message: "Payment record no longer exists."
            });
        }

        const currentPayment = lockedPayment.rows[0];

        if (
            currentPayment.payment_status === "paid" &&
            currentPayment.reservation_status === "pending"
        ) {
            await client.query("COMMIT");
            transactionStarted = false;

            return res.status(200).json({
                verified: true,
                message: "Payment has already been verified.",
                reservationId: payment.reservation_id
            });
        }

        if (
            currentPayment.payment_status !== "pending" ||
            currentPayment.reservation_status !== "pending_payment"
        ) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(409).json({
                verified: false,
                message: "Payment state changed before verification completed."
            });
        }

        // Mark deposit as paid
        await client.query(
            `UPDATE payments
             SET status = 'paid',
                 paid_at = CURRENT_TIMESTAMP
             WHERE payment_id = $1`,
            [payment.payment_id]
        );

        // Move reservation to landlord review
        await client.query(
            `UPDATE reservations
             SET status = 'pending'
             WHERE reservation_id = $1`,
            [payment.reservation_id]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        return res.status(200).json({
            verified: true,
            message: "Payment verified successfully.",
            reservationId: payment.reservation_id
        });

    } catch (error) {
        if (transactionStarted) {
            try {
                await client.query("ROLLBACK");
            } catch (rollbackError) {
                console.error("Rollback error:", rollbackError);
            }
        }

        console.error("Payment verification error:", error);

        return res.status(500).json({
            verified: false,
            message: "Internal server error while verifying payment."
        });

    } finally {
        client.release();
    }
});

module.exports = router;
