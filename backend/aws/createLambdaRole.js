
require("dotenv").config();

const {
  IAMClient,
  CreateRoleCommand,
  GetRoleCommand,
  PutRolePolicyCommand
} = require("@aws-sdk/client-iam");

const iam = new IAMClient({
  region: process.env.AWS_REGION || "us-east-1",
  endpoint: process.env.AWS_ENDPOINT_URL || "http://localhost:4566",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "test",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "test"
  }
});

async function createRole() {
  const roleName = "StudentHousingLambdaRole";

  let role;

  try {
    const existing = await iam.send(
      new GetRoleCommand({ RoleName: roleName })
    );

    role = existing.Role;
    console.log("IAM Role already exists:", role.Arn);

  } catch (error) {
    if (error.name !== "NoSuchEntityException") {
      throw error;
    }

    const result = await iam.send(
      new CreateRoleCommand({
        RoleName: roleName,
        AssumeRolePolicyDocument: JSON.stringify({
          Version: "2012-10-17",
          Statement: [{
            Effect: "Allow",
            Principal: {
              Service: "lambda.amazonaws.com"
            },
            Action: "sts:AssumeRole"
          }]
        }),
        Description: "Execution role for Student Housing Lambda"
      })
    );

    role = result.Role;
    console.log("IAM Role created:", role.Arn);
  }

  await iam.send(
    new PutRolePolicyCommand({
      RoleName: roleName,
      PolicyName: "BookingEventsDynamoDBAccess",
      PolicyDocument: JSON.stringify({
        Version: "2012-10-17",
        Statement: [{
          Effect: "Allow",
          Action: [
            "dynamodb:PutItem"
          ],
          Resource: [
  "arn:aws:dynamodb:us-east-1:000000000000:table/BookingEvents",
  "arn:aws:dynamodb:us-east-1:000000000000:table/UserEvents"
]
        }]
      })
    })
  );

  console.log("DynamoDB PutItem permission added successfully!");
}

createRole()
  .catch(error => {
    console.error("IAM Role setup failed:", error);
    process.exitCode = 1;
  })
  .finally(() => iam.destroy());
