
require("dotenv").config();

const fs = require("fs");

const {
  LambdaClient,
  CreateFunctionCommand,
  GetFunctionCommand,
} = require("@aws-sdk/client-lambda");

const lambda = new LambdaClient({
  region: process.env.AWS_REGION || "us-east-1",
  endpoint: process.env.AWS_ENDPOINT_URL || "http://localhost:4566",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "test",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "test",
  },
});

async function createLambda() {
  const functionName = "StudentHousingUserProcessor";

  try {
    const existing = await lambda.send(
      new GetFunctionCommand({
        FunctionName: functionName,
      })
    );

    console.log(
      "Lambda already exists:",
      existing.Configuration.FunctionArn
    );
    return;
  } catch (error) {
    if (error.name !== "ResourceNotFoundException") {
      throw error;
    }
  }

  const zipFile = fs.readFileSync("./aws/userProcessor.zip");

  const result = await lambda.send(
    new CreateFunctionCommand({
      FunctionName: functionName,
      Runtime: "nodejs22.x",
      Role: "arn:aws:iam::000000000000:role/StudentHousingLambdaRole",
      Handler: "userProcessor.handler",
      Code: {
        ZipFile: zipFile,
      },
      Description: "Processes Student Housing user events",
      Timeout: 15,
      MemorySize: 128,
      Publish: true,
    })
  );

  console.log("Lambda created successfully!");
  console.log("Function ARN:", result.FunctionArn);
}

createLambda()
  .catch((error) => {
    console.error("Lambda creation failed:", error);
    process.exitCode = 1;
  })
  .finally(() => lambda.destroy());
