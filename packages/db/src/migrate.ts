import "dotenv/config";

import { migrate } from "drizzle-orm/node-postgres/migrator";

import { db, pool } from "./client.js";

async function main() {
  await migrate(db, { migrationsFolder: "drizzle/migrations" });
  await pool.end();
}

main().catch(async (error) => {
  console.error("Migration failed", error);
  await pool.end();
  process.exit(1);
});
