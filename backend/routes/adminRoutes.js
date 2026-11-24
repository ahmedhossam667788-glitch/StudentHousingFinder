
const express = require("express");
const pool = require("../config/db");
const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const { sendUserToLambda } = require("../aws/userApiService");
const { sendNotification } = require("../aws/notificationService");

const router = express.Router();

// ==========================================
// GET PENDING LISTINGS WITH IMAGES
// ==========================================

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

            return res.json({
                success: true,
                count: result.rows.length,
                listings: result.rows
            });
        } catch (error) {
            console.error("Admin pending listings error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to fetch pending listings"
            });
        }
    }
);

// ==========================================
// APPROVE LISTING
// ==========================================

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

            const listing = result.rows[0];

            // Save approval history
            await client.query(
                `INSERT INTO approval_history
                 (listing_id, admin_id, decision, reason)
                 VALUES ($1, $2, 'approved', $3)`,
                [
                    listing.listing_id,
                    req.user.user_id,
                    req.body?.reason || null
                ]
            );

            // Save notification for landlord
            await client.query(
                `INSERT INTO notifications
                 (user_id, listing_id, title, message)
                 VALUES ($1, $2, $3, $4)`,
                [
                    listing.landlord_id,
                    listing.listing_id,
                    "Listing Approved",
                    `Your listing "${listing.title}" has been approved.`
                ]
            );

            await client.query("COMMIT");

            // Publish SNS notification
            try {
                await sendNotification({
                    subject: "Listing Approved",
                    message: `Listing "${listing.title}" (ID: ${listing.listing_id}) was approved by an administrator.`
                });

                console.log(
                    "SNS listing approval notification sent successfully"
                );
            } catch (notificationError) {
                console.error(
                    "SNS listing approval notification failed:",
                    notificationError.message
                );
            }

            return res.status(200).json({
                success: true,
                message: "Listing approved successfully",
                listing
            });

        } catch (error) {
            try {
                await client.query("ROLLBACK");
            } catch (rollbackError) {
                console.error(
                    "Approve rollback error:",
                    rollbackError.message
                );
            }

            console.error("Approve listing error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to approve listing"
            });

        } finally {
            client.release();
        }
    }
);

// ==========================================
// REJECT LISTING
// ==========================================

router.patch(
    "/listings/:listingId/reject",
    authenticateToken,
    authorizeRoles("admin"),
    async (req, res) => {
        const { reason } = req.body || {};

        if (!reason || typeof reason !== "string" || !reason.trim()) {
            return res.status(400).json({
                success: false,
                message: "Rejection reason is required"
            });
        }

        const client = await pool.connect();

        try {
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

            const listing = result.rows[0];

            // Save rejection history
            await client.query(
                `INSERT INTO approval_history
                 (listing_id, admin_id, decision, reason)
                 VALUES ($1, $2, 'rejected', $3)`,
                [
                    listing.listing_id,
                    req.user.user_id,
                    reason.trim()
                ]
            );

            // Save notification for landlord
            await client.query(
                `INSERT INTO notifications
                 (user_id, listing_id, title, message)
                 VALUES ($1, $2, $3, $4)`,
                [
                    listing.landlord_id,
                    listing.listing_id,
                    "Listing Rejected",
                    `Your listing "${listing.title}" has been rejected. Reason: ${reason.trim()}`
                ]
            );

            await client.query("COMMIT");

            // Publish SNS notification
            try {
                await sendNotification({
                    subject: "Listing Rejected",
                    message: `Listing "${listing.title}" (ID: ${listing.listing_id}) was rejected by an administrator. Reason: ${reason.trim()}`
                });

                console.log(
                    "SNS listing rejection notification sent successfully"
                );
            } catch (notificationError) {
                console.error(
                    "SNS listing rejection notification failed:",
                    notificationError.message
                );
            }

            return res.status(200).json({
                success: true,
                message: "Listing rejected successfully",
                listing
            });

        } catch (error) {
            try {
                await client.query("ROLLBACK");
            } catch (rollbackError) {
                console.error(
                    "Reject rollback error:",
                    rollbackError.message
                );
            }

            console.error("Reject listing error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to reject listing"
            });

        } finally {
            client.release();
        }
    }
);

