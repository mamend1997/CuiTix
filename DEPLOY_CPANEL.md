# Deploy CuiTix ke GitHub Actions dan cPanel

CuiTix adalah aplikasi Next.js 14 SSR/API dengan Prisma, bukan proyek Vite SPA dan bukan backend Express terpisah. GitHub Actions membangun Next standalone di GitHub; Passenger menjalankan Node.js di cPanel. Jangan menaruh rewrite SPA ke `index.html` karena halaman `/admin`, `/eo`, API, dan event dirender oleh Next.js.

## Push awal ke GitHub

Jika folder ini belum menjadi repository Git:

```powershell
git init
git branch -M main
git remote add origin https://github.com/mamend1997/CuiTix.git
git add .
git commit -m "Prepare CuiTix for cPanel deployment"
git push -u origin main
```

Jika repository Git sudah ada, gunakan `git remote set-url origin https://github.com/mamend1997/CuiTix.git` bila perlu, lalu commit dan push ke `main`. Jangan force-push bila repository GitHub memiliki history yang ingin dipertahankan.

## Siapkan database cPanel

1. Di cPanel > MySQL Databases, buat database dan user, lalu berikan seluruh hak akses user ke database. cPanel biasanya menambahkan prefix akun pada nama database dan user.
2. Buat database menggunakan `utf8mb4` dan collation `utf8mb4_unicode_ci`.
3. Di Setup Node.js App, set environment variables runtime:

```text
DATABASE_URL=mysql://USER_CPANEL:PASSWORD@127.0.0.1:3306/NAMA_DATABASE?connection_limit=5&pool_timeout=15
NEXTAUTH_SECRET=<secret acak kuat>
NEXTAUTH_URL=https://domain-anda
SITE_URL=https://domain-anda
UPLOADS_DIR=/home/USER_CPANEL/cuitix-uploads
R2_ACCOUNT_ID=<Cloudflare account ID>
R2_ACCESS_KEY_ID=<R2 access key ID>
R2_SECRET_ACCESS_KEY=<R2 secret access key>
R2_BUCKET_NAME=<R2 bucket name>
NODE_OPTIONS=--max-old-space-size=1024
```

Konfigurasi R2 bersifat opsional dan akan diprioritaskan bila keempat variabel `R2_*` diisi. Buat bucket R2 dan token API dengan izin Object Read & Write terbatas ke bucket tersebut; bucket bisa tetap private karena gambar disajikan lewat `/api/uploads/...`. Jika memakai disk lokal, buat direktori persisten di luar application root dan pastikan user Passenger dapat menulis ke sana. Jangan taruh `UPLOADS_DIR` di `.next` atau folder yang disinkronkan workflow. `NODE_OPTIONS` membatasi heap V8 hingga 1 GB agar masih ada ruang untuk Prisma/native modules dalam limit 2 GB; isi juga pada environment Node.js App agar berlaku saat Node dimulai.

Tambahkan `QIOSPAY_BASE_URL`, `QIOSPAY_API_KEY`, `QIOSPAY_WEBHOOK_SECRET`, dan `CMS_SECRET_KEY` bila integrasi pembayaran digunakan. Jangan masukkan kredensial database atau secret runtime ke GitHub Actions build variables; simpan di environment cPanel.

## Setup GitHub Actions

Tambahkan repository secrets di Settings > Secrets and variables > Actions:

- `FTP_SERVER`: hostname FTPS, contoh `ftp.domain-anda.com` (tanpa `ftp://`).
- `FTP_USERNAME`: username FTP cPanel.
- `FTP_PASSWORD`: password FTP cPanel.
- `CPANEL_APP_DIR`: direktori aplikasi relatif terhadap root FTP, contoh `/cuitix-api/`.

Workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) berjalan pada push ke `main`. Workflow menjalankan `npm ci`, `prisma generate`, dan `next build` di GitHub, merakit `.next/standalone`, lalu mengirim paket ke folder aplikasi dengan FTPS. File `tmp/restart.txt` diperbarui setiap deploy untuk memicu restart Passenger.

## Setup Node.js App / Passenger

1. Buat aplikasi di cPanel > Setup Node.js App memakai Node.js 20, mode Production, dan Application root yang sama dengan `CPANEL_APP_DIR`.
2. Atur Application URL ke domain yang digunakan, Application startup file ke `app.js`, lalu simpan environment variables pada bagian aplikasi.
3. Push ke `main` untuk mengirim paket awal. Workflow menyediakan `app.js`, standalone `server.js`, `package.json`, `package-lock.json`, Prisma Client hasil build, dan schema.
4. Di terminal cPanel pada application root, jalankan sekali untuk sinkronisasi dependencies dan tabel MySQL:

```bash
npm install --omit=dev
npx prisma db push
```

5. Buka phpMyAdmin, pilih database aplikasi, lalu import `prisma/mysql-ensure-innodb.sql`. Ini memastikan tabel memakai InnoDB dan charset `utf8mb4`; penting untuk locking stok.
6. Jalankan `npm run db:seed` sekali untuk membuat akun demo CuiTix/EO, kategori, banner, dan halaman CMS awal. `tsx` disertakan sebagai dependency runtime khusus agar seed dapat dijalankan setelah `npm install --omit=dev`; ganti password demo sebelum digunakan publik.
7. Pilih Restart pada Setup Node.js App sekali setelah setup awal. Deploy berikutnya otomatis memperbarui `tmp/restart.txt`.

Jangan menjalankan `npm run build` di cPanel. `app.js` memuat server standalone yang sudah dikompilasi. Script `npm start` tersedia untuk menjalankan Passenger bootstrap secara manual.

## Apache dan aset statis

Upload poster/banner/logo memakai `/api/uploads`, lalu menyimpan file dengan nama UUID di `UPLOADS_DIR`. Endpoint GET memberi `Cache-Control` immutable; folder upload berada di luar paket deploy sehingga tidak tertimpa saat GitHub Actions menyinkronkan build baru. `public/.htaccess` mengatur caching dan kompresi untuk aset statis. Next.js menangani routing SSR melalui Passenger; file itu sengaja tidak memakai fallback SPA ke `index.html`. Biarkan `.htaccess` root/domain yang dibuat cPanel tetap mempertahankan directive Passenger. `next.config.mjs` mengaktifkan kompresi response Next.js.

Alur aplikasi tidak mengunggah `frontend/dist` ke `public_html`: folder tersebut tidak ada pada proyek Next.js ini. Aset `public/` ikut ke paket standalone dan disajikan oleh Next.js/Passenger. Jangan mengaktifkan deployment FTP yang menghapus file tak terlacak pada application root karena `.env` runtime dikelola langsung lewat cPanel.
