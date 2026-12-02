import { app } from "./app";
import { env } from "./config/env";
import { pool } from "./db/client";

const start = async () => {
  try {
    await pool.query("select 1");
  } catch (error) {
    console.error(
      "\n[Retainly] Database tidak bisa dihubungi.\n" +
        "Pastikan Docker sudah jalan, lalu jalankan: docker compose up -d\n"
    );
    console.error(error);
    process.exit(1);
  }

  app.listen(env.PORT, () => {
    console.log(`[Retainly] API berjalan di http://localhost:${env.PORT}`);
    console.log(`[Retainly] Cek kesehatan: http://localhost:${env.PORT}/api/health`);
  });
};

void start();
