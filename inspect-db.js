import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import pkg from "pg";
const { Client } = pkg;

async function run() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await client.connect();
    console.log("Successfully connected as supervisor_inspector on port 5432!");

    const tables = ["repair_requests", "sell_requests", "trade_in_requests"];
    for (const table of tables) {
      const res = await client.query(`SELECT count(*) FROM ${table}`);
      console.log(`Table "${table}": ${res.rows[0].count} total rows`);
    }
  } catch (err) {
    console.error("Database connection failed:", err.message);
  } finally {
    await client.end();
  }
}

run();
