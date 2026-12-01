# Tiketik

Marketplace tiket event full-stack berbasis Next.js App Router, MySQL/MariaDB, Prisma, Tailwind CSS, dan Lucide Icons.

## Menjalankan lokal

```bash
npm install
Copy-Item .env.example .env
npm run db:push
npm run db:seed
npm run dev
```

Akses `http://localhost:3000`. Dashboard admin berada di `/admin`; seed awal memakai `admin@cuitix.id` / `admin123`. Seed juga membuat EO demo terverifikasi `eo@cuitix.id` / `cuitix-eo123` dengan empat lomba contoh. Ganti password demo melalui `ADMIN_INITIAL_PASSWORD` dan `EO_INITIAL_PASSWORD` di `.env` sebelum seed. Seed aman dijalankan ulang dan hanya mereset password akun demo bila variabel password tersebut diisi. Kata sandi disimpan dengan scrypt.

## CMS CuiTix

Set `DATABASE_URL` ke MySQL/MariaDB yang dapat dijangkau dan `NEXTAUTH_SECRET` ke secret acak yang kuat. Template memakai `connection_limit=5` dan `pool_timeout=15` agar sesuai untuk hosting cPanel. Opsional, set `CMS_SECRET_KEY` untuk mengenkripsi API/server key gateway secara terpisah. Buat database cPanel menggunakan `utf8mb4`, lalu terapkan model dan data awal:

```bash
npm run db:push
npm run db:seed
```

Tidak ada folder `prisma/migrations` PostgreSQL lama pada repo ini. Untuk setup awal gunakan `npm run db:push`; setelah itu jalankan `prisma/mysql-ensure-innodb.sql` melalui phpMyAdmin/cPanel untuk memastikan seluruh tabel InnoDB dan `utf8mb4`. Untuk migrasi terkelola berikutnya, buat migration baru terhadap MySQL dengan `npx prisma migrate dev --name <nama>` pada database development MySQL, lalu deploy dengan `npx prisma migrate deploy`.

`db:seed` aman dijalankan ulang dan tidak menghapus transaksi yang sudah ada. CMS tersedia di `/admin`: ringkasan penjualan, event dan kelas, banner, transaksi/CSV, scanner, halaman statis, pengaturan brand/payment, dan verifikasi EO. Dashboard EO tersedia di `/eo` dengan scope data per organizer. Pendaftaran `/eo/register` menunggu persetujuan; akun demo seed berstatus approved agar alurnya bisa diuji. E-ticket manual dapat diverifikasi dari pesanan pending; pengiriman ulang email/WhatsApp memerlukan provider notifikasi yang belum dikonfigurasi.

Poster/banner/logo disimpan sebagai file PNG, JPEG, atau WebP maksimal 4 MB melalui `/api/uploads`. Set `UPLOADS_DIR` ke direktori persisten di luar build/app root pada production; URL publik tetap disajikan lewat `/api/uploads/[...path]`.

## Konkurensi dan stok

Endpoint booking membungkus reservasi dalam transaksi Prisma dengan isolation `Serializable`. Transaksi menjalankan `SELECT ... FOR UPDATE` pada baris kategori tiket sebelum membaca dan menaikkan `held`; tagged-template Prisma mengikat nilai query sebagai parameter MySQL. Pastikan tabel tetap InnoDB agar row-level lock berlaku dan request bersamaan tidak menjual kuota yang sama. Pembayaran sukses memindahkan held stock menjadi sold; pembayaran gagal/kedaluwarsa melepaskan hold.

Untuk produksi, jalankan cron eksternal setiap 1 menit ke endpoint tersebut. Lindungi endpoint cron dengan reverse proxy atau secret header pada deployment lanjutan.

## Pembayaran QiosPay

Checkout membuat invoice QRIS melalui `POST https://my.qiospay.com/v1/invoices`.
Atur `QIOSPAY_BASE_URL` dan `QIOSPAY_WEBHOOK_SECRET` pada environment server. API key dapat diatur di CMS (terenkripsi memakai `CMS_SECRET_KEY` atau `NEXTAUTH_SECRET`) atau melalui `QIOSPAY_API_KEY`. API key dan secret tidak boleh diletakkan pada variabel
`NEXT_PUBLIC_*`.

Atur URL callback merchant QiosPay ke `https://<domain>/api/payments/qiospay/webhook`.
`SITE_URL` harus berisi URL publik Cuitix pada environment runtime agar redirect dan callback
QiosPay dapat menjangkau aplikasi. Jika kosong, endpoint menggunakan origin request. Status PAID hanya diproses setelah signature
webhook HMAC-SHA256 valid atau status invoice diverifikasi server ke QiosPay.

## Payment sandbox

```http
POST /api/payments/sandbox
Content-Type: application/json

{ "bookingCode": "TKT-XXXXXXXXXX", "outcome": "success" }
```

Gunakan `outcome: "failed"` untuk skenario gagal.

## Deploy GitHub Actions / cPanel

Push ke branch `main` akan menjalankan build standalone di GitHub Actions dan mengunggah artefak ke Passenger via FTPS. Build tidak dijalankan di cPanel. Ikuti langkah, GitHub Secrets, dan pengaturan Node.js App di [DEPLOY_CPANEL.md](DEPLOY_CPANEL.md). `npm start` menjalankan `app.js`; jangan jalankan `npm run build` di cPanel.

## API penting

- `POST /api/bookings` reservasi tiket dan hold 15 menit
- `POST /api/payments/sandbox` simulasi pembayaran
- `POST /api/cron/expire` mengembalikan stok kedaluwarsa
- `POST /api/checkin` validasi dan menandai QR digunakan

Catatan: QR scanner membutuhkan izin kamera browser dan HTTPS pada production.
