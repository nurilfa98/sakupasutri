# Arsitektur

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind v4 · shadcn/ui (Base UI) ·
PostgreSQL + Drizzle · iron-session · Cache Components aktif.

Aturan penamaan, database, komponen, dan commit ada di [CONVENTIONS.md](./CONVENTIONS.md).

## 1. Struktur folder

```
├── database/migrations/       # migration SQL hasil drizzle-kit (lihat database/README.md)
├── docs/                      # dokumentasi seperti file ini
├── public/                    # file statis (ikon PWA)
├── scripts/                   # script CLI: create-superadmin, import-data, generate-app-icons, reset-release
├── src/
│   ├── app/                   # ROUTING SAJA — tipis, tidak ada logika bisnis
│   │   ├── (public)/                       # login, register, change-password, forgot/reset-password, invite/[token]
│   │   ├── (app)/layout.tsx                # header + bar menu bawah untuk semua halaman setelah login
│   │   ├── (app)/page.tsx                  # beranda: kekayaan bersih, langkah awal akun baru, atau beranda admin
│   │   ├── (app)/assets, balances          # aset & catat saldo bulanan (saldo hanya diisi pemiliknya)
│   │   ├── (app)/funds/[id]/…              # dana titipan: catatan, pinjaman, keluarga, riwayat
│   │   ├── (app)/shared/[id]               # tampilan keluarga besar (hanya membaca)
│   │   ├── (app)/account/…, notifications
│   │   ├── (app)/users, audit, error-logs  # admin platform
│   │   ├── api/                            # webhook / client eksternal / polling / cron (api/cron/*)
│   │   ├── layout.tsx, globals.css, manifest.ts, icon.svg
│   │   └── error.tsx, global-error.tsx, not-found.tsx
│   ├── features/              # LOGIKA PER DOMAIN
│   │   ├── auth/              # daftar, login (email & Google), sesi perangkat, password
│   │   ├── households/        # Ruang Keluarga; access.ts = SATU-SATUNYA penentu hak baca data keuangan
│   │   ├── invitations/       # undangan pasangan & pengamat
│   │   ├── assets/            # akun aset (CONTOH CRUD untuk fitur baru); report.ts = hitungan Perkembangan aset (halaman & Excel)
│   │   ├── balances/          # saldo bulanan & kekayaan bersih
│   │   ├── dashboard/         # kartu & grafik beranda
│   │   ├── funds/             # dana titipan & pinjaman; ledger.ts = semua hitungan sisa dana
│   │   ├── subscriptions/     # masa coba & langganan tahunan (period.ts), unduh data
│   │   ├── activity/          # riwayat perubahan data keuangan
│   │   ├── users/             # profil & hapus akun sendiri; kelola & hapus akun (admin platform)
│   │   ├── admin/             # beranda admin platform
│   │   ├── audit/             # halaman audit log
│   │   ├── error-logs/        # halaman error log + pelapor error browser
│   │   ├── notifications/     # lonceng, notifikasi HP (push.ts), pengingat harian
│   │   └── pwa/               # tombol & dialog "Pasang aplikasi"
│   ├── components/            # UI yang dipakai lintas fitur
│   │   ├── ui/                # Button, Input, Dialog, ... (shadcn/ui)
│   │   ├── layout/            # AppHeader, HeaderNav, BottomNav, PageHeader, nav-config.ts
│   │   ├── data-table/        # DataTable global
│   │   ├── theme/, status-page/
│   │   └── date-picker, number-input, password-input, option-select, action-form, money, ...
│   ├── hooks/                 # React hooks bersama (use-action-result, use-form-reset, use-mobile)
│   ├── lib/                   # infrastruktur (bukan logika bisnis)
│   │   ├── db/                # koneksi, schema
│   │   ├── auth/              # password, session, google, dal, roles, permissions
│   │   ├── audit.ts           # logAudit(): keamanan akun, dibaca admin platform
│   │   ├── activity.ts        # logActivity(): data keuangan, dibaca pemiliknya
│   │   ├── error-log.ts       # logError(), dipakai instrumentation & catch block
│   │   ├── brand.ts           # nama produk, tagline, awalan cookie
│   │   ├── version.ts         # versi aplikasi untuk UI
│   │   ├── env.ts             # validasi environment variable
│   │   ├── email.ts, storage.ts   # layanan luar (opsional, fallback ke terminal/.storage)
│   │   ├── excel.ts           # toExcel(): file .xlsx untuk unduh data
│   │   └── dates.ts, periods.ts, format.ts, tokens.ts, request.ts, notify.ts (toast), utils.ts
│   ├── types/                 # tipe global (ActionResult)
│   ├── instrumentation.ts     # mencatat error server tak tertangani ke error_logs
│   └── proxy.ts               # (Next 16: pengganti middleware.ts) redirect cepat ke /login
```

Kenapa `src/`? Memisahkan kode aplikasi dari file konfigurasi di root.

