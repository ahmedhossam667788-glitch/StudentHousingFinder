
require("dotenv").config();

const {
  recordBookingEvent,
  getBookingEvents,
} = require("./bookingEventService");

async function test() {
  try {
    const event = await recordBookingEvent({
      reservationId: 1,
      listingId: 1,
      studentId: 1,
      eventType: "BOOKING_CREATED",
      details: {
        source: "test",
        status: "pending",
      },
    });

    console.log("Event saved successfully:");
    console.log(event);

    const events = await getBookingEvents();

    console.log("\nBooking events retrieved:");
    console.log(events);
  } catch (error) {
    console.error("Test failed:", error.message);
    process.exitCode = 1;
  }
}

test().finally(() => {
  require("./dynamoClient").client.destroy();
});
