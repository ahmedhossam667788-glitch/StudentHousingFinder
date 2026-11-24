
const {
  SNSClient,
  PublishCommand
} = require("@aws-sdk/client-sns");

const sns = new SNSClient({
  region: process.env.AWS_REGION || "us-east-1",
  endpoint: process.env.AWS_ENDPOINT_URL || "http://localhost:4566",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "test",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "test"
  }
});

async function sendNotification({ subject, message }) {
  const topicArn = process.env.AWS_SNS_TOPIC_ARN;

  if (!topicArn) {
    throw new Error("AWS_SNS_TOPIC_ARN is missing from .env");
  }

  if (!subject || !message) {
    throw new Error("Notification subject and message are required");
  }

  const result = await sns.send(
    new PublishCommand({
      TopicArn: topicArn,
      Subject: subject,
      Message: message
    })
  );

  console.log("SNS notification published successfully:", result.MessageId);

  return result;
}

module.exports = { sendNotification };
