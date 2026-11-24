
require("dotenv").config();

const { sendNotification } = require("./notificationService");

async function testNotification() {
  try {
    await sendNotification({
      subject: "Student Housing Finder Test",
      message: "Your AWS SNS notification service is working successfully!"
    });

    console.log("Test notification sent successfully!");

  } catch (error) {
    console.error("Test notification failed:", error.message);
  }
}

testNotification();
