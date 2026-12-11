# Definisi Metrik

Dokumen ini mengunci rumus yang dipakai aplikasi. Jika rumus berubah, ubah di sini dan di
`backend/src/services/analytics/`.

---

## 1. Data dasar

Setelah pembersihan, setiap baris valid menjadi satu **order**:

| Kolom | Tipe | Keterangan |
|---|---|---|
| `order_id` | teks | unik per workspace |
| `order_date` | tanggal | `YYYY-MM-DD` |
| `customer_id` | teks | ID pelanggan dari file |
| `total` | bilangan bulat | rupiah, tanpa desimal |

`total_amount` diterima sebagai alias `total`; jika kedua kolom ada, nilainya harus sama.
Satu baris CSV mewakili satu order, sehingga `order_id` duplikat dibuang.

**Tanggal acuan** = tanggal order terakhir di dataset (bukan tanggal hari ini), supaya hasil
konsisten walau file diunggah kapan saja.

---

## 2. RFM

Untuk setiap pelanggan:

| Dimensi | Rumus |
|---|---|
| **R** (Recency) | `tanggal acuan − tanggal order terakhir` (hari) |
| **F** (Frequency) | jumlah order unik |
| **M** (Monetary) | total belanja |

Setiap dimensi diberi skor **1–5** memakai peringkat (kuintil). Nilai yang sama
memakai **midrank** agar tidak ada pelanggan yang dirugikan hanya karena urutan
di array:

```
less    = jumlah nilai yang lebih kecil dari x
equal   = jumlah nilai yang sama dengan x
rank    = less + (equal − 1) / 2
skor    = 1 + floor(rank / (jumlah_pelanggan − 1) × 4.999)
```

Skor kemudian di-clamp ke rentang 1–5.

Contoh:

| Nilai | Skor |
|---|---|
| `[10, 10, 20, 30, 40]` | `[1, 1, 3, 4, 5]` |
| `[10, 20, 30, 40, 40]` | `[1, 2, 3, 5, 5]` |
| `[5, 5, 5, 5]` | `[3, 3, 3, 3]` |

- R dibalik: makin kecil jarak harinya, makin tinggi skornya (`6 − skor`).
- F dan M: makin besar, makin tinggi.
- Jika semua nilai sama, semua pelanggan mendapat skor 3 (netral).
- Jika hanya ada satu pelanggan, tidak ada pembanding. Fallback yang dipakai:
  `R = 5`, `F = min(5, jumlah order)`, `M = 3`, lalu segmen dihitung dari R/F.

### Segmen

| Segmen | Aturan | Tindakan |
|---|---|---|
| **Champions** | R ≥ 4 dan F ≥ 4 | Apresiasi, minta ulasan, akses awal produk |
| **Loyal** | R ≥ 3 dan F ≥ 3 | Cross-sell kategori terkait |
| **Potential** | R ≥ 4 dan F ≤ 2 | Dorong pembelian kedua (ongkir 48 jam) |
| **New** | 1 order dan order pertama ≤ 30 hari | Onboarding + voucher order kedua |
| **At Risk** | R ≤ 2 dan F ≥ 3 | Win-back personal, tenggat 7 hari |
| **Hibernating** | sisanya | Satu reaktivasi terakhir, lalu berhenti |

Label segmen memakai skor R dan F. Skor M tetap dihitung dan disimpan untuk
analisis nilai pelanggan/CLV, tetapi tidak mengubah label segmen pada versi ini.
Dataset dengan variasi rendah dapat menghasilkan banyak skor yang sama; itu
konsekuensi metode relatif, bukan error.

---

## 3. Churn (rule-based)

1. Hitung interval pembelian tiap pelanggan dengan ≥2 order:

   ```
   interval = (order terakhir − order pertama) / (jumlah order − 1)
   ```

2. Pelanggan dengan ≥2 order memakai interval miliknya sendiri.
3. Pelanggan dengan satu order memakai **median interval global** dari pelanggan
   yang punya ≥2 order. Jika tidak ada, fallback 30 hari.
4. Interval tidak dibulatkan sebelum status ditentukan. Order di hari yang sama
   memakai interval minimum 1 hari.
5. Status:

   | Status | Kondisi |
   |---|---|
   | `active` | hari sejak order terakhir ≤ 1× interval |
   | `at-risk` | 1× interval < hari ≤ 2× interval |
   | `churn` | hari > 2× interval |

