
require("dotenv").config();

const {
  CreateTableCommand,
  DescribeTableCommand,
} = require("@aws-sdk/client-dynamodb");

const { client } = require("./dynamoClient");

async function createTable() {
  try {
    try {
      await client.send(
        new DescribeTableCommand({
          TableName: "BookingEvents",
        })
      );

      console.log("BookingEvents table already exists.");
      return;
    } catch (error) {
      if (error.name !== "ResourceNotFoundException") {
        throw error;
      }
    }

    const result = await client.send(
      new CreateTableCommand({
        TableName: "BookingEvents",
        KeySchema: [
          { AttributeName: "event_id", KeyType: "HASH" },
        ],
        AttributeDefinitions: [
          { AttributeName: "event_id", AttributeType: "S" },
        ],
        BillingMode: "PAY_PER_REQUEST",
      })
    );

    console.log("BookingEvents table created:", result.TableDescription.TableName);
  } catch (error) {
    console.error("DynamoDB error:", error.message);
    process.exitCode = 1;
  } finally {
    client.destroy();
  }
}

createTable();
