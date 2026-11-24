
const express = require("express");
const pool = require("../config/db");
const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const { recordBookingEvent } = require("../aws/bookingEventService");
const { sendBookingToLambda } = require("../aws/bookingApiService");

const router = express.Router();

// ==========================================
// GET APPROVED ROOM LISTINGS
// ==========================================

router.get(
    "/listings",
    authenticateToken,
    authorizeRoles("student"),
    async (req, res) => {
        try {
            const {
                min_price,
                max_price,
                gender_policy,
                max_distance,
                university_id
            } = req.query;

            const studentResult = await pool.query(
                `SELECT university_id
                 FROM users
                 WHERE user_id = $1`,
                [req.user.user_id]
            );

            if (studentResult.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Student account not found"
                });
            }

            const selectedUniversityId =
                university_id === undefined
                    ? studentResult.rows[0].university_id
                    : Number(university_id);

            if (
                !Number.isInteger(selectedUniversityId) ||
                selectedUniversityId <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid university ID"
                });
            }

            const universityResult = await pool.query(
                `SELECT latitude, longitude
                 FROM universities
                 WHERE university_id = $1`,
                [selectedUniversityId]
            );

            if (universityResult.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "University not found"
                });
            }

            const { latitude, longitude } = universityResult.rows[0];

            if (max_distance !== undefined) {
                const distance = Number(max_distance);

                if (!Number.isFinite(distance) || distance < 0) {
                    return res.status(400).json({
                        success: false,
                        message: "Maximum distance must be a valid non-negative number"
                    });
                }

                if (latitude === null || longitude === null) {
                    return res.status(400).json({
                        success: false,
                        message: "University coordinates are not available"
                    });
                }
            }

            const values = [latitude, longitude];

            const distanceExpression = `
                CASE
                    WHEN l.latitude IS NOT NULL
                     AND l.longitude IS NOT NULL
                     AND student_location.latitude IS NOT NULL
                     AND student_location.longitude IS NOT NULL
                    THEN ROUND(
                        (
                            6371 * ACOS(
                                LEAST(1.0, GREATEST(-1.0,
                                    COS(RADIANS(student_location.latitude))
                                    * COS(RADIANS(l.latitude))
                                    * COS(
                                        RADIANS(l.longitude)
                                        - RADIANS(student_location.longitude)
                                    )
                                    + SIN(RADIANS(student_location.latitude))
                                    * SIN(RADIANS(l.latitude))
                                ))
                            )
                        )::numeric,
                        2
                    )
                    ELSE NULL
                END
            `;

            let query = `
                SELECT
                    l.listing_id,
                    l.title,
                    l.description,
                    l.address,
                    l.city,
                    l.price,
                    l.gender_policy,
                    l.latitude,
                    l.longitude,
                    l.house_rules,
                    l.is_available,
                    ${distanceExpression} AS distance_km,
                    landlord.full_name AS landlord_name,
                    COALESCE(
                        json_agg(
                            DISTINCT jsonb_build_object(
                                'image_id', li.image_id,
                                'image_url', li.image_url
                            )
                        ) FILTER (WHERE li.image_id IS NOT NULL),
                        '[]'
                    ) AS images
                FROM listings l
                JOIN users landlord
                    ON l.landlord_id = landlord.user_id
                LEFT JOIN listing_images li
                    ON l.listing_id = li.listing_id
                CROSS JOIN (
                    SELECT
                        $1::double precision AS latitude,
                        $2::double precision AS longitude
                ) student_location
                WHERE l.status = 'approved'
                  AND l.is_available = TRUE
            `;

            if (min_price !== undefined) {
                const price = Number(min_price);

                if (!Number.isFinite(price) || price < 0) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid minimum price"
                    });
                }

                values.push(price);
                query += ` AND l.price >= $${values.length}`;
            }

            if (max_price !== undefined) {
                const price = Number(max_price);

                if (!Number.isFinite(price) || price < 0) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid maximum price"
                    });
                }

                values.push(price);
                query += ` AND l.price <= $${values.length}`;
            }

            if (gender_policy !== undefined) {
                if (!["male", "female", "any"].includes(gender_policy)) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid gender policy"
                    });
                }

                values.push(gender_policy);
                query += ` AND l.gender_policy = $${values.length}`;
            }

            if (max_distance !== undefined) {
                values.push(Number(max_distance));

                query += `
                    AND l.latitude IS NOT NULL
                    AND l.longitude IS NOT NULL
                    AND (${distanceExpression}) <= $${values.length}
                `;
            }

            query += `
                GROUP BY
                    l.listing_id,
                    landlord.full_name,
                    student_location.latitude,
                    student_location.longitude
                ORDER BY l.created_at DESC
            `;

            const result = await pool.query(query, values);

            res.status(200).json({
                success: true,
                count: result.rows.length,
                listings: result.rows
            });

        } catch (error) {
            console.error("Student listings error:", error.message);

            res.status(500).json({
                success: false,
                message: "Failed to fetch listings"
            });
        }
    }
);

