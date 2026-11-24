
const express = require("express");
const pool = require("../config/db");
const authenticateToken = require("../middleware/authMiddleware");

const router = express.Router();

// Get notifications for the logged-in user
router.get("/", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.user_id;

        const result = await pool.query(
            `SELECT
                notification_id,
                user_id,
                listing_id,
                title,
                message,
                is_read,
                created_at
             FROM notifications
             WHERE user_id = $1
             ORDER BY created_at DESC`,
            [userId]
        );

        return res.json({
            success: true,
            count: result.rows.length,
            notifications: result.rows
        });

    } catch (error) {
        console.error("Get notifications error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch notifications"
        });
    }
});

// Mark a notification as read
router.patch("/:notificationId/read", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.user_id;
        const { notificationId } = req.params;

        const result = await pool.query(
            `UPDATE notifications
             SET is_read = TRUE
             WHERE notification_id = $1
               AND user_id = $2
             RETURNING notification_id, is_read`,
            [notificationId, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }

        return res.json({
            success: true,
            message: "Notification marked as read",
            notification: result.rows[0]
        });

    } catch (error) {
        console.error("Mark notification as read error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to mark notification as read"
        });
    }
});

module.exports = router;
