import path from "node:path";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, pool } from "./client";

async function main() {
  const migrationsFolder = path.resolve(process.cwd(), "drizzle");
  await migrate(db, { migrationsFolder });
  console.log("[Retainly] Migrasi database selesai");
}

main()
  .catch((error) => {
    console.error("[Retainly] Migrasi database gagal", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
