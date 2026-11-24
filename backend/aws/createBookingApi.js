
require("dotenv").config();

const {
  ApiGatewayV2Client,
  CreateApiCommand,
  CreateIntegrationCommand,
  CreateRouteCommand,
  CreateStageCommand,
  GetApisCommand,
} = require("@aws-sdk/client-apigatewayv2");

const client = new ApiGatewayV2Client({
  region: process.env.AWS_REGION || "us-east-1",
  endpoint: process.env.AWS_ENDPOINT_URL || "http://localhost:4566",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "test",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "test",
  },
});

async function createBookingApi() {
  const apiName = "StudentHousingBookingAPI";

  // Avoid creating duplicate APIs
  const existingApis = await client.send(new GetApisCommand({}));

  let api = existingApis.Items?.find(
    (item) => item.Name === apiName
  );

  if (!api) {
    api = await client.send(
      new CreateApiCommand({
        Name: apiName,
        ProtocolType: "HTTP",
        Description: "Student Housing Booking Events API",
      })
    );

    console.log("API created:", api.ApiId);
  } else {
    console.log("API already exists:", api.ApiId);
  }

  const functionArn =
    "arn:aws:lambda:us-east-1:000000000000:function:StudentHousingBookingProcessor";

  const integration = await client.send(
    new CreateIntegrationCommand({
      ApiId: api.ApiId,
      IntegrationType: "AWS_PROXY",
      IntegrationUri: functionArn,
      IntegrationMethod: "POST",
      PayloadFormatVersion: "2.0",
    })
  );

  console.log("Lambda integration created:", integration.IntegrationId);

  const route = await client.send(
    new CreateRouteCommand({
      ApiId: api.ApiId,
      RouteKey: "POST /booking-events",
      Target: `integrations/${integration.IntegrationId}`,
    })
  );

  console.log("Route created:", route.RouteKey);

  await client.send(
    new CreateStageCommand({
      ApiId: api.ApiId,
      StageName: "$default",
      AutoDeploy: true,
    })
  );

  console.log("Default stage created successfully!");

  console.log("API ID:", api.ApiId);
  console.log(
    "API URL:",
    `http://${api.ApiId}.execute-api.localhost.floci.io:4566/booking-events`
  );
}

createBookingApi()
  .catch((error) => {
    console.error("API Gateway creation failed:", error);
  })
  .finally(() => client.destroy());
