import "dotenv/config";
import { pool, initialiseDatabase } from "./db";

async function seed() {
  await initialiseDatabase();
  const categories = ["billing", "technical", "account", "general"];
  for (let i = 1; i <= 20000; i++) {
    await pool.query(
      `INSERT INTO tickets(subject, description, customer_email, status, category)
       VALUES($1, $2, $3, $4, $5)`,
      [
        `Sample ticket ${i}`,
        `Customer is asking for help with order reference ${i} and a product question.`,
        `customer${i}@example.test`,
        i % 3 === 0 ? "resolved" : "open",
        categories[i % categories.length]
      ]
    );
  }
  await pool.end();
}

seed().catch(async (error) => {
  console.error(error);
  await pool.end();
  process.exit(1);
});
