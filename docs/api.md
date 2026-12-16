# API Retainly

Base URL lokal:

```text
http://localhost:4000/api
```

Semua endpoint selain auth membutuhkan header:

```http
Authorization: Bearer <token>
```

## Format error

Semua error memakai bentuk yang konsisten:

```json
{
  "error": "Pesan yang bisa dibaca pengguna",
  "details": {}
}
```

`details` hanya muncul jika ada informasi tambahan, misalnya kesalahan validasi.
Contoh validasi:

```json
{
  "error": "Data permintaan tidak valid",
  "details": [
    { "path": "email", "message": "Format email tidak valid" }
  ]
}
```

Kode status yang dipakai:

| Status | Arti |
|---|---|
| 400 | Request tidak valid |
| 401 | Token tidak ada/kedaluwarsa |
| 403 | Bukan owner workspace / batas paket (`details.code = "PLAN_LIMIT"`) |
| 404 | Data/endpoint tidak ditemukan |
| 409 | Data unik sudah ada |
| 413 | File/payload terlalu besar |
| 500 | Kesalahan server |

## Authentication

### Register

```http
POST /api/auth/register
Content-Type: application/json
```

```json
{
  "workspaceName": "Toko Contoh",
  "email": "owner@example.com",
  "password": "rahasia123"
}
```

Response `201`:

```json
{
  "token": "<jwt>",
  "user": { "id": "<uuid>", "email": "owner@example.com" },
  "workspace": { "id": "<uuid>", "name": "Toko Contoh", "plan": "free" }
}
```

### Login

```http
POST /api/auth/login
Content-Type: application/json
```

```json
{
  "email": "kelompok03@retainly.id",
  "password": "retainly123"
}
```

### Profil

```http
GET /api/auth/me
Authorization: Bearer <token>
```

## Upload CSV

### Unduh template

```http
GET /api/uploads/template
```

### Unduh contoh CSV

```http
GET /api/uploads/sample
Authorization: Bearer <token>
```

Mengunduh `sample_retainly.csv` (16 pelanggan, 53 order) yang siap diimpor.

### Upload dan proses

```http
POST /api/uploads
Content-Type: multipart/form-data
Authorization: Bearer <token>
```

Field file: `file`.

Contoh response `201`:

```json
{
  "uploadId": "<uuid>",
  "filename": "transaksi.csv",
  "rowCount": 100,
  "validCount": 95,
  "discardedCount": 5,
  "customers": 40,
  "referenceDate": "2026-11-30",
  "errors": [],
  "warnings": [],
  "errorCounts": {},
  "warningCounts": {},
  "errorTotal": 0,
  "warningTotal": 0
}
```

Catatan:

- Satu upload menggantikan seluruh transaksi workspace.
- Kolom wajib: `order_id`, `order_date`, `customer_id`, dan `total` atau
  `total_amount`.
- Ringkasan error/warning mengembalikan maksimal 50 contoh, ditambah agregat
  semua alasan.
- Paket aktif membatasi unggahan per bulan dan jumlah pelanggan. Jika batas
  terlampaui, API mengembalikan `403` dengan `details.code = "PLAN_LIMIT"`
  (`details.limitType` = `uploads` atau `customers`).

## Dashboard dan pelanggan

| Method | Path | Keterangan |
|---|---|---|
| GET | `/api/dashboard/summary` | KPI, tren pendapatan, segmen, prioritas (`atRisk` memakai `churn_status = 'at-risk'`) |
| GET | `/api/customers?page=1&pageSize=20` | Cari/filter/paginasi pelanggan |
| GET | `/api/customers/:id` | Detail pelanggan + 50 order terakhir |
| GET | `/api/uploads` | Riwayat upload (20 terakhir) |
| GET | `/api/uploads/:id` | Detail satu upload |

Response dashboard juga menyertakan `kpi.repeaters` dan `churnStatus` (`active`, `atRisk`, `churn`) untuk 6 KPI + 3 grafik frontend.

Query pelanggan:

- `q` — cari nama atau external ID, maksimal 100 karakter.
- `segment` — Champions/Loyal/Potential/New/At Risk/Hibernating.
- `status` — active/at-risk/churn.
- `sort` — spend/recent/name/churn.
- `pageSize` — 5–100.

## Segmentasi, churn, dan retensi

| Method | Path | Keterangan |
|---|---|---|
| GET | `/api/segments` | Agregat per segmen |
| GET | `/api/segments/rfm-matrix` | Matriks RFM 5×5 |
| GET | `/api/segments/retention?months=12` | Repeat rate, kohort, retensi bulanan |
| GET | `/api/churn/summary` | Status churn + top risiko |
| GET | `/api/clv` | Distribusi, top CLV, asumsi |
| GET | `/api/recommendations` | Aturan segmen + aturan churn |
| GET | `/api/recommendations/export?segment=At%20Risk` | CSV kontak + pesan |

