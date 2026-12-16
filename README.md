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