// ==========================================
// GET ALL USERS
// ==========================================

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

            return res.json({
                success: true,
                count: result.rows.length,
                users: result.rows
            });

        } catch (error) {
            console.error("Admin users error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to fetch users"
            });
        }
    }
);

// ==========================================
// CHANGE USER ROLE
// ==========================================

router.patch(
    "/users/:userId/role",
    authenticateToken,
    authorizeRoles("admin"),
    async (req, res) => {
        const userId = Number(req.params.userId);
        const { role: newRole } = req.body || {};

        const allowedRoles = ["student", "landlord"];

        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID"
            });
        }

        if (!allowedRoles.includes(newRole)) {
            return res.status(400).json({
                success: false,
                message: "Role must be student or landlord"
            });
        }

        const client = await pool.connect();

        try {
            await client.query("BEGIN");

            const userResult = await client.query(
                `SELECT user_id, role, account_status
                 FROM users
                 WHERE user_id = $1
                 FOR UPDATE`,
                [userId]
            );

            if (userResult.rows.length === 0) {
                await client.query("ROLLBACK");

                return res.status(404).json({
                    success: false,
                    message: "User not found"
                });
            }

            const oldRole = userResult.rows[0].role;
            const accountStatus = userResult.rows[0].account_status;

            if (oldRole === "admin") {
                await client.query("ROLLBACK");

                return res.status(403).json({
                    success: false,
                    message: "Admin roles cannot be changed"
                });
            }

            if (accountStatus === "deleted") {
                await client.query("ROLLBACK");

                return res.status(409).json({
                    success: false,
                    message: "Deleted accounts cannot be modified"
                });
            }

            if (oldRole === newRole) {
                await client.query("COMMIT");

                return res.status(200).json({
                    success: true,
                    message: "User already has this role"
                });
            }

            const updateResult = await client.query(
                `UPDATE users
                 SET role = $1
                 WHERE user_id = $2
                 RETURNING
                    user_id,
                    full_name,
                    email,
                    role,
                    account_status,
                    university_id`,
                [newRole, userId]
            );

            await client.query("COMMIT");

            try {
                await sendUserToLambda({
                    userId,
                    eventType: "USER_ROLE_CHANGED"
                });

                console.log("AWS user role change event sent successfully");

            } catch (awsError) {
                console.error(
                    "AWS user role change event failed:",
                    awsError.message
                );
            }

            return res.status(200).json({
                success: true,
                message: "User role updated successfully",
                previousRole: oldRole,
                user: updateResult.rows[0]
            });

        } catch (error) {
            try {
                await client.query("ROLLBACK");
            } catch (rollbackError) {
                console.error(
                    "Role update rollback error:",
                    rollbackError.message
                );
            }

            console.error("Role update error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to update user role"
            });

        } finally {
            client.release();
        }
    }
);

// ==========================================
// SOFT DELETE USER
// ==========================================