### Filter analitik

- `/api/segments`, `/api/segments/rfm-matrix`, `/api/segments/retention`, dan `/api/clv` menerima `?segment=Champions&status=at-risk`.
- `/api/churn/summary` menerima `?segment=Champions`.
- Filter diterapkan ke query agregat, sehingga angka pada tabel/chart ikut berubah.

### Churn summary

```json
{
  "status": { "active": 239, "atRisk": 200, "churn": 629, "total": 1068 },
  "rates": { "atRisk": 0.187, "churn": 0.589, "risk": 0.776 },
  "thresholdMultiplier": 2,
  "topAtRisk": [],
  "topChurn": []
}
```

`topAtRisk` dan `topChurn` masing-masing maksimal 5 pelanggan.

### Retention

Response `/api/segments/retention` berisi:

- `repeatRate`
- `totalCustomers`
- `periodMonths`
- `cohorts` — M0 sampai bulan data terakhir (maksimal M11)
- `monthlyRetention` — maksimal `months` baris

M0 adalah baseline 100%, bukan angka pelanggan yang kembali.

### CLV

Response `/api/clv` berisi `average`, `median`, `total`, `buckets`, `top`, dan:

```json
{
  "assumptions": {
    "margin": 0.3,
    "lifespanMonths": 12,
    "minObservationMonths": 3
  }
}
```

## Paket & billing (simulasi)

### Lihat paket aktif

```http
GET /api/billing
Authorization: Bearer <token>
```

Contoh response:

```json
{
  "mode": "demo",
  "currentPlanId": "growth",
  "planStartedAt": "2026-12-16T10:55:25.506Z",
  "isOwner": true,
  "plans": [
    {
      "id": "growth",
      "name": "Growth",
      "price": 699000,
      "tagline": "Untuk seller yang ingin menumbuhkan repeat order.",
      "maxCustomers": 10000,
      "maxUploadsPerMonth": null,
      "features": ["Semua fitur Starter", "Estimasi CLV pelanggan"],
      "recommended": true
    }
  ],
  "usage": { "customers": 1068, "uploadsThisMonth": 0 }
}
```

- `plans` selalu berisi empat paket: `free`, `starter`, `growth`, `pro`.
- `maxUploadsPerMonth = null` berarti tidak dibatasi.
- `mode: "demo"` menandakan pembayaran belum aktif; perubahan paket hanya
  simulasi.

### Ubah paket

```http
PATCH /api/billing/plan
Content-Type: application/json
Authorization: Bearer <token>
```

```json
{ "planId": "pro" }
```

- Hanya owner workspace (`isOwner`).
- Response sama dengan `GET /api/billing` setelah paket diperbarui.
- Downgrade diperbolehkan; data lama tetap tersimpan dan batas baru dicek pada
  unggahan berikutnya.

## Settings workspace

### Lihat settings

```http
GET /api/settings
Authorization: Bearer <token>
```

```json
{
  "settings": {
    "churnMultiplier": 2,
    "clvMargin": 0.3,
    "clvLifespanMonths": 12
  }
}
```

### Ubah settings

```http
PATCH /api/settings
Content-Type: application/json
Authorization: Bearer <token>
```

```json
{
  "churnMultiplier": 3,
  "clvMargin": 0.4,
  "clvLifespanMonths": 18
}
```

Aturan:

- Minimal satu field.
- `churnMultiplier`: 1–10.
- `clvMargin`: 0–1.
- `clvLifespanMonths`: 1–60.
- Hanya owner workspace.
- Setelah update, RFM/churn/CLV dihitung ulang dari agregat pelanggan.

Response:

```json
{
  "settings": {
    "churnMultiplier": 3,
    "clvMargin": 0.4,
    "clvLifespanMonths": 18
  },
  "recomputedCustomers": 1068
}
```

Jika data transaksi berubah, upload ulang CSV. Recompute settings hanya
menghitung ulang analitik dari data pelanggan yang sudah tersimpan.

## Export rekomendasi

```http
GET /api/recommendations/export?segment=At%20Risk
Authorization: Bearer <token>
```

Kolom CSV:

```text
customer_id,nama,no_whatsapp,segmen,status_churn,
hari_sejak_order_terakhir,total_belanja,pesan
```

Pemilihan pesan:

```text
churn > at-risk > segmen RFM
```

Artinya pelanggan `Loyal` yang sudah `churn` tetap mendapat pesan win-back.

## Testing

```powershell
cd backend
npm test                  # unit test, tidak butuh database
npm run test:integration  # butuh database Retainly
```

Integration test membuat user/workspace unik dan menghapusnya setelah selesai.