`multiplier` at-risk dibaca dari `workspaces.settings.churnMultiplier`, default
`2`. Mengubah multiplier membutuhkan upload ulang atau recompute karena status
disimpan saat import.

Status order yang belum final seperti `pending`, `processing`, `unpaid`, dan
`awaiting_payment` tidak dihitung sebagai transaksi pada versi ini.

> Tidak ada machine learning di versi ini. Jangan menyebutnya "prediksi AI".

---

## 4. Retention

**Repeat purchase rate**

```
pelanggan dengan ≥2 order / total pelanggan
```

**Cohort retention**

- Kohort = bulan order pertama pelanggan.
- Pelanggan dianggap *retained* pada bulan ke-*n* jika punya minimal satu order di bulan itu.
- Ditampilkan dari M0 sampai bulan data terakhir (maksimal M11).
- M0 selalu 100% karena M0 adalah baseline bulan pertama, bukan angka retensi
  pelanggan yang kembali.

**Monthly retention**

```
eligible = pelanggan yang aktif di bulan M−1
retained = pelanggan eligible yang juga aktif di bulan M
rate     = retained / eligible
```

- Default 12 bulan terakhir; dapat diatur dengan `?months=12` (1–36).
- Bulan pertama dataset tidak punya pembanding sehingga tidak menghasilkan baris.
- Bulan terakhir bisa parsial karena tanggal acuan adalah order terakhir, bukan
  akhir bulan kalender.

---

## 5. CLV

| Jenis | Rumus |
|---|---|
| **Historis** | total belanja pelanggan |
| **Estimasi** | `AOV × frekuensi per tahun × margin × (masa aktif / 12)` |

Dengan:

```
AOV              = total belanja / jumlah order
observasi        = max(1, (order terakhir − order pertama) / 30,44)
bulan aktif      = max(3, observasi)
frekuensi/tahun  = (jumlah order / bulan aktif) × 12
margin           = 30%   (asumsi)
masa aktif       = 12 bulan (asumsi)
```

Minimum **3 bulan observasi** mencegah annualisasi ekstrem untuk pelanggan baru.
Contoh: pelanggan satu order dengan total Rp100.000 memiliki estimasi
`Rp100.000 × 4 × 30% = Rp120.000` (1,2× belanja historis), bukan 3,6×.

CLV estimasi selalu diberi label **estimasi**, bukan nilai pasti. Margin dan
masa aktif adalah asumsi bisnis, bukan hasil prediksi model.

---

## 6. Rekomendasi

Enam aturan tetap, satu per segmen (tersimpan di tabel `recommendations`):

| Segmen | Aksi | Kanal | Template |
|---|---|---|---|
| Champions | Apresiasi + akses awal | WhatsApp | "Hai {nama}, terima kasih sudah jadi pelanggan setia…" |
| Loyal | Cross-sell | WhatsApp | "Karena Kakak sering beli {kategori}…" |
| Potential | Insentif order kedua | WhatsApp | "Ongkir pesanan berikutnya kami tanggung 48 jam…" |
| New | Onboarding + voucher | WhatsApp | "Selamat datang! Ini panduan singkat produk…" |
| At Risk | Win-back 7 hari | WhatsApp | "Kami simpan voucher khusus untuk Kakak…" |
| Hibernating | Reaktivasi terakhir | WhatsApp | "Ini pesan terakhir dari kami untuk sementara…" |

Dua aturan tambahan dipakai untuk status churn:

| Status | Aksi | Template |
|---|---|---|
| `at-risk` | Cegah churn dengan win-back personal | Voucher 7 hari |
| `churn` | Win-back terakhir | Satu penawaran reaktivasi terakhir |

Urutan pemilihan pesan untuk export:

```text
churn > at-risk > segmen RFM
```

Artinya, pelanggan `Loyal` yang sudah berstatus `churn` tetap mendapat pesan
win-back, bukan cross-sell. Kartu rekomendasi di halaman tetap menampilkan lima
segmen; `churnRules` tersedia di response API untuk kebutuhan tampilan tambahan.

Export CSV berisi: `customer_id`, `nama`, `no_whatsapp`, `segmen`, `status_churn`,
`hari_sejak_order_terakhir`, `total_belanja`, `pesan`.
