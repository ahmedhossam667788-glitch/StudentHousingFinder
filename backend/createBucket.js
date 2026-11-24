
require("dotenv").config();

const s3 = require("./config/s3");
const { CreateBucketCommand } = require("@aws-sdk/client-s3");

async function createBucket() {
    try {
        await s3.send(
            new CreateBucketCommand({
                Bucket: process.env.S3_BUCKET
            })
        );

        console.log("S3 Bucket created successfully!");
    } catch (error) {
        if (error.name === "BucketAlreadyOwnedByYou") {
            console.log("S3 Bucket already exists!");
        } else {
            console.error("S3 Bucket error:", error.message);
            process.exitCode = 1;
        }
    }
}

createBucket();
