import "dotenv/config";
import { readFile } from "node:fs/promises";
import { eventConfig } from "../src/config/event.config";
import { getPool, withTransaction } from "../src/db/client";

async function migrate() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");
  const schema = await readFile(new URL("../src/db/schema.sql", import.meta.url), "utf8");
  const pool = getPool();
  await pool.query(schema);

  if (eventConfig.seatCount === null) {
    console.log("Schema migrated. Inventory seeding skipped while seatCount is To Be Announced.");
    return;
  }

  await withTransaction(async (client) => {
    await client.query(
      `INSERT INTO event_inventory (event_id, total_seats)
       VALUES ($1, $2)
       ON CONFLICT (event_id) DO NOTHING`,
      [eventConfig.id, eventConfig.seatCount],
    );
    const current = await client.query<{ total_seats: number; confirmed_seats: number; held_seats: number }>(
      "SELECT total_seats, confirmed_seats, held_seats FROM event_inventory WHERE event_id = $1 FOR UPDATE",
      [eventConfig.id],
    );
    const inventory = current.rows[0];
    if (!inventory) throw new Error("Inventory row could not be created.");
    if (eventConfig.seatCount! < inventory.confirmed_seats + inventory.held_seats) {
      throw new Error("New seatCount is below confirmed + active held seats. Refusing an unsafe reduction.");
    }
    await client.query(
      "UPDATE event_inventory SET total_seats = $2, updated_at = now() WHERE event_id = $1",
      [eventConfig.id, eventConfig.seatCount],
    );
  });
  console.log(`Schema migrated and ${eventConfig.id} inventory synchronized to ${eventConfig.seatCount} seats.`);
}

migrate()
  .catch((error: unknown) => {
    console.error("Migration failed:", error instanceof Error ? error.message : "unknown error");
    process.exitCode = 1;
  })
  .finally(() => getPool().end());
