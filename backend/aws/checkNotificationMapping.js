
require("dotenv").config();

const {
  LambdaClient,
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

async function checkMapping() {
  try {
    const result = await lambda.send(
      new ListEventSourceMappingsCommand({
        FunctionName: "StudentHousingNotificationProcessor"
      })
    );

    console.dir(result.EventSourceMappings, {
      depth: null
    });

  } catch (error) {
    console.error("Mapping check failed:", error);
  } finally {
    lambda.destroy();
  }
}

checkMapping();
