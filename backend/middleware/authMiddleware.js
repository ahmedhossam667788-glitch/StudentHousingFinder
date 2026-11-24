
const jwt = require("jsonwebtoken");
const pool = require("../config/db");

const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Access denied. Token required."
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const result = await pool.query(
            `SELECT account_status
             FROM users
             WHERE user_id = $1`,
            [decoded.user_id]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "User account not found"
            });
        }

        if (result.rows[0].account_status !== "active") {
            return res.status(403).json({
                success: false,
                message: "Your account is suspended or deleted"
            });
        }

        req.user = decoded;
        next();

    } catch (error) {
        console.error("Authentication error:", error.message);

        return res.status(403).json({
            success: false,
            message: "Invalid token or authentication failed"
        });
    }
};

module.exports = authenticateToken;
