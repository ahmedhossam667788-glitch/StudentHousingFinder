const express = require("express");
const fs = require("fs");
const path = require("path");
const pool = require("../config/db");
const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const upload = require("../middleware/uploadMiddleware");

const router = express.Router();

const uploadDirectory = path.join(__dirname, "..", "uploads");

// Check that the listing belongs to the logged-in landlord
const verifyListingOwnership = async (req, res, next) => {
    try {
        const listingId = Number(req.params.listingId);

        if (!Number.isInteger(listingId) || listingId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid listing ID"
            });
        }

        const result = await pool.query(
            `SELECT listing_id
             FROM listings
             WHERE listing_id = $1 AND landlord_id = $2`,
            [listingId, req.user.user_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Listing not found or you do not own this listing"
            });
        }

        next();
    } catch (error) {
        console.error("Listing ownership error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to verify listing ownership"
        });
    }
};

// 1. VIEW PHOTOS FOR A LISTING
router.get(
    "/:listingId",
    authenticateToken,
    authorizeRoles("landlord"),
    verifyListingOwnership,
    async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT image_id, listing_id, image_url, created_at
                 FROM listing_images
                 WHERE listing_id = $1
                 ORDER BY image_id DESC`,
                [Number(req.params.listingId)]
            );

            res.status(200).json({
                success: true,
                count: result.rows.length,
                images: result.rows
            });
        } catch (error) {
            console.error("Get listing images error:", error.message);

            res.status(500).json({
                success: false,
                message: "Failed to retrieve listing images"
            });
        }
    }
);

// 2. UPLOAD PHOTOS
router.post(
    "/:listingId",
    authenticateToken,
    authorizeRoles("landlord"),
    verifyListingOwnership,
    upload.array("images", 10),
    async (req, res) => {
        const files = req.files || [];

        if (files.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please select at least one image"
            });
        }

        const client = await pool.connect();

        try {
            await client.query("BEGIN");

            const uploadedImages = [];

            for (const file of files) {
                const imageUrl = '/uploads/${file.filename}';

                const result = await client.query(
                    `INSERT INTO listing_images (listing_id, image_url)
                     VALUES ($1, $2)
                     RETURNING image_id, listing_id, image_url, created_at`,
                    [Number(req.params.listingId), imageUrl]
                );

                uploadedImages.push(result.rows[0]);
            }

            await client.query("COMMIT");

            res.status(201).json({
                success: true,
                message: "Images uploaded successfully",
                images: uploadedImages
            });
        } catch (error) {
            await client.query("ROLLBACK");

            for (const file of files) {
                fs.unlink(
                    path.join(uploadDirectory, file.filename),
                    () => {}
                );
            }

            console.error("Upload listing images error:", error.message);

            res.status(500).json({
                success: false,
                message: "Failed to upload images"
            });
        } finally {
            client.release();
        }
    }
);

// 3. DELETE A PHOTO
router.delete(
    "/:listingId/:imageId",
    authenticateToken,
    authorizeRoles("landlord"),
    verifyListingOwnership,
    async (req, res) => {
        try {
            const imageId = Number(req.params.imageId);

            if (!Number.isInteger(imageId) || imageId <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid image ID"
                });
            }

            const result = await pool.query(
                `DELETE FROM listing_images
                 WHERE image_id = $1 AND listing_id = $2
                 RETURNING *`,
                [imageId, Number(req.params.listingId)]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Image not found"
                });
            }

            const filename = path.basename(result.rows[0].image_url);
            const imagePath = path.join(uploadDirectory, filename);

            fs.unlink(imagePath, (error) => {
                if (error && error.code !== "ENOENT") {
                    console.error("Image file deletion error:", error.message);
                }
            });

            res.status(200).json({
                success: true,
                message: "Image deleted successfully"
            });
        } catch (error) {
            console.error("Delete listing image error:", error.message);

            res.status(500).json({
                success: false,
                message: "Failed to delete image"
            });
        }
    }
);

module.exports = router;