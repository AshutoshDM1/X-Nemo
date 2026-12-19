import { randomUUID } from "node:crypto";
import { db, pool } from "../client.js";
import { user } from "../schema/index.js";

/**
 * Starter database seeder
 */
export async function seed() {
  console.log("🌱 [Seed] Starting database seeding...\n");

  try {
    console.log("👥 [Seed] Seeding sample user...");
    await db
      .insert(user)
      .values({
        id: randomUUID(),
        name: "Demo User",
        email: "demo@example.com",
        emailVerified: false,
      })
      .onConflictDoNothing();

    console.log("🎉 [Seed] Seeding completed successfully!\n");
  } catch (error) {
    console.error("❌ [Seed] Error occurred during database seeding:", error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

// Execute seed script if run directly
seed().catch((err) => {
  console.error("Fatal seed error:", err);
  process.exit(1);
});