Kenapa **feature-based** dan bukan `services/`, `controllers/`, `models/` global?
Karena semua yang berkaitan dengan satu domain ada di satu tempat. Saat aplikasi
membesar, Anda tidak perlu loncat ke 5 folder berbeda untuk satu fitur.

## 2. Isi satu folder fitur

```
features/assets/
├── components/        # asset-form.tsx, asset-actions.tsx ("use client" bila perlu)
├── constants.ts       # status, enum, label
├── schemas.ts         # zod: validasi input form
├── service.ts         # aturan bisnis MURNI (tanpa DB, tanpa Next) → mudah dites (opsional)
├── queries.ts         # baca data (server-only): cek session → query DB → DTO
└── actions.ts         # "use server": validasi → otorisasi → simpan + audit → revalidate
```

`features/assets` adalah **contoh acuan**: fitur baru disalin polanya dari sana.

### Arah dependensi (aturan paling penting)

```
app/  ──►  features/  ──►  lib/
```

- `app/` boleh import dari `features/` dan `components/`.
- `features/` boleh import dari `lib/`, `components/`, `types/`, `hooks/`.
- `lib/` dan `components/` tidak boleh import dari `features/` atau `app/`.
- Satu fitur sebaiknya tidak import isi internal fitur lain. Yang memang dipakai
  bersama: `households/access.ts` (hak akses), `funds/ledger.ts` (hitungan titipan),
  `notifications/service.ts`, dan file `constants.ts`. Selain itu, pindahkan
  bagian yang dipakai bersama ke `lib/` (atau `components/` untuk UI).
- Hindari barrel file (`index.ts` yang re-export semua) — sering mencampur kode
  server dan client sehingga kode server ikut terbundel ke browser.

## 3. Alur data

### Membaca data (Server Component)

```
page.tsx (Server Component)
   ├─► requireHousehold()               ← features/households/access.ts
   └─► features/assets/queries.ts       import "server-only"
          ├─ query DB dengan householdId  ← lib/db
          └─ return DTO                   ← hanya field yang dibutuhkan UI
```

```tsx
async function AssetsContent() {
  const { household } = await requireHousehold();
  const assets = await listAssets(household.id); // id dari sesi, bukan dari URL
  …
}
```

### Mengubah data (Server Action)

```
<ActionForm action={saveAsset}>  (Client Component)
   └─► features/assets/actions.ts   "use server"
          1. validasi input (zod)         ← JANGAN percaya data dari client
          2. verifySession + cek izin     ← autentikasi + otorisasi (can / requirePermission)
          3. cek kepemilikan/keberadaan   ← data ini milik Ruang Keluarga user ini?
          4. service (aturan bisnis)      ← bila ada
          5. simpan DB + logActivity      ← dalam satu transaksi; isi created_by/updated_by
          6. revalidate / redirect
          7. return ActionResult
```

Server Action adalah endpoint publik: siapa pun bisa memanggilnya dengan data
apa pun. Karena itu langkah 1–3 **wajib** di setiap action. Hasil action
ditangani di client dengan `useActionResult` + `notify` (toast).

### Kapan pakai `app/api/.../route.ts`?

Hanya untuk: webhook dari pihak ketiga, endpoint yang dipanggil aplikasi lain
(mobile app), cron job, atau polling ringan dari client (lonceng notifikasi).
Untuk form di aplikasi sendiri, pakai Server Action.

## 4. Keamanan berlapis

| Lapisan                         | Tugas                                                                                           |
| ------------------------------- | ----------------------------------------------------------------------------------------------- |
| `proxy.ts`                      | Cek cepat "ada cookie session?" → redirect ke /login                                            |
| `lib/auth/dal.ts`               | Verifikasi session sungguhan: user aktif, sesi perangkat belum dicabut, role (sumber kebenaran) |
| `features/households/access.ts` | Anggota Ruang Keluarga atau pengamat dana? (data keuangan)                                      |
| `queries` / `actions`           | Selalu menyaring dengan `householdId` / `fundId` hasil lapisan di atas                          |
| DTO                             | Hanya kirim field yang perlu ke client                                                          |

`proxy.ts` saja **tidak cukup** — semua pengecekan penting harus dekat ke data.

### Siapa boleh melihat apa

|                                     | Aset & saldo     | Dana titipan                      | Akun pengguna       |
| ----------------------------------- | ---------------- | --------------------------------- | ------------------- |
| Suami & istri (`household_members`) | ya               | kelola                            | -                   |
| Keluarga besar (`fund_viewers`)     | **tidak pernah** | hanya membaca dana yang dibagikan | -                   |
| Admin platform (`SUPERADMIN`)       | tidak            | tidak                             | nonaktifkan & hapus |

Pengguna biasa bisa menghapus akunnya sendiri di Akun → Keamanan (`deleteOwnAccount`):
ketik email + password. Pemilik yang masih punya pasangan harus mengeluarkan pasangan
dulu. Akun admin platform tidak punya tombol ini.