router.delete(
    "/users/:userId",
    authenticateToken,
    authorizeRoles("admin"),
    async (req, res) => {
        const userId = Number(req.params.userId);

        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID"
            });
        }

        const client = await pool.connect();

        try {
            await client.query("BEGIN");

            const userResult = await client.query(
                `SELECT user_id, full_name, email, role, account_status
                 FROM users
                 WHERE user_id = $1
                 FOR UPDATE`,
                [userId]
            );

            if (userResult.rows.length === 0) {
                await client.query("ROLLBACK");

                return res.status(404).json({
                    success: false,
                    message: "User not found"
                });
            }

            const user = userResult.rows[0];

            if (user.role === "admin") {
                await client.query("ROLLBACK");

                return res.status(403).json({
                    success: false,
                    message: "Admin accounts cannot be deleted"
                });
            }

            if (user.account_status === "deleted") {
                await client.query("ROLLBACK");

                return res.status(409).json({
                    success: false,
                    message: "User account is already deleted"
                });
            }

            const result = await client.query(
                `UPDATE users
                 SET account_status = 'deleted'
                 WHERE user_id = $1
                 RETURNING user_id, full_name, email, role, account_status`,
                [userId]
            );

            await client.query("COMMIT");

            try {
                await sendUserToLambda({
                    userId,
                    eventType: "USER_DELETED"
                });

                console.log("AWS user deletion event sent successfully");

            } catch (awsError) {
                console.error(
                    "AWS user deletion event failed:",
                    awsError.message
                );
            }

            return res.status(200).json({
                success: true,
                message: "User account deleted successfully",
                user: result.rows[0]
            });

        } catch (error) {
            try {
                await client.query("ROLLBACK");
            } catch (rollbackError) {
                console.error(
                    "Delete rollback error:",
                    rollbackError.message
                );
            }

            console.error("Delete user error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to delete user account"
            });

        } finally {
            client.release();
        }
    }
);

// ==========================================
// SUSPEND USER
// ==========================================

router.patch(
    "/users/:userId/suspend",
    authenticateToken,
    authorizeRoles("admin"),
    async (req, res) => {
        try {
            const userId = Number(req.params.userId);

            if (!Number.isInteger(userId) || userId <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid user ID"
                });
            }

            const result = await pool.query(
                `UPDATE users
                 SET account_status = 'suspended'
                 WHERE user_id = $1
                   AND role IN ('student', 'landlord')
                   AND account_status = 'active'
                 RETURNING user_id, full_name, email, role, account_status`,
                [userId]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Active student or landlord account not found"
                });
            }

            try {
                await sendUserToLambda({
                    userId,
                    eventType: "USER_SUSPENDED"
                });

                console.log("AWS user suspension event sent successfully");

            } catch (awsError) {
                console.error(
                    "AWS user suspension event failed:",
                    awsError.message
                );
            }

            return res.json({
                success: true,
                message: "User account suspended successfully",
                user: result.rows[0]
            });

        } catch (error) {
            console.error("Suspend user error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to suspend user"
            });
        }
    }
);

// ==========================================
// REACTIVATE USER
// ==========================================

router.patch(
    "/users/:userId/reactivate",
    authenticateToken,
    authorizeRoles("admin"),
    async (req, res) => {
        try {
            const userId = Number(req.params.userId);

            if (!Number.isInteger(userId) || userId <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid user ID"
                });
            }

            const result = await pool.query(
                `UPDATE users
                 SET account_status = 'active'
                 WHERE user_id = $1
                   AND role IN ('student', 'landlord')
                   AND account_status = 'suspended'
                 RETURNING user_id, full_name, email, role, account_status`,
                [userId]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Suspended student or landlord account not found"
                });
            }

            try {
                await sendUserToLambda({
                    userId,
                    eventType: "USER_REACTIVATED"
                });

                console.log("AWS user reactivation event sent successfully");

            } catch (awsError) {
                console.error(
                    "AWS user reactivation event failed:",
                    awsError.message
                );
            }

            return res.json({
                success: true,
                message: "User account reactivated successfully",
                user: result.rows[0]
            });

        } catch (error) {
            console.error("Reactivate user error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to reactivate user"
            });
        }
    }
);

// ==========================================
// GET LISTING APPROVAL HISTORY
// ==========================================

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

            return res.json({
                success: true,
                count: result.rows.length,
                history: result.rows
            });

        } catch (error) {
            console.error("Approval history error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to fetch approval history"
            });
        }
    }
);

// ==========================================
// GET ADMIN DASHBOARD STATISTICS
// ==========================================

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

            return res.json({
                success: true,
                stats: result.rows[0]
            });

        } catch (error) {
            console.error("Dashboard statistics error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to fetch dashboard statistics"
            });
        }
    }
);

module.exports = router;
