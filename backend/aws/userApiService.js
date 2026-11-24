
async function sendUserToLambda({ userId, eventType }) {
  const apiUrl = process.env.USER_API_URL;

  if (!apiUrl) {
    throw new Error("USER_API_URL is missing from .env");
  }

  try {
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        user_id: Number(userId),
        event_type: eventType,
      }),
    });

    const responseText = await response.text();

    let result;

    try {
      result = JSON.parse(responseText);
    } catch {
      throw new Error(
        `Invalid API response: ${responseText}`
      );
    }

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || `API Gateway error: ${response.status}`
      );
    }

    console.log("AWS User Event sent successfully:", {
      userId,
      eventType,
      eventId: result.data?.event_id,
    });

    return result;

  } catch (error) {
    console.error("AWS User Event Error:", error.message);
    throw error;
  }
}

module.exports = { sendUserToLambda };
