
require("dotenv").config();

const {
  LambdaClient,
  CreateEventSourceMappingCommand,
  ListEventSourceMappingsCommand
} = require("@aws-sdk/client-lambda");

const lambda = new LambdaClient({
  region: process.env.AWS_REGION || "us-east-1",
  endpoint: process.env.AWS_ENDPOINT_URL || "http://localhost:4566",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "test",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "test"
  }
});

async function connectNotificationLambda() {
  try {
    const functionName = "StudentHousingNotificationProcessor";
    const queueArn = process.env.AWS_SQS_QUEUE_ARN;

    if (!queueArn) {
      throw new Error("AWS_SQS_QUEUE_ARN is missing from .env");
    }

    const existing = await lambda.send(
      new ListEventSourceMappingsCommand({
        FunctionName: functionName,
        EventSourceArn: queueArn
      })
    );

    if (existing.EventSourceMappings?.length > 0) {
      console.log("SQS-Lambda mapping already exists!");
      console.log("UUID:", existing.EventSourceMappings[0].UUID);
      console.log("State:", existing.EventSourceMappings[0].State);
      return;
    }

    const result = await lambda.send(
      new CreateEventSourceMappingCommand({
        FunctionName: functionName,
        EventSourceArn: queueArn,
        BatchSize: 5,
        Enabled: true
      })
    );

    console.log("SQS connected to Lambda successfully!");
    console.log("Mapping UUID:", result.UUID);
    console.log("State:", result.State);

  } catch (error) {
    console.error("Lambda-SQS connection failed:", error);
  } finally {
    lambda.destroy();
  }
}

connectNotificationLambda();