Akun admin platform hanya untuk mengelola aplikasi: tidak bisa membuat Ruang
Keluarga atau menerima undangan (tanpa permission `finance:use`), sehingga juga tidak
punya masa coba. Menu dan berandanya berbeda. Untuk mencatat keuangan pribadi,
pemilik aplikasi memakai akun lain.

Keluarga besar tidak punya `householdId`, sehingga query aset tidak bisa
dipanggil atas nama mereka. Halaman `/shared/[id]` hanya boleh memakai query dari
`features/funds` dan `features/activity`, **kecuali** query penempatan
(`listPlacementTargets`, `countPlacements`, `listHouseholdPlacements`): tabel
`fund_placements` memuat nama aset, jadi hanya untuk pengelola. Perubahannya dicatat
`logActivity` tanpa `entrustedFundId` supaya tidak muncul di riwayat dana.

Dana cair vs tidak cair ditentukan dari jenis aset (`ASSET_KIND_LIQUIDITY` di
`features/assets/constants.ts`). Titipan yang tidak tercatat di `fund_placements`
dianggap ada di aset cair.

### Pendaftaran

Daftar hanya butuh nama dan email. Sistem membuat password sementara
(`features/auth/temp-password.ts`, berlaku 24 jam) dan mengirimnya ke email itu.
Selama `users.temp_password_expires_at` terisi, `verifySession()` mengalihkan
semua halaman dan action ke `/change-password`, dan `getCurrentUser()`
mengembalikan `null`. Masuk pertama kali sekaligus membuktikan kepemilikan email
(`email_verified_at`).

Satu email hanya untuk satu akun. Halaman daftar menolak email yang sudah ada, dan
lupa password menolak yang belum terdaftar, dengan pesan di bawah isian. Karena
halaman itu memberi tahu siapa yang terdaftar, jumlah percobaannya dibatasi per IP.

### Masa aktif

Setiap Ruang Keluarga mendapat masa coba 60 hari, lalu langganan tahunan yang
dicatat admin platform di detail pengguna setelah pembayaran diterima (di luar
aplikasi). Aturan tanggalnya di `features/subscriptions/period.ts`.

Setelah habis, data hanya bisa dilihat dan diunduh. Setiap Server Action yang
mengubah data wajib `if (isReadOnly(actor)) return READ_ONLY;` setelah mengambil
hak akses; halaman yang isinya form memanggil `redirectIfReadOnly(household)`.
Pengecualian: mencabut akses orang lain dan meminta perpanjangan tetap boleh.
Keluarga besar tidak terpengaruh.

Menu admin platform diatur di `lib/auth/permissions.ts`. Kode mengecek
**permission** (`can(user, "user:manage")`), bukan role langsung. Satu user
memiliki satu role (`users.role`).

Dengan `cacheComponents: true`, komponen yang membaca `cookies()` (mis. data user
login) harus dibungkus `<Suspense>`, kalau tidak build akan error.

## 5. Layanan luar (semuanya opsional)

| Layanan                          | File                             | Bila env kosong (development)                            |
| -------------------------------- | -------------------------------- | -------------------------------------------------------- |
| Email (Resend)                   | `lib/email.ts`                   | isi email dicetak di terminal `pnpm dev`                 |
| Login Google                     | `lib/auth/google.ts`             | tombol Google tidak tampil; email & password tetap jalan |
| Notifikasi HP (Web Push)         | `features/notifications/push.ts` | kabar hanya tampil di lonceng                            |
| Penyimpanan file (Cloudflare R2) | `lib/storage.ts`                 | file disimpan di folder `.storage/` (tidak ikut git)     |

Pembersihan data lama (notifikasi, error log, riwayat perangkat) dijalankan
cron harian `app/api/cron/cleanup`; pengingat catat saldo dan masa aktif oleh
`app/api/cron/reminders`. Keduanya dijaga `CRON_SECRET` (`lib/cron.ts`). Tugas baru
ditambahkan ke daftar di route yang sesuai.

Kabar untuk pengguna dibuat dengan `createNotification()`
(`features/notifications/service.ts`): tampil di lonceng, lalu otomatis dikirim ke
HP yang mengaktifkannya. Karena bisa terbaca di layar kunci, **judul dan isinya
tidak boleh memuat nominal uang**. HP yang keluar, dikeluarkan, atau dipakai akun
lain berhenti menerima kabar (`push_devices`, dihapus di `features/auth/sessions.ts`).
Pengiriman email dipanggil terpisah oleh fitur yang membutuhkannya. Undangan lewat WhatsApp
hanya berupa tautan `wa.me` yang dibuka pengguna sendiri.

## 6. Referensi

Dokumentasi Next.js versi yang terpasang ada di `node_modules/next/dist/docs/`:

- `01-app/01-getting-started/02-project-structure.md`
- `01-app/02-guides/authentication.md` dan `authentication-with-cache-components.md`
- `01-app/02-guides/data-security.md`
- `01-app/02-guides/forms.md`
- `01-app/01-getting-started/16-proxy.md`
