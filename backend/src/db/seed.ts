import "dotenv/config";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import fs from "node:fs";
import path from "node:path";
import { db, pool } from "./client";
import { DEFAULT_SETTINGS, recommendations, users, workspaces } from "./schema";
import { importTransactions } from "../services/import.service";
import { RECOMMENDATION_RULES } from "../services/recommendation";

const DEMO_EMAIL = "kelompok03@retainly.id";
const DEMO_PASSWORD = "retainly123";
const DEMO_WORKSPACE = "Kelompok03";
const SAMPLE_FILE = "demo_sedang.csv";

async function ensureRecommendations(workspaceId: string) {
  await db
    .insert(recommendations)
    .values(
      RECOMMENDATION_RULES.map((rule) => ({
        workspaceId,
        segment: rule.segment,
        title: rule.title,
        action: rule.action,
        channel: rule.channel,
        template: rule.template,
        priority: rule.priority,
      }))
    )
    .onConflictDoNothing();
}

async function main() {
  const [existingUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, DEMO_EMAIL))
    .limit(1);

  let workspaceId: string;

  if (existingUser) {
    const [workspace] = await db
      .select()
      .from(workspaces)
      .where(eq(workspaces.ownerId, existingUser.id))
      .limit(1);

    if (!workspace) {
      throw new Error(
        `Akun ${DEMO_EMAIL} ada, tetapi workspace-nya tidak ditemukan.`
      );
    }

    workspaceId = workspace.id;
    if (workspace.plan !== "growth") {
      await db
        .update(workspaces)
        .set({ plan: "growth" })
        .where(eq(workspaces.id, workspace.id));
      console.log("Paket workspace demo dikembalikan ke Growth.");
    }
    console.log(`Akun demo sudah ada: ${DEMO_EMAIL}`);
  } else {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

    const created = await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({ email: DEMO_EMAIL, passwordHash })
        .returning({ id: users.id });

      if (!user) {
        throw new Error("Gagal membuat akun demo.");
      }

      const [workspace] = await tx
        .insert(workspaces)
        .values({
          name: DEMO_WORKSPACE,
          ownerId: user.id,
          settings: DEFAULT_SETTINGS,
          plan: "growth",
        })
        .returning({ id: workspaces.id });

      if (!workspace) {
        throw new Error("Gagal membuat workspace demo.");
      }

      return workspace.id;
    });

    workspaceId = created;
    console.log(`Akun demo dibuat: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  }

  await ensureRecommendations(workspaceId);

  const count = (
    await pool.query<{ count: string }>(
      "select count(*)::text as count from customers where workspace_id = $1",
      [workspaceId]
    )
  ).rows[0]?.count ?? "0";

  if (Number(count) > 0) {
    console.log(`Workspace sudah berisi ${count} pelanggan. Impor data demo dilewati.`);
  } else {
    const samplePath = path.resolve(process.cwd(), "data", "samples", SAMPLE_FILE);

    if (!fs.existsSync(samplePath)) {
      console.warn(`File contoh tidak ditemukan: ${samplePath}`);
    } else {
      const summary = await importTransactions(
        workspaceId,
        SAMPLE_FILE,
        fs.readFileSync(samplePath),
        DEFAULT_SETTINGS,
        "growth"
      );
      console.log(
        `Data demo diimpor: ${summary.validCount} baris valid, ${summary.customers} pelanggan.`
      );
    }
  }

  console.log("\nSelesai. Login dengan:");
  console.log(`  Email    : ${DEMO_EMAIL}`);
  console.log(`  Password : ${DEMO_PASSWORD}\n`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
