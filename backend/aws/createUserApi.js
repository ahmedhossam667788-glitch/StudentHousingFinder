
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

async function createUserApi() {
  const apiName = "StudentHousingUserAPI";

  const existingApis = await client.send(new GetApisCommand({}));

  let api = existingApis.Items?.find(
    (item) => item.Name === apiName
  );

  if (!api) {
    api = await client.send(
      new CreateApiCommand({
        Name: apiName,
        ProtocolType: "HTTP",
        Description: "Student Housing User Events API",
      })
    );

    console.log("API created:", api.ApiId);
  } else {
    console.log("API already exists:", api.ApiId);
  }

  const integration = await client.send(
    new CreateIntegrationCommand({
      ApiId: api.ApiId,
      IntegrationType: "AWS_PROXY",
      IntegrationUri:
        "arn:aws:lambda:us-east-1:000000000000:function:StudentHousingUserProcessor",
      IntegrationMethod: "POST",
      PayloadFormatVersion: "2.0",
    })
  );

  console.log("Lambda integration created:", integration.IntegrationId);

  const route = await client.send(
    new CreateRouteCommand({
      ApiId: api.ApiId,
      RouteKey: "POST /user-events",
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

  const apiUrl =
    `http://${api.ApiId}.execute-api.localhost.floci.io:4566/user-events`;

  console.log("User Events API URL:", apiUrl);
}

createUserApi()
  .catch((error) => {
    console.error("User API creation failed:", error);
    process.exitCode = 1;
  })
  .finally(() => client.destroy());
