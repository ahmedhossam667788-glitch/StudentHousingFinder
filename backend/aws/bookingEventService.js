
const { PutCommand, ScanCommand } = require("@aws-sdk/lib-dynamodb");
const { dynamoDB } = require("./dynamoClient");
const { randomUUID } = require("crypto");

const TABLE_NAME = "BookingEvents";

async function recordBookingEvent({
  reservationId,
  listingId,
  studentId,
  eventType,
  details = {},
}) {
  const event = {
    event_id: randomUUID(),
    reservation_id: Number(reservationId),
    listing_id: Number(listingId),
    student_id: Number(studentId),
    event_type: eventType,
    details,
    created_at: new Date().toISOString(),
  };

  await dynamoDB.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: event,
    })
  );

  return event;
}

async function getBookingEvents(limit = 50) {
  const result = await dynamoDB.send(
    new ScanCommand({
      TableName: TABLE_NAME,
      Limit: limit,
    })
  );

  return result.Items || [];
}

module.exports = {
  recordBookingEvent,
  getBookingEvents,
};
