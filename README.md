# Retainly

Platform SaaS untuk membantu seller e-commerce mengubah data transaksi menjadi **keputusan retensi**: siapa pelanggan yang berisiko tidak kembali, berapa nilai mereka, dan tindakan apa yang harus diambil.

> Proyek 1 — Startup SaaS & Pitching, Business Intelligence 2026
> Tim: Rambat & Aulia

---

## Apa yang dilakukan aplikasi ini

```
CSV transaksi → validasi & pembersihan → RFM + churn + CLV
→ dashboard → rekomendasi per segmen → export daftar kontak & template pesan
```

Tujuh layar utama:

| Layar | Fungsi |
|---|---|
| Login / Register | Satu akun = satu workspace |
| Import | Unggah CSV, lihat ringkasan validasi |
| Dashboard | KPI, tren pendapatan, sebaran segmen, pelanggan berisiko |
| Pelanggan | Cari, filter, paginasi, detail 360 |
| Segmen | Kartu segmen, grid RFM, retensi per kohort |
| Nilai Pelanggan | Distribusi CLV dan pelanggan bernilai tertinggi |
| Rekomendasi | Tindakan per segmen + export CSV kontak & pesan |

---

## Stack

- **Backend:** Node.js + Express + TypeScript
- **ORM:** Drizzle ORM
- **Database:** PostgreSQL 16 (Docker, port `5433`)
- **Frontend:** React + Vite + TypeScript + Tailwind CSS + Recharts
- **Auth:** JWT + bcrypt

---

## Prasyarat

- Node.js 20+
- Docker Desktop (dengan WSL2 aktif di Windows)

---

## Menjalankan dari nol

```bash
# 1. Nyalakan database
docker compose up -d

# 2. Backend
cd backend
npm install
cp .env.example .env        # Windows: Copy-Item .env.example .env
npm run db:push
npm run db:seed
npm run dev                 # http://localhost:4000

# 3. Frontend (terminal baru)
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

Buka **http://localhost:5173**.

### Akun demo

```
Email    : demo@retainly.id
Password : retainly123
```

Seed otomatis mengimpor `backend/data/samples/demo_sedang.csv` sehingga dashboard langsung berisi data.

---

## Perintah

### Backend

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Jalankan API dengan auto-reload |
| `npm run build` | Kompilasi TypeScript ke `dist/` |
| `npm run start` | Jalankan hasil build |
| `npm run typecheck` | Cek tipe tanpa build |
| `npm run db:generate` | Buat file migrasi SQL dari schema |
| `npm run db:push` | Sinkronkan schema ke database |
| `npm run db:seed` | Buat akun demo + impor data contoh |
| `npm run db:studio` | Buka Drizzle Studio |

### Frontend

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Jalankan Vite dev server |
| `npm run build` | Build produksi |
| `npm run preview` | Preview hasil build |

---

## Format CSV

Kolom **wajib**: `order_id`, `order_date`, `customer_id`, `total`
Kolom opsional: `customer_name`, `phone`, `product`, `qty`, `channel`, `status`

Contoh ada di `backend/data/samples/template_transaksi.csv`, dan bisa diunduh langsung dari layar **Import**.

Aturan pembersihan:

- Baris tanpa `customer_id`, `order_date`, atau `total` dibuang
- `status` = `cancelled` / `returned` / `refund` dibuang
- `order_id` duplikat dibuang
- Tanggal menerima `YYYY-MM-DD` atau `DD/MM/YYYY`
- Nilai rupiah menerima `150000`, `150.000`, `Rp 150.000`

> Catatan: unggahan baru **menggantikan** seluruh data transaksi di workspace.

---

## Data demo

| File | Baris | Pelanggan | Kegunaan |
|---|---|---|---|
| `demo_kecil.csv` | 211 | 80 | Uji cepat |
| `demo_sedang.csv` | 2.875 | 1.100 | Default seed |
| `demo_besar.csv` | 10.166 | 4.000 | Uji performa |

Seluruh data adalah **data simulasi**, bukan data perusahaan nyata.

---

## Dokumentasi

- [`docs/definisi-metrik.md`](docs/definisi-metrik.md) — rumus RFM, churn, retention, CLV, dan aturan rekomendasi
- [`docs/ERD.md`](docs/ERD.md) — skema database dan relasi

---

## Struktur folder

```
backend/
  src/
    config/       # environment
    db/           # schema, client, seed
    middleware/   # auth, upload, error
    routes/       # auth, uploads, dashboard, customers, segments, clv, recommendations
    services/     # csv parser & cleaner, analytics, recommendation, import
  data/samples/   # data demo
  drizzle/        # migrasi SQL
frontend/
  src/
    components/   # layout, UI, badge
    pages/        # 8 halaman
    lib/          # api client, auth context, formatter
docs/
```

---

## Catatan teknis

- **Churn bersifat rule-based**, bukan machine learning. Status dihitung dari interval pembelian pelanggan:
  `aktif ≤ 1× interval`, `berisiko ≤ 2× interval`, `churn > 2× interval`.
- **CLV estimasi** memakai asumsi margin 30% dan masa aktif 12 bulan; ditampilkan sebagai estimasi.
- Query analitik memakai window function dan agregasi SQL; data pelanggan disimpan setelah proses import agar dashboard cepat.
- Semua nominal disimpan sebagai `bigint` rupiah (bilangan bulat), bukan float.
