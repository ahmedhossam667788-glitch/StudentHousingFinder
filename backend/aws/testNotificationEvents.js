
require("dotenv").config();

const {
  DynamoDBClient,
  ScanCommand
} = require("@aws-sdk/client-dynamodb");

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || "us-east-1",
  endpoint: process.env.AWS_ENDPOINT_URL || "http://localhost:4566",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "test",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "test"
  }
});

async function testNotificationEvents() {
  try {
    const result = await client.send(
      new ScanCommand({
        TableName: "NotificationEvents"
      })
    );

    console.log("Total Notification Events:", result.Count);

    console.table(
      (result.Items || []).map(item => ({
        notification_id: item.notification_id?.S,
        message_id: item.message_id?.S,
        subject: item.subject?.S,
        message: item.message?.S,
        processed: item.processed?.BOOL
      }))
    );

  } catch (error) {
    console.error("Error reading NotificationEvents:", error);
  } finally {
    client.destroy();
  }
}

testNotificationEvents();
