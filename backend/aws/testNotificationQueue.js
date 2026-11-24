require("dotenv").config();

const {
  SQSClient,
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

async function checkQueue() {
  try {
    const result = await sqs.send(
      new GetQueueAttributesCommand({
        QueueUrl: process.env.AWS_SQS_QUEUE_URL,
        AttributeNames: [
          "ApproximateNumberOfMessages",
          "ApproximateNumberOfMessagesNotVisible"
        ]
      })
    );

    console.log("Queue Attributes:");
    console.log(result.Attributes);

  } catch (error) {
    console.error("Queue check failed:", error.message);
  } finally {
    sqs.destroy();
  }
}

checkQueue();