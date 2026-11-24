
require("dotenv").config();

const {
  LambdaClient,
  InvokeCommand
} = require("@aws-sdk/client-lambda");

const lambda = new LambdaClient({
  region: process.env.AWS_REGION || "us-east-1",
  endpoint: process.env.AWS_ENDPOINT_URL || "http://localhost:4566",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "test",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "test"
  }
});

async function testLambda() {
  try {
    const testMessage = {
      Type: "Notification",
      MessageId: "manual-test-001",
      TopicArn: process.env.AWS_SNS_TOPIC_ARN,
      Subject: "Lambda Direct Test",
      Message: "Testing notification Lambda directly",
      Timestamp: new Date().toISOString()
    };

    const event = {
      Records: [
        {
          messageId: "sqs-test-001",
          body: JSON.stringify(testMessage)
        }
      ]
    };

    const result = await lambda.send(
      new InvokeCommand({
        FunctionName: "StudentHousingNotificationProcessor",
        InvocationType: "RequestResponse",
        LogType: "Tail",
        Payload: Buffer.from(JSON.stringify(event))
      })
    );

    console.log("Status Code:", result.StatusCode);
    console.log("Function Error:", result.FunctionError || "None");
    console.log(
      "Lambda Response:",
      Buffer.from(result.Payload || []).toString()
    );

    if (result.LogResult) {
      console.log(
        "\n========== LAMBDA LOGS ==========\n",
        Buffer.from(result.LogResult, "base64").toString(),
        "\n================================="
      );
    } else {
      console.log("No Lambda logs returned.");
    }

  } catch (error) {
    console.error("Lambda invocation failed:", error);
  } finally {
    lambda.destroy();
  }
}

testLambda();
