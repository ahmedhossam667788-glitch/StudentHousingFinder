
const express = require("express");
const bcrypt = require("bcrypt");
const pool = require("../config/db");
const { sendUserToLambda } = require("../aws/userApiService");

const router = express.Router();

// Register a new user
router.post("/register", async (req, res) => {
    try {
        const {
            full_name,
            email,
            password,
            role,
            university_id
        } = req.body;

        if (!full_name || !email || !password || !role) {
            return res.status(400).json({
                success: false,
                message: "Please fill in all required fields"
            });
        }

        if (!["student", "landlord"].includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user role"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters"
            });
        }

        if (role === "student" && !university_id) {
            return res.status(400).json({
                success: false,
                message: "Students must select a university"
            });
        }

        const existingUser = await pool.query(
            "SELECT user_id FROM users WHERE email = $1",
            [email.trim().toLowerCase()]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered"
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const result = await pool.query(
            `INSERT INTO users
            (full_name, email, password_hash, role, university_id)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING user_id, full_name, email, role, university_id`,
            [
                full_name.trim(),
                email.trim().toLowerCase(),
                passwordHash,
                role,
                role === "student" ? university_id : null
            ]
        );

        const newUser = result.rows[0];

        // Send user registration event to AWS Lambda
        try {
            await sendUserToLambda({
                userId: newUser.user_id,
                eventType: "USER_REGISTERED"
            });

            console.log("AWS user registration event sent successfully");

        } catch (awsError) {
            console.error(
                "AWS user registration event failed:",
                awsError.message
            );
        }

        return res.status(201).json({
            success: true,
            message: "Account created successfully",
            user: newUser
        });

    } catch (error) {
        console.error("Registration error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Registration failed"
        });
    }
});

// Login user
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const result = await pool.query(
            `SELECT user_id, full_name, email, password_hash,
                    role, university_id, account_status
             FROM users
             WHERE email = $1`,
            [email.trim().toLowerCase()]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const user = result.rows[0];

        const isPasswordValid = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        if (user.account_status !== "active") {
            return res.status(403).json({
                success: false,
                message: "Your account is suspended"
            });
        }

        const token = require("jsonwebtoken").sign(
            {
                user_id: user.user_id,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        delete user.password_hash;
        delete user.account_status;

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Login failed"
        });
    }
});

module.exports = router;
