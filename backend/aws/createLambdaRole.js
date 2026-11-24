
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

  try {
    const existing = await iam.send(
      new GetRoleCommand({ RoleName: roleName })
    );

    console.log("IAM Role already exists:", existing.Role.Arn);

  } catch (error) {
    if (error.name !== "NoSuchEntityException") throw error;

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

    console.log("IAM Role created:", result.Role.Arn);
  }

  // Existing DynamoDB permissions
  await iam.send(new PutRolePolicyCommand({
    RoleName: roleName,
    PolicyName: "BookingEventsDynamoDBAccess",
    PolicyDocument: JSON.stringify({
      Version: "2012-10-17",
      Statement: [{
        Effect: "Allow",
        Action: ["dynamodb:PutItem"],
        Resource: [
          "arn:aws:dynamodb:us-east-1:000000000000:table/BookingEvents",
          "arn:aws:dynamodb:us-east-1:000000000000:table/UserEvents"
        ]
      }]
    })
  }));

  // NotificationEvents DynamoDB permission
  await iam.send(new PutRolePolicyCommand({
    RoleName: roleName,
    PolicyName: "NotificationEventsDynamoDBAccess",
    PolicyDocument: JSON.stringify({
      Version: "2012-10-17",
      Statement: [{
        Effect: "Allow",
        Action: ["dynamodb:PutItem"],
        Resource:
          "arn:aws:dynamodb:us-east-1:000000000000:table/NotificationEvents"
      }]
    })
  }));

  // SQS permissions
  await iam.send(new PutRolePolicyCommand({
    RoleName: roleName,
    PolicyName: "NotificationQueueAccess",
    PolicyDocument: JSON.stringify({
      Version: "2012-10-17",
      Statement: [{
        Effect: "Allow",
        Action: [
          "sqs:ReceiveMessage",
          "sqs:DeleteMessage",
          "sqs:GetQueueAttributes"
        ],
        Resource:
          "arn:aws:sqs:us-east-1:000000000000:StudentHousingNotificationQueue"
      }]
    })
  }));

  // CloudWatch Logs permissions
  await iam.send(new PutRolePolicyCommand({
    RoleName: roleName,
    PolicyName: "LambdaCloudWatchLogsAccess",
    PolicyDocument: JSON.stringify({
      Version: "2012-10-17",
      Statement: [{
        Effect: "Allow",
        Action: [
          "logs:CreateLogGroup",
          "logs:CreateLogStream",
          "logs:PutLogEvents"
        ],
        Resource: "*"
      }]
    })
  }));

  console.log("Existing DynamoDB permissions preserved!");
  console.log("NotificationEvents permission added!");
  console.log("SQS permissions added!");
  console.log("CloudWatch Logs permissions added!");
}

createRole()
  .catch(error => {
    console.error("IAM Role setup failed:", error);
    process.exitCode = 1;
  })
  .finally(() => iam.destroy());
