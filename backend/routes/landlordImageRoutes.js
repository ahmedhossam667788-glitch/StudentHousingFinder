
const express = require("express");
const crypto = require("crypto");
const pool = require("../config/db");
const s3 = require("../config/s3");

const {
    PutObjectCommand,
    DeleteObjectCommand
} = require("@aws-sdk/client-s3");

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const upload = require("../middleware/uploadMiddleware");

const router = express.Router();

router.use(authenticateToken, authorizeRoles("landlord"));

// ==========================================
// CREATE NEW LISTING
// ==========================================

router.post("/listings", async (req, res) => {
    try {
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

        // Validate required fields
        if (
            !title?.trim() ||
            !address?.trim() ||
            !city?.trim() ||
            price === undefined ||
            latitude === undefined ||
            longitude === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required listing details"
            });
        }

        const numericPrice = Number(price);
        const numericLatitude = Number(latitude);
        const numericLongitude = Number(longitude);

        if (
            !Number.isFinite(numericPrice) ||
            numericPrice <= 0 ||
            !Number.isFinite(numericLatitude) ||
            !Number.isFinite(numericLongitude) ||
            numericLatitude < -90 ||
            numericLatitude > 90 ||
            numericLongitude < -180 ||
            numericLongitude > 180
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid price or location coordinates"
            });
        }

        const allowedPolicies = ["any", "male", "female"];

        if (!allowedPolicies.includes(gender_policy)) {
            return res.status(400).json({
                success: false,
                message: "Invalid gender policy"
            });
        }

        const result = await pool.query(
            `INSERT INTO listings (
                landlord_id,
                title,
                description,
                address,
                city,
                price,
                gender_policy,
                latitude,
                longitude,
                house_rules,
                status,
                is_available
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'pending', TRUE)
            RETURNING *`,
            [
                req.user.user_id,
                title.trim(),
                description || null,
                address.trim(),
                city.trim(),
                numericPrice,
                gender_policy,
                numericLatitude,
                numericLongitude,
                house_rules || null
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Listing created successfully and is pending admin approval",
            listing: result.rows[0]
        });

    } catch (error) {
        console.error("Create listing error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to create listing"
        });
    }
});

const allowedTypes = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
};

const ownsListing = async (listingId, landlordId) => {
    const result = await pool.query(
        `SELECT listing_id
         FROM listings
         WHERE listing_id = $1 AND landlord_id = $2`,
        [listingId, landlordId]
    );

    return result.rows.length > 0;
};

// GET: View listing images
router.get("/listings/:listingId/images", async (req, res) => {
    try {
        const listingId = Number(req.params.listingId);

        if (!Number.isInteger(listingId) || listingId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid listing ID"
            });
        }

        if (!(await ownsListing(listingId, req.user.user_id))) {
            return res.status(404).json({
                success: false,
                message: "Listing not found"
            });
        }

        const result = await pool.query(
            `SELECT image_id, image_url, created_at
             FROM listing_images
             WHERE listing_id = $1
             ORDER BY created_at DESC`,
            [listingId]
        );

        res.status(200).json({
            success: true,
            count: result.rows.length,
            images: result.rows
        });
    } catch (error) {
        console.error("Get listing images:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to retrieve images"
        });
    }
});

// POST: Upload up to 5 images to S3
router.post(
    "/listings/:listingId/images",
    upload.array("images", 5),
    async (req, res) => {
        const uploadedKeys = [];

        try {
            const listingId = Number(req.params.listingId);

            if (!Number.isInteger(listingId) || listingId <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid listing ID"
                });
            }

            if (!(await ownsListing(listingId, req.user.user_id))) {
                return res.status(404).json({
                    success: false,
                    message: "Listing not found"
                });
            }

            if (!req.files || req.files.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Please upload at least one image"
                });
            }

            const client = await pool.connect();

            try {
                await client.query("BEGIN");

                const savedImages = [];

                for (const file of req.files) {
                    const extension = allowedTypes[file.mimetype];

                    if (!extension) {
                        throw new Error("Unsupported image type");
                    }

                    const key = `listings/${listingId}/${crypto.randomUUID()}.${extension}`;

                    await s3.send(
                        new PutObjectCommand({
                            Bucket: process.env.S3_BUCKET,
                            Key: key,
                            Body: file.buffer,
                            ContentType: file.mimetype
                        })
                    );

                    uploadedKeys.push(key);

                    const imageUrl =
                        `${process.env.AWS_ENDPOINT_URL}/${process.env.S3_BUCKET}/${key}`;

                    const result = await client.query(
                        `INSERT INTO listing_images (listing_id, image_url)
                         VALUES ($1, $2)
                         RETURNING image_id, image_url, created_at`,
                        [listingId, imageUrl]
                    );

                    savedImages.push(result.rows[0]);
                }

                await client.query("COMMIT");

                res.status(201).json({
                    success: true,
                    message: "Images uploaded successfully",
                    images: savedImages
                });
            } catch (error) {
                await client.query("ROLLBACK");

                for (const key of uploadedKeys) {
                    await s3.send(
                        new DeleteObjectCommand({
                            Bucket: process.env.S3_BUCKET,
                            Key: key
                        })
                    );
                }

                throw error;
            } finally {
                client.release();
            }
        } catch (error) {
            console.error("Upload listing images:", error.message);
            res.status(500).json({
                success: false,
                message: "Failed to upload images"
            });
        }
    }
);

// DELETE: Remove an image from S3 and database
router.delete("/listings/:listingId/images/:imageId", async (req, res) => {
    try {
        const listingId = Number(req.params.listingId);
        const imageId = Number(req.params.imageId);

        if (
            !Number.isInteger(listingId) || listingId <= 0 ||
            !Number.isInteger(imageId) || imageId <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid listing or image ID"
            });
        }

        if (!(await ownsListing(listingId, req.user.user_id))) {
            return res.status(404).json({
                success: false,
                message: "Listing not found"
            });
        }

        const result = await pool.query(
            `SELECT image_url
             FROM listing_images
             WHERE image_id = $1 AND listing_id = $2`,
            [imageId, listingId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Image not found"
            });
        }

        const prefix =
            `${process.env.AWS_ENDPOINT_URL}/${process.env.S3_BUCKET}/`;

        if (!result.rows[0].image_url.startsWith(prefix)) {
            return res.status(400).json({
                success: false,
                message: "Image is not stored in the configured S3 bucket"
            });
        }

        const key = result.rows[0].image_url.slice(prefix.length);

        await s3.send(
            new DeleteObjectCommand({
                Bucket: process.env.S3_BUCKET,
                Key: key
            })
        );

        await pool.query(
            `DELETE FROM listing_images
             WHERE image_id = $1 AND listing_id = $2`,
            [imageId, listingId]
        );

        res.status(200).json({
            success: true,
            message: "Image deleted successfully"
        });
    } catch (error) {
        console.error("Delete listing image:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to delete image"
        });
    }
});

module.exports = router;
