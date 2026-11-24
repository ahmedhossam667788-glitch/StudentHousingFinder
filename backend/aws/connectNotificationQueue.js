
require("dotenv").config();

const {
  SQSClient,
  SetQueueAttributesCommand
} = require("@aws-sdk/client-sqs");

const {
  SNSClient,
  SubscribeCommand
} = require("@aws-sdk/client-sns");

const sqs = new SQSClient({
  region: process.env.AWS_REGION || "us-east-1",
  endpoint: process.env.AWS_ENDPOINT_URL || "http://localhost:4566",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "test",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "test"
  }
});

const sns = new SNSClient({
  region: process.env.AWS_REGION || "us-east-1",
  endpoint: process.env.AWS_ENDPOINT_URL || "http://localhost:4566",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "test",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "test"
  }
});

async function connectQueue() {
  try {
    const topicArn = process.env.AWS_SNS_TOPIC_ARN;
    const queueUrl = process.env.AWS_SQS_QUEUE_URL;
    const queueArn = process.env.AWS_SQS_QUEUE_ARN;

    if (!topicArn || !queueUrl || !queueArn) {
      throw new Error("SNS or SQS configuration is missing from .env");
    }

    const queuePolicy = {
      Version: "2012-10-17",
      Statement: [
        {
          Sid: "AllowSNSPublish",
          Effect: "Allow",
          Principal: {
            Service: "sns.amazonaws.com"
          },
          Action: "sqs:SendMessage",
          Resource: queueArn,
          Condition: {
            ArnEquals: {
              "aws:SourceArn": topicArn
            }
          }
        }
      ]
    };

    await sqs.send(
      new SetQueueAttributesCommand({
        QueueUrl: queueUrl,
        Attributes: {
          Policy: JSON.stringify(queuePolicy)
        }
      })
    );

    console.log("SQS queue policy configured successfully!");

    const result = await sns.send(
      new SubscribeCommand({
        TopicArn: topicArn,
        Protocol: "sqs",
        Endpoint: queueArn
      })
    );

    console.log("SNS subscription created successfully!");
    console.log("Subscription ARN:", result.SubscriptionArn);

  } catch (error) {
    console.error("SNS-SQS connection failed:", error);
  } finally {
    sqs.destroy();
    sns.destroy();
  }
}

connectQueue();
