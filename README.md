# Retainly

Platform SaaS yang mengubah file transaksi e-commerce menjadi **keputusan retensi**: siapa pelanggan yang berisiko pergi, berapa nilai mereka, dan tindakan apa yang harus diambil.

---

## Menjalankan

Prasyarat: **Node.js 20+** dan **Docker Desktop** (WSL2 aktif di Windows).

```bash
docker compose up -d

cd backend
npm install
cp .env.example .env          # Windows: Copy-Item .env.example .env
npm run db:push
npm run db:seed
npm run dev                   # http://localhost:4000

cd ../frontend
npm install
npm run dev                   # http://localhost:5173
```

Database Retainly berjalan di port **5434** agar tidak bentrok dengan proyek lain di port 5433.

---

## Produksi Azure

Retainly sudah berjalan di:

**https://app-retainly-kelompok03.azurewebsites.net**

Arsitektur produksi:

| Komponen | Nilai |
|---|---|
| Subscription | `rrrambatsigma` |
| Resource group | `rg-retainly-prod` |
| Region | `indonesiacentral` |
| App Service | Linux, Node 24 LTS, plan `asp-retainly-prod` (B1) |
| Database | PostgreSQL Flexible Server `pg-retainly-kelompok03` (B1ms, v16), database `retainly` |
| Frontend | Build Vite disajikan oleh backend dari folder `public` |
| Health check | `/api/health` |

Frontend dan API memakai origin yang sama, sehingga frontend tetap memanggil `/api` tanpa konfigurasi CORS tambahan. Password database dan `JWT_SECRET` hanya disimpan sebagai App Service application settings, bukan di repository. Pastikan application settings berisi `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, dan `CORS_ORIGIN` berisi URL App Service.

### Migrasi database

Di App Service, migrasi dijalankan dengan runtime Drizzle (tanpa `drizzle-kit`/esbuild). `npm start` dan `backend/start-production.sh` sama-sama menjalankan `node dist/db/migrate.js` sebelum `node dist/server.js`, sehingga migrasi baru otomatis diterapkan setiap restart/deploy. Pastikan startup command App Service memakai `npm start` (default) atau `sh start-production.sh`.

Seed demo bersifat idempotent dan dijalankan manual saat boot pertama atau bila diperlukan:

```bash
node dist/db/seed.js
```

Migrasi dari mesin lokal bisa memakai `npm run db:migrate`.

Firewall PostgreSQL hanya mengizinkan **Azure services** (`0.0.0.0`). Tidak ada IP lokal yang dibuka.

### Deploy berikutnya

Workflow `.github/workflows/deploy-api.yml` berjalan saat push ke `main` (atau manual `workflow_dispatch`). Workflow menjalankan migrasi + unit/integration test backend dengan PostgreSQL, build frontend, build backend, lalu deploy ke App Service. Setelah deploy, App Service menjalankan migrasi database sebelum server baru melayani request.

Tambahkan repository secret berikut sebelum memakai workflow:

```text
AZURE_WEBAPP_PUBLISH_PROFILE
```

Nilai secret diambil dari Azure Portal → App Service → **Get publish profile**. Tanpa secret tersebut, deploy bisa dilakukan manual dengan zip deploy dari laptop.

### Akun demo

```text
Email    : kelompok03@retainly.id
Password : retainly123
```

Seed bersifat idempotent; jangan unggah CSV uji ke workspace demo karena impor akan mengganti seluruh dataset workspace tersebut.

### Rollback

- App Service menyimpan riwayat deployment. Pilih deployment terakhir yang sehat dari **Deployment Center**, atau deploy ulang zip sebelumnya.
- Migrasi database bersifat forward-only. Sebelum perubahan skema besar, buat backup PostgreSQL atau restore ke titik waktu (PITR) yang tersedia.
- Budget alert `budget-retainly-monthly` dipasang pada resource group dengan ambang 80% aktual dan 100% forecast dari **$30/bulan**.

---

## Fitur

- **Import** — unggah CSV, preview, pemetaan kolom, validasi per baris, ringkasan error/warning
- **Dashboard** — 6 KPI, tren pendapatan, komposisi segmen, status churn, insight, prioritas win-back
- **Pelanggan** — pencarian, filter segmen/status, detail 360 + riwayat transaksi
- **Segmentasi & CLV** — filter segmen/status, RFM 5×5, status churn, distribusi CLV, retensi & kohort
- **Rekomendasi** — aksi per segmen + export CSV kontak & template WhatsApp
- **Paket & Harga** — katalog paket Free/Starter/Growth/Pro dengan aktivasi simulasi (mode demo, pembayaran belum aktif), meter penggunaan, dan batas unggahan/jumlah pelanggan saat impor

---

## Data demo

| File | Baris | Pelanggan |
|---|---|---|
| `demo_kecil.csv` | 211 | 80 |
| `demo_sedang.csv` | 2.875 | 1.100 |
| `demo_besar.csv` | 10.166 | 4.000 |
| `sample_retainly.csv` | 53 | 16 |

Seluruh data adalah **simulasi**, bukan data perusahaan nyata.

---

## Dokumentasi

- [Panduan developer](docs/DEVELOPMENT.md) — setup, akun demo, format CSV, endpoint, alur Git
- [Dokumentasi API](docs/api.md) — auth, endpoint, contoh request/response, settings
- [Definisi metrik](docs/definisi-metrik.md) — rumus RFM, churn, retention, CLV
- [Checklist R1–R6 & A1–A6](docs/checklist-r1-r6-a1-a6.md) — status implementasi
- [ERD](docs/ERD.md) — skema database dan relasi
