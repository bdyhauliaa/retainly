# Checklist R1–R6 & A1–A6

Status per Desember 2026. Dokumen ini memetakan definisi selesai pada tabel tugas ke implementasi di repository.

## Backend — R1–R6

| Kode | Modul | Status | Bukti / catatan |
|---|---|---|---|
| R1 | Parser & validasi CSV | ✅ | `src/services/csv/parser.ts`, `cleaner.ts`; test `r1-r2.test.ts` |
| R2 | Pipeline pembersihan | ✅ | Ringkasan dibaca/valid/dibuang + error/warning di `ImportSummary` |
| R3 | RFM & segmen | ✅ | `services/analytics/rfm.ts`; skor 1–5, label segmen, matriks 5×5 |
| R4 | Churn & retention | ✅ | `services/analytics/churn.ts`, `retention.ts`; at-risk/churn berbasis interval dan `churnMultiplier` |
| R5 | CLV & rekomendasi | ✅ | `services/analytics/clv.ts`, `services/recommendation.ts`; 6 aturan segmen + 2 aturan churn |
| R6 | API & database | ✅ | Endpoint auth, upload, dashboard, customers, segments, churn, clv, recommendations, settings, billing (`GET /api/billing`, `PATCH /api/billing/plan`) |

Catatan R4: definisi “bagian 12.4” perlu dicocokkan dengan aturan `churnMultiplier` yang sekarang. Jika berbeda, angka status churn akan berubah.

## Frontend — A1–A6

| Kode | Modul | Status | Bukti / catatan |
|---|---|---|---|
| A1 | Auth & layout | ✅ | Login/register layout sama, navigasi 8 layar: Ringkasan, Segmentasi & CLV, Churn, Pelanggan, Impor, Rekomendasi, Pengaturan, Paket & Harga (plus login/register) |
| A2 | Layar Import | ✅ | Upload, preview header + 5 baris, pemetaan kolom wajib/opsional, ringkasan validasi, tab error/warning |
| A3 | Dashboard | ✅ | 6 KPI + 3 grafik: tren pendapatan, komposisi segmen, status churn; insight strip |
| A4 | Layar Pelanggan | ✅ | Tabel, cari, filter segmen/status, sort, paginasi, detail 360 + riwayat order |
| A5 | Segmen & CLV | ✅ | Satu halaman “Segmentasi & CLV”: filter segmen/status, RFM 5×5, status churn, distribusi CLV, retensi, kohort |
| A6 | Rekomendasi & export | ✅ | Kartu segmen, template pesan, salin, export CSV kontak |

### Paket & Harga (model bisnis, simulasi)

- Paket: Free (Rp0, 500 pelanggan, 1 unggahan/bulan), Starter (Rp299 rb, 2.000 pelanggan), Growth (Rp699 rb, 10.000 pelanggan, pilihan utama), Pro (Rp1,49 jt, 100.000 pelanggan).
- Akun demo memakai paket **Growth**; akun hasil register otomatis memakai **Free**.
- Aktivasi/ubah paket bersifat **simulasi** (owner saja, belum ada payment gateway).
- Batas ditegakkan saat impor CSV: jumlah unggahan per bulan dan jumlah pelanggan; error memakai `details.code = "PLAN_LIMIT"`.
- Downgrade tidak menghapus data lama; meter penggunaan memberi peringatan bila data melebihi batas paket aktif.
- Bukti: `backend/src/services/plans.ts`, `backend/src/routes/billing.routes.ts`, `frontend/src/pages/Pricing.tsx`, test `test/billing.test.ts` + integration test.

## 6 KPI Dashboard

1. Pelanggan
2. Pendapatan
3. Repeat rate
4. Berisiko churn
5. Churn
6. Rata-rata CLV

## 3 Grafik Dashboard

1. Tren pendapatan 12 bulan
2. Komposisi segmen (donut)
3. Status churn (donut)

## Perintah verifikasi

```bash
# backend
cd backend
npm run typecheck
npx tsx --test test/r1-r2.test.ts test/r3-rfm.test.ts test/r4-churn-retention.test.ts test/r5-clv-recommendation.test.ts test/billing.test.ts test/smoke.test.ts
npm run test:integration

# frontend
cd frontend
npm run typecheck
npm run build
```
