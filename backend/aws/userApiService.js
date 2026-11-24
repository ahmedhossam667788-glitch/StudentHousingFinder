
const API_URL = process.env.USER_API_URL;

async function sendUserToLambda({ userId, eventType }) {
  if (!API_URL) {
    throw new Error("USER_API_URL is missing from .env");
  }

  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      user_id: Number(userId),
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

module.exports = { sendUserToLambda };
