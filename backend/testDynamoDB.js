
require("dotenv").config();

const { ScanCommand } = require("@aws-sdk/lib-dynamodb");
const { dynamoDB } = require("./aws/dynamoClient");

async function testDynamoDB() {
    try {
        const result = await dynamoDB.send(
            new ScanCommand({
                TableName: "BookingEvents"
            })
        );

        console.log("DynamoDB connected successfully!");
        console.log("Total events:", result.Count);
        console.log("Events:");

        console.table(
            (result.Items || []).map(event => ({
                reservation_id: event.reservation_id,
                listing_id: event.listing_id,
                student_id: event.student_id,
                event_type: event.event_type,
                created_at: event.created_at
            }))
        );

    } catch (error) {
        console.error("DynamoDB test failed:");
        console.error(error.message);
    }
}

testDynamoDB();
