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
  const payload = {
    reservation_id: 7,
    listing_id: 4,
    student_id: 4,
    event_type: "BOOKING_CREATED"
  };

  const result = await lambda.send(
    new InvokeCommand({
      FunctionName: "StudentHousingBookingProcessor",
      InvocationType: "RequestResponse",
      Payload: Buffer.from(JSON.stringify({ body: payload }))
    })
  );

  console.log("Lambda Status:", result.StatusCode);
  console.log(
    "Lambda Response:",
    JSON.parse(Buffer.from(result.Payload).toString())
  );
}

testLambda()
  .catch(console.error)
  .finally(() => lambda.destroy());