// ==========================================
// GET STUDENT FAVORITES
// ==========================================

router.get(
    "/favorites",
    authenticateToken,
    authorizeRoles("student"),
    async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT
                    f.favorite_id,
                    l.listing_id,
                    l.title,
                    l.description,
                    l.address,
                    l.city,
                    l.price,
                    l.gender_policy,
                    l.house_rules,
                    l.latitude,
                    l.longitude,
                    l.status,
                    u.full_name AS landlord_name,
                    COALESCE(
                        (
                            SELECT json_agg(
                                json_build_object(
                                    'image_id', li.image_id,
                                    'image_url', li.image_url
                                )
                            )
                            FROM listing_images li
                            WHERE li.listing_id = l.listing_id
                        ),
                        '[]'::json
                    ) AS images
                 FROM favorites f
                 JOIN listings l
                    ON f.listing_id = l.listing_id
                 JOIN users u
                    ON l.landlord_id = u.user_id
                 WHERE f.student_id = $1
                 ORDER BY f.created_at DESC`,
                [req.user.user_id]
            );

            res.json({
                success: true,
                count: result.rows.length,
                favorites: result.rows
            });

        } catch (error) {
            console.error(error.message);

            res.status(500).json({
                success: false,
                message: "Failed to fetch favorites"
            });
        }
    }
);

// ==========================================
// ADD FAVORITE
// ==========================================

router.post(
    "/favorites/:listingId",
    authenticateToken,
    authorizeRoles("student"),
    async (req, res) => {
        try {
            const { listingId } = req.params;

            const result = await pool.query(
                `INSERT INTO favorites (student_id, listing_id)
                 SELECT $1, listing_id
                 FROM listings
                 WHERE listing_id = $2
                   AND status = 'approved'
                   AND is_available = TRUE
                 ON CONFLICT (student_id, listing_id) DO NOTHING
                 RETURNING *`,
                [req.user.user_id, listingId]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Listing not found, unavailable, or already saved"
                });
            }

            res.status(201).json({
                success: true,
                message: "Added to favorites"
            });

        } catch (error) {
            console.error(error.message);

            res.status(500).json({
                success: false,
                message: "Failed to add favorite"
            });
        }
    }
);

// ==========================================
// REMOVE FAVORITE
// ==========================================

router.delete(
    "/favorites/:listingId",
    authenticateToken,
    authorizeRoles("student"),
    async (req, res) => {
        try {
            const result = await pool.query(
                `DELETE FROM favorites
                 WHERE student_id = $1 AND listing_id = $2
                 RETURNING *`,
                [req.params.listingId, req.user.user_id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Favorite not found"
                });
            }

            res.json({
                success: true,
                message: "Removed from favorites"
            });

        } catch (error) {
            console.error(error.message);

            res.status(500).json({
                success: false,
                message: "Failed to remove favorite"
            });
        }
    }
);

// ==========================================
// CREATE ROOM RESERVATION
// 20% Deposit + PostgreSQL + AWS Events
// ==========================================

router.post(
    "/reservations",
    authenticateToken,
    authorizeRoles("student"),
    async (req, res) => {
        let client;

        try {
            const { listing_id, start_date, end_date } = req.body;

            if (
                !Number.isInteger(Number(listing_id)) ||
                Number(listing_id) <= 0 ||
                !start_date ||
                !end_date
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Valid listing ID, start date, and end date are required"
                });
            }

            const isValidDate = (date) => {
                if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
                    return false;
                }

                const parsed = new Date(`${date}T00:00:00.000Z`);

                return (
                    !Number.isNaN(parsed.getTime()) &&
                    parsed.toISOString().slice(0, 10) === date
                );
            };

            if (!isValidDate(start_date) || !isValidDate(end_date)) {
                return res.status(400).json({
                    success: false,
                    message: "Start date and end date must be valid dates in YYYY-MM-DD format"
                });
            }

            if (end_date <= start_date) {
                return res.status(400).json({
                    success: false,
                    message: "End date must be after start date"
                });
            }

            const start = new Date(`${start_date}T00:00:00.000Z`);
            const end = new Date(`${end_date}T00:00:00.000Z`);

            const numberOfDays = Math.round(
                (end - start) / (1000 * 60 * 60 * 24)
            );

            client = await pool.connect();

            await client.query("BEGIN");

            // Serialize reservation requests for the same listing
            await client.query(
                "SELECT pg_advisory_xact_lock($1, $2)",
                [7412, Number(listing_id)]
            );

            // Get approved listing and monthly price
            const listing = await client.query(
                `SELECT listing_id, price
                 FROM listings
                 WHERE listing_id = $1
                   AND status = 'approved'
                   AND is_available = TRUE
                 FOR UPDATE`,
                [listing_id]
            );

            if (listing.rows.length === 0) {
                await client.query("ROLLBACK");

                return res.status(404).json({
                    success: false,
                    message: "Listing not found or unavailable"
                });
            }

            const monthlyPrice = Number(listing.rows[0].price);

            if (!Number.isFinite(monthlyPrice) || monthlyPrice <= 0) {
                await client.query("ROLLBACK");

                return res.status(400).json({
                    success: false,
                    message: "Invalid room price"
                });
            }

            // Calculate total, deposit, and remaining balance
            const totalAmount = Number(
                ((monthlyPrice / 30) * numberOfDays).toFixed(2)
            );

            const depositAmount = Number(
                (totalAmount * 0.20).toFixed(2)
            );

            const remainingBalance = Number(
                (totalAmount - depositAmount).toFixed(2)
            );

            // Check overlapping active reservations.
            // Unpaid reservations only block the room for 15 minutes.
            const overlappingReservations = await client.query(
                `SELECT reservation_id
                 FROM reservations
                 WHERE listing_id = $1
                   AND (
                       status IN ('pending', 'confirmed')
                       OR (
                           status = 'pending_payment'
                           AND created_at > NOW() - INTERVAL '15 minutes'
                       )
                   )
                   AND start_date < $3::date
                   AND COALESCE(end_date, 'infinity'::date) > $2::date
                 LIMIT 1`,
                [listing_id, start_date, end_date]
            );

            if (overlappingReservations.rows.length > 0) {
                await client.query("ROLLBACK");

                return res.status(409).json({
                    success: false,
                    message: "This room already has a reservation during the requested period"
                });
            }

            // Check unavailable periods
            const unavailablePeriod = await client.query(
                `SELECT period_id
                 FROM listing_unavailable_periods
                 WHERE listing_id = $1
                   AND start_date < $3::date
                   AND end_date >= $2::date
                 LIMIT 1`,
                [listing_id, start_date, end_date]
            );

            if (unavailablePeriod.rows.length > 0) {
                await client.query("ROLLBACK");

                return res.status(409).json({
                    success: false,
                    message: "The room is unavailable during the requested period"
                });
            }

            // Create reservation with pending_payment status
            const reservationResult = await client.query(
                `INSERT INTO reservations
                    (student_id, listing_id, start_date, end_date, status)
                 VALUES ($1, $2, $3, $4, 'pending_payment')
                 RETURNING *`,
                [
                    req.user.user_id,
                    listing_id,
                    start_date,
                    end_date
                ]
            );

            const reservation = reservationResult.rows[0];

            // Create pending deposit payment record
            const paymentResult = await client.query(
                `INSERT INTO payments
                    (reservation_id, payment_type, amount, currency, status)
                 VALUES ($1, 'deposit', $2, 'EGP', 'pending')
                 RETURNING *`,
                [
                    reservation.reservation_id,
                    depositAmount
                ]
            );

            const payment = paymentResult.rows[0];

            await client.query("COMMIT");

            // Record payment-pending event in DynamoDB
            let eventLogged = false;

            try {
                await recordBookingEvent({
                    reservationId: reservation.reservation_id,
                    listingId: reservation.listing_id,
                    studentId: reservation.student_id,
                    eventType: "PAYMENT_PENDING",
                    details: {
                        status: reservation.status,
                        payment_id: payment.payment_id,
                        deposit_amount: depositAmount,
                        total_amount: totalAmount,
                        start_date,
                        end_date,
                        source: "student_reservation_api"
                    }
                });

                eventLogged = true;

                console.log(
                    `DynamoDB event recorded for reservation ${reservation.reservation_id}`
                );

            } catch (dynamoError) {
                console.error(
                    "DynamoDB booking event error:",
                    dynamoError.message
                );
            }

            // Send event through API Gateway to Lambda
            let lambdaProcessed = false;
            let lambdaResponse = null;

            try {
                lambdaResponse = await sendBookingToLambda({
                    reservationId: reservation.reservation_id,
                    listingId: reservation.listing_id,
                    studentId: reservation.student_id,
                    eventType: "PAYMENT_PENDING"
                });

                lambdaProcessed = true;

                console.log(
                    `Lambda processed reservation ${reservation.reservation_id}`
                );

            } catch (lambdaError) {
                console.error(
                    "API Gateway / Lambda error:",
                    lambdaError.message
                );
            }

            return res.status(201).json({
                success: true,
                message: "Reservation created. Deposit payment is required.",
                reservation,
                payment: {
                    payment_id: payment.payment_id,
                    payment_type: payment.payment_type,
                    amount: depositAmount,
                    currency: "EGP",
                    status: payment.status
                },
                pricing: {
                    monthly_price: monthlyPrice,
                    number_of_days: numberOfDays,
                    total_amount: totalAmount,
                    deposit_percentage: 20,
                    deposit_amount: depositAmount,
                    remaining_percentage: 80,
                    remaining_balance: remainingBalance
                },
                event_logged: eventLogged,
                lambda_processed: lambdaProcessed,
                lambda_response: lambdaResponse
            });

        } catch (error) {
            if (client) {
                await client.query("ROLLBACK").catch(() => {});
            }

            console.error(
                "Create reservation error:",
                error.message
            );

            return res.status(500).json({
                success: false,
                message: "Failed to create reservation"
            });

        } finally {
            if (client) {
                client.release();
            }
        }
    }
);

// ==========================================
// GET STUDENT RESERVATIONS
// ==========================================

router.get(
    "/reservations",
    authenticateToken,
    authorizeRoles("student"),
    async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT
                    r.reservation_id,
                    r.start_date,
                    r.end_date,
                    r.status,
                    r.created_at,
                    l.listing_id,
                    l.title,
                    l.address,
                    l.price,
                    l.gender_policy
                 FROM reservations r
                 JOIN listings l
                    ON r.listing_id = l.listing_id
                 WHERE r.student_id = $1
                 ORDER BY r.created_at DESC`,
                [req.user.user_id]
            );

            res.json({
                success: true,
                count: result.rows.length,
                reservations: result.rows
            });

        } catch (error) {
            console.error("Fetch reservations error:", error.message);

            res.status(500).json({
                success: false,
                message: "Failed to fetch reservations"
            });
        }
    }
);

// ==========================================
// CANCEL PENDING RESERVATION
// ==========================================

router.patch(
    "/reservations/:reservationId/cancel",
    authenticateToken,
    authorizeRoles("student"),
    async (req, res) => {
        try {
            const result = await pool.query(
                `UPDATE reservations
                 SET status = 'cancelled'
                 WHERE reservation_id = $1
                   AND student_id = $2
                   AND status IN ('pending', 'pending_payment')
                 RETURNING *`,
                [req.params.reservationId, req.user.user_id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Pending reservation not found"
                });
            }

            res.json({
                success: true,
                message: "Reservation cancelled successfully",
                reservation: result.rows[0]
            });

        } catch (error) {
            console.error("Cancel reservation error:", error.message);

            res.status(500).json({
                success: false,
                message: "Failed to cancel reservation"
            });
        }
    }
);

module.exports = router;
