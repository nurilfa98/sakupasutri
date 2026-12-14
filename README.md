# SakuPasutri

Aplikasi web (PWA) untuk suami istri mencatat aset berdua dan **memisahkan uang
titipan keluarga dari uang sendiri**.

- **Ruang Keluarga**: suami dan istri melihat aset satu sama lain. Saldo dicatat
  sebulan sekali per tanggal 1; kekayaan bersih = aset − titipan.
- **Dana Titipan**: uang masuk, uang keluar, pinjaman beserta cicilannya, dan foto
  bukti. Keluarga besar diundang lewat tautan dan hanya melihat dana ini, tidak
  pernah melihat aset.
- **Langganan**: masa coba 60 hari, lalu tahunan per Ruang Keluarga. Setelah habis,
  data tetap bisa dilihat dan diunduh.
- Masuk dengan Google atau email, tema terang/gelap, dan tombol sembunyikan nominal.

## Teknologi

- Next.js 16 (App Router, Cache Components), React 19, TypeScript
- Tailwind CSS v4 + shadcn/ui (Base UI)
- PostgreSQL + Drizzle ORM
- iron-session (login berbasis cookie), zod (validasi)
- Resend (email), Google OAuth, Cloudflare R2 (file): semuanya opsional
- Husky + commitlint (Conventional Commits), release-please (changelog & versi otomatis)

## Memulai

Prasyarat: Node.js 22 (lihat `.nvmrc`), pnpm 9, dan database PostgreSQL.

1. Pasang paket:

   ```bash
   pnpm install
   ```

2. Salin `.env.example` menjadi `.env`, isi minimal `DATABASE_URL` dan
   `SESSION_SECRET` (cara generate ada di file tersebut).

3. Buat tabel dan akun admin platform. Akun ini hanya untuk mengelola aplikasi
   (Pengguna, Audit, Error) dan tidak bisa mencatat keuangan; untuk itu daftar lagi
   di aplikasi dengan email lain:

   ```bash
   pnpm db:migrate
   pnpm db:create-superadmin admin@example.com passwordRahasia "Nama Admin"
   ```

4. Jalankan aplikasi, lalu buka [http://localhost:3000](http://localhost:3000):

   ```bash
   pnpm dev
   ```

Saat development, layanan luar boleh dikosongkan:

| Bila kosong                                 | Yang terjadi                                                                                                                                                   |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `RESEND_API_KEY` / `EMAIL_FROM`             | Isi email (password sementara, password baru, undangan) dicetak di terminal `pnpm dev`. Di production wajib diisi: tanpa email, tidak ada yang bisa mendaftar. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Tombol "Masuk dengan Google" tidak tampil.                                                                                                                     |
| `R2_*`                                      | File disimpan di folder `.storage/` (tidak ikut git).                                                                                                          |
| `VAPID_*`                                   | Notifikasi hanya tampil di lonceng, tidak di HP.                                                                                                               |
| `CRON_SECRET`                               | Endpoint terjadwal menolak semua request. Isi bila ingin menguji.                                                                                              |

Uji tugas harian (pembersihan data lama, dan pengingat catat saldo & masa aktif) secara manual:

```bash
curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/cleanup
curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/reminders
```

## Perintah

| Perintah                    | Fungsi                                                           |
| --------------------------- | ---------------------------------------------------------------- |
| `pnpm dev`                  | Server development                                               |
| `pnpm build` / `pnpm start` | Build & jalankan versi production                                |
| `pnpm typecheck`            | Cek tipe TypeScript                                              |
| `pnpm lint`                 | Cek kode dengan ESLint                                           |
| `pnpm db:generate`          | Buat file migration baru setelah mengubah `src/lib/db/schema.ts` |
| `pnpm db:migrate`           | Jalankan migration ke database                                   |
| `pnpm db:create-superadmin` | Buat akun admin platform, atau angkat akun yang sudah ada        |
| `pnpm db:import-data`       | Masukkan data awal dari file JSON ke Ruang Keluarga yang kosong  |
| `pnpm icons:generate`       | Buat ulang ikon PWA dari `src/app/icon.svg`                      |
| `pnpm release:reset`        | Kembalikan versi & changelog ke awal                             |

## Dokumentasi

- [docs/CONVENTIONS.md](docs/CONVENTIONS.md): standar penamaan, database & penghapusan data, komponen reusable, layout PWA, commit & rilis.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): struktur folder, alur data, dan keamanan.
- [database/README.md](database/README.md): cara mengubah struktur database dan riwayat migration.
- [CLAUDE.md](CLAUDE.md): ringkasan aturan untuk Claude Code.

Proyek ini memakai Next.js 16 yang punya perubahan besar dibanding versi
sebelumnya. Rujukan utama adalah dokumentasi versi terpasang di
`node_modules/next/dist/docs/` (lihat `AGENTS.md`).

## Commit, versi, dan changelog

Commit memakai Conventional Commits (`feat(users): tambah filter role`);
hook Husky menolak format yang salah. Versi dan `CHANGELOG.md` dibuat otomatis
oleh release-please lewat Release PR di GitHub, jadi commit/push yang sering
tidak menaikkan versi. Detail di
[docs/CONVENTIONS.md](docs/CONVENTIONS.md#8-commit--rilis).

## Deploy

Config `vercel.json` memakai region `sin1` (Singapura) dan menjadwalkan
`/api/cron/cleanup` (02.00 WIB) dan `/api/cron/reminders` (08.00 WIB) setiap hari;
ubah sesuai kebutuhan. Hosting lain memanggil kedua URL itu dengan crontab (contoh di `.env.example`). Isi semua environment variable dari `.env.example` di hosting, jalankan
`pnpm db:migrate` ke database production, lalu `pnpm db:create-superadmin`.
