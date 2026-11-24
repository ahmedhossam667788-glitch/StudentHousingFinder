
require("dotenv").config();

const {
  DynamoDBClient,
  CreateTableCommand,
  DescribeTableCommand
} = require("@aws-sdk/client-dynamodb");

const dynamo = new DynamoDBClient({
  region: process.env.AWS_REGION || "us-east-1",
  endpoint: process.env.AWS_ENDPOINT_URL || "http://localhost:4566",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "test",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "test"
  }
});

async function createTable() {
  try {
    try {
      await dynamo.send(
        new DescribeTableCommand({
          TableName: "NotificationEvents"
        })
      );

      console.log("NotificationEvents table already exists.");
      return;
    } catch (error) {
      if (error.name !== "ResourceNotFoundException") {
        throw error;
      }
    }

    await dynamo.send(
      new CreateTableCommand({
        TableName: "NotificationEvents",
        AttributeDefinitions: [
          {
            AttributeName: "notification_id",
            AttributeType: "S"
          }
        ],
        KeySchema: [
          {
            AttributeName: "notification_id",
            KeyType: "HASH"
          }
        ],
        BillingMode: "PAY_PER_REQUEST"
      })
    );

    console.log("NotificationEvents table created successfully!");

  } catch (error) {
    console.error("Table creation failed:", error);
  } finally {
    dynamo.destroy();
  }
}

createTable();
