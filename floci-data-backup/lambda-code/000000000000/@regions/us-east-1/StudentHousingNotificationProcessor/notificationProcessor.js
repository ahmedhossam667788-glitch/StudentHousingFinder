
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  PutCommand
} = require("@aws-sdk/lib-dynamodb");
const { randomUUID } = require("crypto");

const dynamoClient = new DynamoDBClient({
  region: process.env.AWS_REGION || "us-east-1",
endpoint: "http://host.docker.internal:4566",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "test",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "test"
  }
});

const dynamoDB = DynamoDBDocumentClient.from(dynamoClient);

exports.handler = async (event) => {
  const records = event.Records || [];
  const failures = [];

  for (const record of records) {
    try {
      const snsMessage = JSON.parse(record.body);

      if (snsMessage.Type !== "Notification" || !snsMessage.Message) {
        throw new Error("Invalid SNS notification message");
      }

      const notification = {
        notification_id: randomUUID(),
        message_id: snsMessage.MessageId,
        subject: snsMessage.Subject || "Student Housing Notification",
        message: snsMessage.Message,
        topic_arn: snsMessage.TopicArn,
        created_at: snsMessage.Timestamp || new Date().toISOString(),
        processed_at: new Date().toISOString(),
        processed: true
      };

      await dynamoDB.send(
        new PutCommand({
          TableName: "NotificationEvents",
          Item: notification
        })
      );

      console.log("Notification saved successfully:", notification.notification_id);

    } catch (error) {
      console.error("Notification processing failed:", error);

      failures.push({
        itemIdentifier: record.messageId,
        errorMessage: error.message,
        errorName: error.name
      });
    }
  }

  return { batchItemFailures: failures };
};
