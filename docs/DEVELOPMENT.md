# Panduan Developer

Dokumen ini untuk Rambat & Aulia saat mengerjakan kode. Untuk cara menjalankan aplikasi, lihat [README](../README.md).

---

## 0. Akun demo & format CSV

```
kelompok03@retainly.id / retainly123
```

Kolom **wajib** CSV: `order_id`, `order_date`, `customer_id`, dan salah satu
`total` atau `total_amount`.

- `total_amount` adalah alias `total`. Jika keduanya ada, nilainya harus sama.
- Kolom metadata opsional: `customer_name`, `phone`, `product_id`, `product`,
  `qty`/`quantity`, `price`, `channel`, `status`.
- Contoh: `backend/data/samples/template_transaksi.csv`

Aturan cleaning yang berlaku:

- **Satu baris = satu order.** `order_id` duplikat dibuang, bukan dijumlahkan.
- Tanggal yang didukung: `YYYY-MM-DD`, `YYYY/MM/DD`, `DD/MM/YYYY`,
  `DD-MM-YYYY`, dan timestamp setelah tanggal. Tanggal tidak valid atau
  tanggal masa depan ditolak.
- Nominal menerima format umum rupiah seperti `89000`, `Rp 89.000`,
  `1.234.567`, `1,234.56`, dan `Rp 1.234,56`. Notasi ilmiah, huruf acak, dan
  pemisah tidak beraturan ditolak.
- `total`/`total_amount` kosong, nol, negatif, atau tidak valid dibuang.
- Status `cancelled`, `returned`, `refunded`, `failed`, `expired`, `pending`,
  `processing`, `unpaid`, dan `awaiting_payment` dibuang. Status lain yang tidak
  dikenali tetap dihitung dan dicatat sebagai warning.
- `qty`/`quantity`, `price`, dan `product_id` hanya metadata. Jika formatnya
  salah, order tetap dipakai dan warning dicatat.
- Header kosong/duplikat, file kosong, dan file tanpa baris data ditolak.

Respons upload menyertakan `errors`/`warnings` (maksimal 50 contoh),
`errorCounts`/`warningCounts` (agregat semua alasan), serta
`errorTotal`/`warningTotal`.

---

## 1. Setup awal

```bash
docker compose up -d

cd backend
npm install
cp .env.example .env      # Windows: Copy-Item .env.example .env
npm run db:push
npm run db:seed
npm run dev

cd ../frontend
npm install
npm run dev
```

Backend `http://localhost:4000` · Frontend `http://localhost:5173` (proxy `/api` sudah diatur di Vite).

---

## 2. Perintah harian

| Perintah | Lokasi | Fungsi |
|---|---|---|
| `npm run dev` | backend / frontend | Jalankan dengan auto-reload |
| `npm run typecheck` | keduanya | Cek tipe tanpa build |
| `npm test` | backend | Jalankan unit test (tanpa database) |
| `npm run test:watch` | backend | Jalankan unit test dengan watch mode |
| `npm run test:integration` | backend | Jalankan integration test (butuh database) |
| `npm run build` | keduanya | Build produksi |
| `npm run db:push` | backend | Sinkronkan schema ke database |
| `npm run db:generate` | backend | Buat file migrasi SQL |
| `npm run db:seed` | backend | Akun demo + impor data contoh |
| `npm run db:studio` | backend | Lihat isi database di browser |

---

## 3. Arsitektur singkat

```
React (5173) ──/api──> Express (4000) ──Drizzle──> PostgreSQL (5434)
```

Alur satu request:

```
routes/ → services/ → db/ → response JSON
```

| Folder | Isi | Pemilik |
|---|---|---|
| `backend/src/routes/` | Endpoint HTTP, validasi query | dibagi |
| `backend/src/services/csv/` | Parser & pembersihan CSV (R1–R2) | Rambat |
| `backend/src/services/analytics/` | RFM, churn, retention, CLV (R3–R5) | Rambat |
| `backend/src/db/` | Schema, koneksi, seed | Rambat |
| `frontend/src/pages/` | Halaman fitur (A1–A6 + Churn + Paket & Harga + Pengaturan) + login/register | Aulia |
| `frontend/src/components/` | Layout, kartu, badge | Aulia |
| `frontend/src/lib/` | API client, auth context, formatter | Aulia |

---

## 4. Endpoint

