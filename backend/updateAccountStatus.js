require("dotenv").config();

const pool = require("./config/db");

async function updateAccountStatusConstraint() {
  try {
    await pool.query(`
      ALTER TABLE users
      DROP CONSTRAINT users_account_status_check
    `);

    await pool.query(`
      ALTER TABLE users
      ADD CONSTRAINT users_account_status_check
      CHECK (account_status IN ('active', 'suspended', 'deleted'))
    `);

    console.log("Account status constraint updated successfully.");
  } catch (error) {
    console.error("Constraint update failed:", error.message);
  } finally {
    await pool.end();
  }
}

updateAccountStatusConstraint();
