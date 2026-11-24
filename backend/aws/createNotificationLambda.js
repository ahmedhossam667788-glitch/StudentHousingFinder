
require("dotenv").config();

const fs = require("fs");

const {
  LambdaClient,
  CreateFunctionCommand,
  GetFunctionCommand,
  UpdateFunctionCodeCommand
} = require("@aws-sdk/client-lambda");

const lambda = new LambdaClient({
  region: process.env.AWS_REGION || "us-east-1",
  endpoint: process.env.AWS_ENDPOINT_URL || "http://localhost:4566",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "test",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "test"
  }
});

async function createNotificationLambda() {
  try {
    const zipFile = fs.readFileSync("./aws/notificationProcessor.zip");
    const functionName = "StudentHousingNotificationProcessor";

    try {
      const existing = await lambda.send(
        new GetFunctionCommand({
          FunctionName: functionName
        })
      );

      console.log("Lambda already exists:", existing.Configuration.FunctionName);
      console.log("Updating Lambda code...");

      const updateResult = await lambda.send(
        new UpdateFunctionCodeCommand({
          FunctionName: functionName,
          ZipFile: zipFile
        })
      );

      console.log("Lambda code updated successfully!");
      console.log("Last Modified:", updateResult.LastModified);
      console.log("Code SHA256:", updateResult.CodeSha256);

    } catch (error) {
      if (error.name !== "ResourceNotFoundException") {
        throw error;
      }

      const result = await lambda.send(
        new CreateFunctionCommand({
          FunctionName: functionName,
          Runtime: "nodejs22.x",
          Role: "arn:aws:iam::000000000000:role/StudentHousingLambdaRole",
          Handler: "notificationProcessor.handler",
          Code: {
            ZipFile: zipFile
          },
          Timeout: 30,
          MemorySize: 128,
          Environment: {
            Variables: {
              AWS_REGION: process.env.AWS_REGION || "us-east-1",
              AWS_ENDPOINT_URL: "http://floci:4566",
              AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID || "test",
              AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY || "test"
            }
          }
        })
      );

      console.log("Notification Lambda created successfully!");
      console.log("Function:", result.FunctionName);
      console.log("ARN:", result.FunctionArn);
      console.log("State:", result.State);
    }

  } catch (error) {
    console.error("Notification Lambda update/create failed:", error);
  } finally {
    lambda.destroy();
  }
}

createNotificationLambda();
