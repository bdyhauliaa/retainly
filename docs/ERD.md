# ERD — Skema Database Retainly

Enam tabel. Semua tabel operasional membawa `workspace_id` agar satu database bisa
menampung banyak toko (multi-tenant) tanpa saling melihat data.

```mermaid
erDiagram
    users ||--o{ workspaces : "memiliki"
    workspaces ||--o{ uploads : "mencatat"
    workspaces ||--o{ customers : "memiliki"
    workspaces ||--o{ recommendations : "memiliki"
    uploads ||--o{ orders : "menghasilkan"
    customers ||--o{ orders : "melakukan"

    users {
        uuid id PK
        text email UK
        text password_hash
        timestamptz created_at
    }

    workspaces {
        uuid id PK
        text name
        uuid owner_id FK
        jsonb settings
        timestamptz created_at
    }

    uploads {
        uuid id PK
        uuid workspace_id FK
        text filename
        int row_count
        int valid_count
        int discarded_count
        text status
        jsonb error_summary
        timestamptz created_at
    }

    customers {
        uuid id PK
        uuid workspace_id FK
        text external_id
        text name
        text phone
        date first_order_at
        date last_order_at
        int orders_count
        bigint total_spend
        bigint avg_order_value
        int rfm_r
        int rfm_f
        int rfm_m
        text rfm_score
        text segment
        text churn_status
        int days_since_last
        bigint clv_historical
        bigint clv_estimate
        timestamptz updated_at
    }

    orders {
        uuid id PK
        uuid workspace_id FK
        uuid upload_id FK
        text external_order_id
        uuid customer_id FK
        date order_date
        bigint total
        text channel
        text status
    }

    recommendations {
        uuid id PK
        uuid workspace_id FK
        text segment
        text title
        text action
        text channel
        text template
        int priority
    }
```

## Keputusan desain

| Keputusan | Alasan |
|---|---|
| `uuid` untuk primary key | Aman untuk multi-tenant dan tidak membocorkan jumlah data |
| `bigint` untuk uang | Rupiah tidak butuh desimal; menghindari galat pembulatan float |
| `date` untuk `order_date` | Analitik berbasis hari, bukan jam |
| `jsonb` untuk `settings` | Ambang churn dan margin CLV bisa diubah tanpa migrasi |
| `external_id` unik per workspace | ID pelanggan dari CSV bisa berupa teks apa pun |
| Hasil analitik disimpan di `customers` | Dashboard cukup membaca, tidak menghitung ulang |

## Index

| Index | Kolom |
|---|---|
| `customers_workspace_external_idx` | (`workspace_id`, `external_id`) unik |
| `customers_workspace_segment_idx` | (`workspace_id`, `segment`) |
| `customers_workspace_churn_idx` | (`workspace_id`, `churn_status`) |
| `orders_workspace_external_idx` | (`workspace_id`, `external_order_id`) unik |
| `orders_workspace_customer_idx` | (`workspace_id`, `customer_id`) |
| `orders_workspace_date_idx` | (`workspace_id`, `order_date`) |
| `recommendations_workspace_segment_idx` | (`workspace_id`, `segment`) unik |
