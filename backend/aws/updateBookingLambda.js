
require("dotenv").config();

const fs = require("fs");
const {
  LambdaClient,
  UpdateFunctionCodeCommand,
  GetFunctionCommand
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
  const functionName = "StudentHousingBookingProcessor";

  const zipFile = fs.readFileSync("./aws/bookingProcessor.zip");

  const existing = await lambda.send(
    new GetFunctionCommand({
      FunctionName: functionName
    })
  );

  console.log("Existing Lambda found:", existing.Configuration.FunctionArn);

  await lambda.send(
    new UpdateFunctionCodeCommand({
      FunctionName: functionName,
      ZipFile: zipFile,
      Publish: true
    })
  );

  console.log("Lambda code updated successfully!");
}

updateLambda()
  .catch(error => {
    console.error("Lambda update failed:", error);
    process.exitCode = 1;
  })
  .finally(() => lambda.destroy());
