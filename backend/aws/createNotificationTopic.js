
require("dotenv").config();

const {
  SNSClient,
  CreateTopicCommand
} = require("@aws-sdk/client-sns");

const sns = new SNSClient({
  region: process.env.AWS_REGION || "us-east-1",
  endpoint: process.env.AWS_ENDPOINT_URL || "http://localhost:4566",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "test",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "test"
  }
});

async function createNotificationTopic() {
  try {
    const result = await sns.send(
      new CreateTopicCommand({
        Name: "StudentHousingNotifications"
      })
    );

    console.log("SNS Topic created successfully!");
    console.log("Topic ARN:", result.TopicArn);

  } catch (error) {
    console.error("SNS Topic creation failed:", error);
  } finally {
    sns.destroy();
  }
}

createNotificationTopic();
