exports.handler = async (event) => {
  console.log("Booking Processor Lambda started");

  try {
    const body = typeof event.body === "string"
      ? JSON.parse(event.body)
      : event.body || event;

    const {
      reservation_id,
      listing_id,
      student_id,
      event_type
    } = body;

    if (!reservation_id || !listing_id || !student_id || !event_type) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          success: false,
          message: "Missing required booking event fields"
        })
      };
    }

    const processedEvent = {
      reservation_id,
      listing_id,
      student_id,
      event_type,
      processed_at: new Date().toISOString(),
      processed: true
    };

    console.log("Processed booking event:", processedEvent);

    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        message: "Booking event processed successfully",
        data: processedEvent
      })
    };

  } catch (error) {
    console.error("Lambda processing error:", error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        success: false,
        message: "Internal Lambda error"
      })
    };
  }
};