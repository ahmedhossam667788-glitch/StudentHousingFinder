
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

async function testUserEvents() {
  try {
    const result = await client.send(
      new ScanCommand({
        TableName: "UserEvents"
      })
    );

    console.log("Total User Events:", result.Count);

    console.table(
      (result.Items || []).map(item => ({
        user_id: item.user_id?.N,
        event_type: item.event_type?.S,
        event_id: item.event_id?.S,
        created_at: item.created_at?.S
      }))
    );
  } catch (error) {
    console.error("Error reading UserEvents:", error.message);
  } finally {
    client.destroy();
  }
}

testUserEvents();
