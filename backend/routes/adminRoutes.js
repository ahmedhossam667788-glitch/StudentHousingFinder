
const express = require("express");
const pool = require("../config/db");
const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// Get pending listings

 // Get pending listings with their images
router.get(
    "/listings/pending",
    authenticateToken,
    authorizeRoles("admin"),
    async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT
                    l.*,
                    u.full_name AS landlord_name,
                    u.email AS landlord_email,
                    COALESCE(
                        (
                            SELECT json_agg(
                                json_build_object(
                                    'image_id', li.image_id,
                                    'image_url', li.image_url
                                )
                                ORDER BY li.created_at DESC
                            )
                            FROM listing_images li
                            WHERE li.listing_id = l.listing_id
                        ),
                        '[]'::json
                    ) AS images
                 FROM listings l
                 JOIN users u ON l.landlord_id = u.user_id
                 WHERE l.status = 'pending'
                 ORDER BY l.created_at ASC`
            );

            res.json({
                success: true,
                count: result.rows.length,
                listings: result.rows
            });

        } catch (error) {
            console.error("Admin pending listings error:", error.message);

            res.status(500).json({
                success: false,
                message: "Failed to fetch pending listings"
            });
        }
    }
);


// Approve a listing
router.patch(
    "/listings/:listingId/approve",
    authenticateToken,
    authorizeRoles("admin"),
    async (req, res) => {
        const client = await pool.connect();

        try {
            await client.query("BEGIN");

            const result = await client.query(
                `UPDATE listings
                 SET status = 'approved',
                     updated_at = CURRENT_TIMESTAMP
                 WHERE listing_id = $1
                   AND status = 'pending'
                 RETURNING *`,
                [req.params.listingId]
            );

            if (result.rows.length === 0) {
                await client.query("ROLLBACK");

                return res.status(404).json({
                    success: false,
                    message: "Pending listing not found"
                });
            }

            await client.query(
                `INSERT INTO approval_history
                 (listing_id, admin_id, decision, reason)
                 VALUES ($1, $2, 'approved', $3)`,
                [
                    req.params.listingId,
                    req.user.user_id,
                    req.body.reason || null
                ]
            );

            await client.query("COMMIT");

            res.json({
                success: true,
                message: "Listing approved successfully",
                listing: result.rows[0]
            });

        } catch (error) {
            await client.query("ROLLBACK");

            console.error("Approve listing error:", error.message);

            res.status(500).json({
                success: false,
                message: "Failed to approve listing"
            });

        } finally {
            client.release();
        }
    }
);

// Reject a listing
router.patch(
    "/listings/:listingId/reject",
    authenticateToken,
    authorizeRoles("admin"),
    async (req, res) => {
        const client = await pool.connect();

        try {
            const { reason } = req.body;

            if (!reason || !reason.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Rejection reason is required"
                });
            }

            await client.query("BEGIN");

            const result = await client.query(
                `UPDATE listings
                 SET status = 'rejected',
                     updated_at = CURRENT_TIMESTAMP
                 WHERE listing_id = $1
                   AND status = 'pending'
                 RETURNING *`,
                [req.params.listingId]
            );

            if (result.rows.length === 0) {
                await client.query("ROLLBACK");

                return res.status(404).json({
                    success: false,
                    message: "Pending listing not found"
                });
            }

            await client.query(
                `INSERT INTO approval_history
                 (listing_id, admin_id, decision, reason)
                 VALUES ($1, $2, 'rejected', $3)`,
                [
                    req.params.listingId,
                    req.user.user_id,
                    reason.trim()
                ]
            );

            await client.query("COMMIT");

            res.json({
                success: true,
                message: "Listing rejected successfully",
                listing: result.rows[0]
            });

        } catch (error) {
            await client.query("ROLLBACK");

            console.error("Reject listing error:", error.message);

            res.status(500).json({
                success: false,
                message: "Failed to reject listing"
            });

        } finally {
            client.release();
        }
    }
);
// Get all users
router.get(
    "/users",
    authenticateToken,
    authorizeRoles("admin"),
    async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT
                    u.user_id,
                    u.full_name,
                    u.email,
                    u.role,
                    u.account_status,
                    u.created_at,
                    un.university_name
                 FROM users u
                 LEFT JOIN universities un
                    ON u.university_id = un.university_id
                 ORDER BY u.created_at DESC`
            );

            res.json({
                success: true,
                count: result.rows.length,
                users: result.rows
            });

        } catch (error) {
            console.error("Admin users error:", error.message);

            res.status(500).json({
                success: false,
                message: "Failed to fetch users"
            });
        }
    }
);
// Suspend a user account
router.patch(
    "/users/:userId/suspend",
    authenticateToken,
    authorizeRoles("admin"),
    async (req, res) => {
        try {
            const result = await pool.query(
                `UPDATE users
                 SET account_status = 'suspended'
                 WHERE user_id = $1
                   AND role IN ('student', 'landlord')
                   AND account_status = 'active'
                 RETURNING user_id, full_name, email, role, account_status`,
                [req.params.userId]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Active student or landlord account not found"
                });
            }

            res.json({
                success: true,
                message: "User account suspended successfully",
                user: result.rows[0]
            });

        } catch (error) {
            console.error("Suspend user error:", error.message);

            res.status(500).json({
                success: false,
                message: "Failed to suspend user"
            });
        }
    }
);
// Reactivate a suspended user account
router.patch(
    "/users/:userId/reactivate",
    authenticateToken,
    authorizeRoles("admin"),
    async (req, res) => {
        try {
            const result = await pool.query(
                `UPDATE users
                 SET account_status = 'active'
                 WHERE user_id = $1
                   AND role IN ('student', 'landlord')
                   AND account_status = 'suspended'
                 RETURNING user_id, full_name, email, role, account_status`,
                [req.params.userId]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Suspended student or landlord account not found"
                });
            }

            res.json({
                success: true,
                message: "User account reactivated successfully",
                user: result.rows[0]
            });

        } catch (error) {
            console.error("Reactivate user error:", error.message);

            res.status(500).json({
                success: false,
                message: "Failed to reactivate user"
            });
        }
    }
);
// Get listing approval history
router.get(
    "/approval-history",
    authenticateToken,
    authorizeRoles("admin"),
    async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT
                    ah.approval_id,
                    ah.listing_id,
                    l.title AS listing_title,
                    ah.admin_id,
                    u.full_name AS admin_name,
                    ah.decision,
                    ah.reason,
                    ah.created_at
                 FROM approval_history ah
                 JOIN listings l
                    ON ah.listing_id = l.listing_id
                 JOIN users u
                    ON ah.admin_id = u.user_id
                 ORDER BY ah.created_at DESC`
            );

            res.json({
                success: true,
                count: result.rows.length,
                history: result.rows
            });

        } catch (error) {
            console.error("Approval history error:", error.message);

            res.status(500).json({
                success: false,
                message: "Failed to fetch approval history"
            });
        }
    }
);
// Get admin dashboard statistics
router.get(
    "/dashboard/stats",
    authenticateToken,
    authorizeRoles("admin"),
    async (req, res) => {
        try {
            const result = await pool.query(`
                SELECT
                    (SELECT COUNT(*) FROM users) AS total_users,
                    (SELECT COUNT(*) FROM users WHERE role = 'student') AS total_students,
                    (SELECT COUNT(*) FROM users WHERE role = 'landlord') AS total_landlords,
                    (SELECT COUNT(*) FROM listings) AS total_listings,
                    (SELECT COUNT(*) FROM listings WHERE status = 'pending') AS pending_listings,
                    (SELECT COUNT(*) FROM listings WHERE status = 'approved') AS approved_listings,
                    (SELECT COUNT(*) FROM listings WHERE status = 'rejected') AS rejected_listings,
                    (SELECT COUNT(*) FROM reservations) AS total_reservations
            `);

            res.json({
                success: true,
                stats: result.rows[0]
            });

        } catch (error) {
            console.error("Dashboard statistics error:", error.message);

            res.status(500).json({
                success: false,
                message: "Failed to fetch dashboard statistics"
            });
        }
    }
);
module.exports = router;