| Method | Path | Keterangan |
|---|---|---|
| POST | `/api/auth/register` | Buat akun + workspace |
| POST | `/api/auth/login` | Dapatkan JWT |
| GET | `/api/auth/me` | Profil + workspace |
| GET | `/api/uploads/template` | Unduh template CSV |
| POST | `/api/uploads` | Upload & proses CSV |
| GET | `/api/dashboard/summary` | KPI, tren, segmen, prioritas |
| GET | `/api/customers` | Cari, filter, paginasi |
| GET | `/api/customers/:id` | Detail + riwayat order |
| GET | `/api/segments` | Agregat per segmen |
| GET | `/api/segments/rfm-matrix` | Matriks RFM 5×5 (25 sel) |
| GET | `/api/segments/retention?months=12` | Repeat rate, kohort, retensi bulanan |
| GET | `/api/churn/summary` | Ringkasan status churn + top risiko |
| GET | `/api/clv` | Distribusi, top CLV, dan asumsi estimasi |
| GET | `/api/recommendations` | Aksi per segmen + aturan churn |
| GET | `/api/recommendations/export` | CSV kontak + pesan sadar status churn |
| GET | `/api/settings` | Lihat settings workspace |
| PATCH | `/api/settings` | Ubah settings + recompute analitik |
| GET | `/api/billing` | Paket aktif, katalog paket, penggunaan pelanggan & unggahan bulan ini |
| PATCH | `/api/billing/plan` | Ubah paket workspace (owner, mode simulasi) |

Semua endpoint kecuali auth butuh header `Authorization: Bearer <token>`.

`GET /api/segments/rfm-matrix` mengembalikan `cells` berisi 25 kombinasi R×F
(termasuk sel nol) dan `totals` berisi jumlah pelanggan serta pendapatan.

`/api/segments/retention` juga mengembalikan `monthlyRetention` dan
`periodMonths`. `/api/churn/summary` mengembalikan jumlah status churn,
`thresholdMultiplier`, serta daftar pelanggan prioritas. `/api/clv`
mengembalikan `assumptions` berisi margin, lifespan, dan minimum observasi.

Export rekomendasi memilih pesan dengan urutan `churn > at-risk > segmen RFM`.
`PATCH /api/settings` menghitung ulang RFM/churn/CLV dari agregat pelanggan
yang tersimpan. Jika data transaksi berubah, upload ulang CSV tetap diperlukan.

Semua error memakai format `{ "error": "...", "details": ... }`. Detail teknis
seperti stack trace dan query SQL tidak dikirim ke client. Dokumentasi lengkap
ada di [api.md](api.md).

`npm test` hanya menjalankan unit test. Integration test dijalankan terpisah
dengan `npm run test:integration` dan membutuhkan database aktif.

---

## 5. Alur import (bagian paling sensitif)

`services/import.service.ts` menjalankan urutan:

1. `parser.ts` — baca CSV, cek kolom wajib
2. `cleaner.ts` — normalisasi tanggal & uang, buang baris tidak valid
3. Agregasi per pelanggan (`buildProfiles`)
4. `rfm.ts` → `churn.ts` → `clv.ts`
5. Transaksi database: hapus data lama → insert upload → customers → orders (batch 500)

**Satu upload menggantikan seluruh data workspace.** Kalau ingin mendukung riwayat banyak upload, ubah langkah 5 dan tambahkan `upload_id` pada filter analitik.

---

## 6. Konvensi

- **Uang** selalu `bigint` rupiah (bilangan bulat), jangan `float`.
- **Tanggal** disimpan `YYYY-MM-DD`; waktu sistem `timestamptz`.
- **Setiap tabel** wajib punya `workspace_id` dan setiap query memfilternya.
- **Nama file** backend: `kebab-case.ts`; komponen React: `PascalCase.tsx`.
- **Response API** memakai `camelCase`; kolom database `snake_case`.
- Jangan menambah library baru tanpa diskusi — dua orang, waktu terbatas.

---

## 7. Menambah metrik baru

Contoh: menambah "average basket size".

1. Hitung di `services/analytics/` (fungsi murni, mudah dites).
2. Simpan hasilnya di tabel `customers` bila dipakai dashboard (ubah `schema.ts` → `npm run db:generate` → `npm run db:push`).
3. Tambahkan ke query endpoint terkait.
4. Tampilkan di halaman React.
5. Perbarui `docs/definisi-metrik.md` — **wajib**, karena penguji akan bertanya rumusnya.

---

## 8. Alur Git

```
main  ← stabil, dipakai saat demo
dev   ← integrasi harian
feature/nama-fitur ← pekerjaan masing-masing
```

- Buat branch dari `dev`: `git checkout -b feature/import-validasi`
- Commit kecil dan jelas: `feat: ...`, `fix: ...`, `docs: ...`
- Gabungkan ke `dev` setelah `npm run typecheck` bersih.
- `dev` → `main` hanya sebelum presentasi.

---

## 9. Troubleshooting

| Gejala | Penyebab | Solusi |
|---|---|---|
| `Database tidak bisa dihubungi` | Docker belum jalan | Buka Docker Desktop, `docker compose up -d` |
| `port is already allocated` | Port 5434 dipakai proses lain | Ubah mapping di `docker-compose.yml`, `.env.example`, `env.ts`, dan `drizzle.config.ts` |
| Dashboard kosong | Belum ada data | Login demo lalu `npm run db:seed` |
| Data aneh setelah ubah rumus | Data lama belum dihitung ulang | Upload ulang CSV |
| `401` terus | Token kedaluwarsa | Logout, login lagi |

### Reset database dari nol

```bash
docker compose down -v
docker compose up -d
cd backend
npm run db:push
npm run db:seed
```
