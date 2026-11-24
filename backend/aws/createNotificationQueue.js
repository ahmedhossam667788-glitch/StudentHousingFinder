
require("dotenv").config();

const {
  SQSClient,
  CreateQueueCommand,
  GetQueueAttributesCommand
} = require("@aws-sdk/client-sqs");

const sqs = new SQSClient({
  region: process.env.AWS_REGION || "us-east-1",
  endpoint: process.env.AWS_ENDPOINT_URL || "http://localhost:4566",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "test",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "test"
  }
});

async function createNotificationQueue() {
  try {
    const result = await sqs.send(
      new CreateQueueCommand({
        QueueName: "StudentHousingNotificationQueue"
      })
    );

    const attributes = await sqs.send(
      new GetQueueAttributesCommand({
        QueueUrl: result.QueueUrl,
        AttributeNames: ["QueueArn"]
      })
    );

    console.log("SQS Queue created successfully!");
    console.log("Queue URL:", result.QueueUrl);
    console.log("Queue ARN:", attributes.Attributes.QueueArn);

  } catch (error) {
    console.error("SQS Queue creation failed:", error);
  } finally {
    sqs.destroy();
  }
}

createNotificationQueue();
