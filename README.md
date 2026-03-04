# Turnitin Service (DOKU + Supabase)

Simple flow:

1. User isi nama + WhatsApp + pilih file.
2. File diupload ke **Supabase Storage**.
3. Backend bikin transaksi **DOKU Checkout** dan balikin `payment.url`.
4. User bayar (popup via Jokul Checkout JS atau redirect).
5. DOKU kirim **HTTP Notification** → backend update `payment_status`.
6. Admin buka dashboard → download file (Signed URL) → update `status` (`diproses` / `selesai`).

## Prerequisites

- Node.js + npm
- Supabase project (Storage bucket + table `orders`)
- DOKU credential (Client ID + Secret Key) dan set Notification URL ke endpoint app ini

## Database

Buat table `orders` dengan kolom:

- `id` uuid (primary key)
- `created_at` timestamp
- `customer_name` text
- `whatsapp` text
- `file_path` text
- `status` text (default: `pending`, opsi: `diproses`, `selesai`)
- `payment_status` text (default: `pending`, opsi: `berhasil`, `gagal`)
- `midtrans_id` text (dipakai untuk menyimpan **DOKU token_id**)

## Supabase Storage

Buat bucket (default: `orders`). Aplikasi akan upload file ke path:

- `<orderId>/<timestamp>-<filename>`

## Environment variables

Buat file `.env.local`:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL="https://xxxx.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
SUPABASE_BUCKET="orders"

# Pricing
ORDER_PRICE_IDR="20000"
NEXT_PUBLIC_ORDER_PRICE_IDR="20000"

# App base URL (optional, recommended in production)
APP_BASE_URL="http://localhost:3000"

# DOKU
DOKU_CLIENT_ID="MCH-xxxx"
DOKU_SECRET_KEY="SK-xxxx"
# Sandbox: https://api-sandbox.doku.com
# Production: https://api.doku.com
DOKU_BASE_URL="https://api-sandbox.doku.com"
DOKU_PAYMENT_DUE_MINUTES="60"
NEXT_PUBLIC_DOKU_ENV="sandbox" # or "production"

# Admin basic auth (protects /dashboard-admin and /api/admin/*)
ADMIN_USER="admin"
ADMIN_PASS="change-me"

# Signed URL expiry for admin downloads (seconds)
SIGNED_URL_EXPIRES_SECONDS="600"
```

## DOKU Notification URL

Set notification URL di DOKU ke:

- `https://<domain-adek>/api/doku/notify`

> Pastikan path di atas **persis sama**, karena signature verification pakai `Request-Target` = path URL.

## Run locally

```bash
npm run dev
```

- Order page: `http://localhost:3000/`
- Admin dashboard: `http://localhost:3000/dashboard-admin`

