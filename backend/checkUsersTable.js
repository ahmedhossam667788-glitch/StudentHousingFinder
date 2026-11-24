
require("dotenv").config();

const pool = require("./config/db");

async function checkConstraints() {
  try {
    const result = await pool.query(`
      SELECT
        conname AS constraint_name,
        pg_get_constraintdef(oid) AS definition
      FROM pg_constraint
      WHERE conrelid = 'users'::regclass
      ORDER BY conname
    `);

    console.table(result.rows);
  } catch (error) {
    console.error(error);
  } finally {
    await pool.end();
  }
}

checkConstraints();
