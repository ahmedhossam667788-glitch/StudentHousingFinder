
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

exports.handler = async (event) => {
  console.log("User Processor Lambda started");

  try {
    const body = typeof event.body === "string"
      ? JSON.parse(event.body)
      : event.body || event;

    const { user_id, event_type } = body;

    const allowedEvents = [
      "USER_REGISTERED",
      "USER_UPDATED",
      "USER_DELETED",
      "USER_ROLE_CHANGED",
      "USER_SUSPENDED",
      "USER_REACTIVATED"
    ];

    if (!user_id || !allowedEvents.includes(event_type)) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          success: false,
          message: "Invalid user event data"
        })
      };
    }

    const now = new Date().toISOString();

    const processedEvent = {
      event_id: randomUUID(),
      user_id: Number(user_id),
      event_type,
      created_at: now,
      processed_at: now,
      processed: true
    };

    await dynamoDB.send(
      new PutCommand({
        TableName: "UserEvents",
        Item: processedEvent
      })
    );

    console.log("User event saved to DynamoDB:", processedEvent);

    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        message: "User event processed and saved successfully",
        data: processedEvent
      })
    };

  } catch (error) {
    console.error("User Lambda processing error:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        success: false,
        message: "Failed to process user event",
        error: error.message
      })
    };
  }
};
