# Retainly

Platform SaaS yang mengubah file transaksi e-commerce menjadi **keputusan retensi**: siapa pelanggan yang berisiko pergi, berapa nilai mereka, dan tindakan apa yang harus diambil.

> Proyek 1 — Startup SaaS & Pitching, Business Intelligence 2026
> Tim: Rambat & Aulia

**Stack:** Express + TypeScript · Drizzle ORM · PostgreSQL 16 (Docker) · React + Vite + Tailwind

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

### Akun demo

```
demo@retainly.id / retainly123
```

Seed otomatis mengimpor data contoh, jadi dashboard langsung terisi.

---

## Fitur

- **Import** — unggah CSV, validasi, dan ringkasan baris yang dibuang
- **Dashboard** — KPI retensi, tren pendapatan, sebaran segmen, prioritas win-back
- **Pelanggan** — pencarian, filter segmen/status, detail 360 + riwayat transaksi
- **Segmen** — RFM 5×5, status churn, retensi per kohort
- **Nilai Pelanggan** — distribusi CLV dan pelanggan bernilai tertinggi
- **Rekomendasi** — aksi per segmen + **export CSV** kontak & template WhatsApp

---

## Format CSV

Kolom **wajib**: `order_id`, `order_date`, `customer_id`, `total`
Kolom opsional: `customer_name`, `phone`, `product`, `qty`, `channel`, `status`

Contoh: [`backend/data/samples/template_transaksi.csv`](backend/data/samples/template_transaksi.csv) — juga bisa diunduh dari layar **Import**.

Baris tanpa kolom wajib, `total` ≤ 0, status `cancelled`/`returned`, dan `order_id` duplikat otomatis dibuang.

---

## Data demo

| File | Baris | Pelanggan |
|---|---|---|
| `demo_kecil.csv` | 211 | 80 |
| `demo_sedang.csv` | 2.875 | 1.100 |
| `demo_besar.csv` | 10.166 | 4.000 |

Seluruh data adalah **simulasi**, bukan data perusahaan nyata.

---

## Dokumentasi

- [Panduan developer](docs/DEVELOPMENT.md) — setup, arsitektur, endpoint, alur Git
- [Definisi metrik](docs/definisi-metrik.md) — rumus RFM, churn, retention, CLV
- [ERD](docs/ERD.md) — skema database dan relasi

---

## Catatan

- Churn bersifat **rule-based** (interval pembelian), bukan machine learning.
- Unggahan baru **menggantikan** seluruh data transaksi di workspace.
- `.env` tidak ikut di-commit; gunakan `.env.example` sebagai acuan.
