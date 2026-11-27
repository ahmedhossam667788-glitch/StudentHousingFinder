
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  PutCommand
} = require("@aws-sdk/lib-dynamodb");

const { randomUUID } = require("crypto");

const dynamoClient = new DynamoDBClient({
  region: process.env.AWS_REGION || "us-east-1",
  endpoint: process.env.AWS_ENDPOINT_URL || "http://floci:4566",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "test",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "test"
  }
});

const dynamoDB = DynamoDBDocumentClient.from(dynamoClient);

const TABLE_NAME = "BookingEvents";

exports.handler = async (event) => {
  console.log("Booking Processor Lambda started");

  try {
    const body = typeof event.body === "string"
      ? JSON.parse(event.body)
      : event.body || event;

    const {
      reservation_id,
      listing_id,
      student_id,
      event_type
    } = body;

    if (!reservation_id || !listing_id || !student_id || !event_type) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          success: false,
          message: "Missing required booking event fields"
        })
      };
    }

    const now = new Date().toISOString();

    const processedEvent = {
      event_id: randomUUID(),
      reservation_id: Number(reservation_id),
      listing_id: Number(listing_id),
      student_id: Number(student_id),
      event_type,
      details: {},
      created_at: now,
      processed_at: now,
      processed: true
    };

    // Save event in DynamoDB
    await dynamoDB.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: processedEvent
      })
    );

    console.log("Booking event saved to DynamoDB:", processedEvent);

    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        message: "Booking event processed and saved successfully",
        data: processedEvent
      })
    };

  } catch (error) {
    console.error("Lambda processing error:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        success: false,
        message: "Failed to process or save booking event",
        error: error.message
      })
    };
  }
};
