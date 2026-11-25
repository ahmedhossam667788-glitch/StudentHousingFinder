const API_URL = process.env.BOOKING_API_URL;

async function sendBookingToLambda({
  reservationId,
  listingId,
  studentId,
  eventType = "BOOKING_CREATED",
}) {
  if (!API_URL) {
    console.warn("BOOKING_API_URL not set, skipping Lambda call");
    return { success: true, skipped: true };
  }

  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      reservation_id: Number(reservationId),
      listing_id: Number(listingId),
      student_id: Number(studentId),
      event_type: eventType,
    }),
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(
      result.message || `API Gateway error: ${response.status}`
    );
  }

  return result;
}

module.exports = { sendBookingToLambda };