require("dotenv").config();
const pool = require("./config/db");

async function checkListing() {
  try {
    const result = await pool.query(`
      SELECT listing_id, landlord_id, title, status
      FROM listings
      WHERE listing_id = 2
    `);

    console.table(result.rows);
  } catch (error) {
    console.error(error);
  } finally {
    await pool.end();
  }
}

checkListing();