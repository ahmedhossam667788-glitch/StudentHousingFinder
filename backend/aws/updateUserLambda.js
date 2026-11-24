
require("dotenv").config();

const fs = require("fs");

const {
  LambdaClient,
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

async function updateLambda() {
  const zipFile = fs.readFileSync("./aws/userProcessor.zip");

  const result = await lambda.send(
    new UpdateFunctionCodeCommand({
      FunctionName: "StudentHousingUserProcessor",
      ZipFile: zipFile,
      Publish: true
    })
  );

  console.log("Lambda code updated successfully!");
  console.log("Function:", result.FunctionName);
  console.log("Status:", result.State);
  console.log("Last update status:", result.LastUpdateStatus);
}

updateLambda()
  .catch((error) => {
    console.error("Lambda update failed:", error);
    process.exitCode = 1;
  })
  .finally(() => lambda.destroy());
