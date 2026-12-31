# Konvensi Pengembangan

Standar penulisan kode, database, UI, dan commit untuk proyek yang dibuat dari
starter ini. **Wajib dibaca sebelum menulis kode** (oleh developer maupun
Claude; `CLAUDE.md` di root mengarahkan ke file ini). Bila ada yang bertentangan
dengan kebiasaan lama, dokumen inilah yang berlaku. Struktur folder dan alur
data ada di [ARCHITECTURE.md](./ARCHITECTURE.md).

Daftar isi:

1. [Bahasa](#1-bahasa)
2. [Format kode](#2-format-kode)
3. [Penamaan di kode](#3-penamaan-di-kode)
4. [Database](#4-database)
5. [Komponen reusable](#5-komponen-reusable)
6. [Layout & PWA](#6-layout--pwa)
7. [Checklist menambah fitur](#7-checklist-menambah-fitur)
8. [Commit & rilis](#8-commit--rilis)
9. [Definition of done](#9-definition-of-done)

---

## 1. Bahasa

| Bagian                                                                | Bahasa    |
| --------------------------------------------------------------------- | --------- |
| Komentar kode, dokumentasi, pesan commit (deskripsi)                  | Indonesia |
| Teks yang tampil di UI (label, pesan error, toast)                    | Indonesia |
| Identifier: nama tabel, kolom, fungsi, variabel, file, folder         | Inggris   |
| Tipe commit (`feat`, `fix`, ...) dan nilai konstanta (`OWNER`, `NEW`) | Inggris   |

Komentar menjelaskan **kenapa**, bukan mengulang **apa** yang sudah jelas dari kode.

## 2. Format kode

| Aturan                | Nilai                                        | Dipaksa oleh                                            |
| --------------------- | -------------------------------------------- | ------------------------------------------------------- |
| Indentasi             | **2 spasi** (bukan tab), di SEMUA jenis file | `.editorconfig`, `.prettierrc`, `.vscode/settings.json` |
| Akhir baris           | **LF**                                       | `.gitattributes`, `.editorconfig`, `.prettierrc`        |
| Lebar baris           | 120 karakter                                 | `.prettierrc`                                           |
| Encoding              | UTF-8, baris kosong di akhir file            | `.editorconfig`                                         |
| Urutan class Tailwind | otomatis                                     | `prettier-plugin-tailwindcss`                           |

- Jalankan `pnpm exec prettier --write <file>` pada file yang Anda ubah.
- File hasil generate (`database/migrations/*`, `pnpm-lock.yaml`) tidak diformat manual.
- Impor memakai alias `@/` (= `src/`), bukan path relatif naik-turun (`../../`).
  Pengecualian: `src/lib/db/schema.ts` memakai impor relatif karena dibaca drizzle-kit.

## 3. Penamaan di kode

| Jenis                            | Gaya                                             | Contoh                                      |
| -------------------------------- | ------------------------------------------------ | ------------------------------------------- |
| Fungsi                           | `camelCase`, diawali kata kerja                  | `createUser`, `getUserById`, `formatDate`   |
| Variabel & parameter             | `camelCase`                                      | `fullName`, `isActive`                      |
| Class                            | `PascalCase`                                     | `RateLimitError`                            |
| Type, interface, enum TypeScript | `PascalCase`                                     | `CurrentUser`, `ActionResult<T>`            |
| Komponen React                   | `PascalCase` (aturan React, walau berupa fungsi) | `UsersTable`, `PageHeader`                  |
| Hook                             | `camelCase` berawalan `use`                      | `useActionResult`                           |
| **Konstanta**                    | `UPPER_SNAKE_CASE`                               | `MAX_UPLOAD_SIZE`, `ROLES`, `PUBLIC_ROUTES` |
| Skema zod                        | `camelCase` berakhiran `Schema`                  | `createUserSchema`                          |
| Server Action                    | kata kerja + objek                               | `createUser`, `deleteUser`, `restoreUser`   |
| Variabel boolean                 | awalan `is` / `has` / `can` / `should`           | `isActive`, `hasError`, `canEdit`           |
| File & folder                    | `kebab-case`                                     | `user-create-form.tsx`, `error-logs/`       |
| Environment variable             | `UPPER_SNAKE_CASE`                               | `DATABASE_URL`                              |
| Nilai enum/status di DB dan kode | `UPPER_SNAKE_CASE` string                        | `"NEW"`, `"RESOLVED"`, `"OWNER"`            |

Yang dihitung **konstanta** (`UPPER_SNAKE_CASE`): nilai tetap di level modul yang
tidak berubah selama aplikasi berjalan (angka batas, daftar nilai, objek peta
label, regex). Variabel biasa di dalam fungsi tetap `camelCase` walau memakai
`const`.

Nama file mengikuti isinya: `actions.ts`, `queries.ts`, `schemas.ts`,
`service.ts`, `constants.ts` di dalam folder fitur (lihat ARCHITECTURE.md).

## 4. Database

Sumber kebenaran struktur tabel: `src/lib/db/schema.ts`. Perubahan struktur
**selalu** lewat migration (`pnpm db:generate`, `pnpm db:migrate`); lihat
[database/README.md](../database/README.md).

### 4.1 Penamaan

| Objek                                 | Aturan                                                       | Contoh                                  |
| ------------------------------------- | ------------------------------------------------------------ | --------------------------------------- |
| Tabel                                 | `snake_case`, **jamak**                                      | `users`, `audit_logs`                   |
| Kolom di database                     | `snake_case`                                                 | `full_name`, `created_at`               |
| Properti di Drizzle                   | `camelCase` (pemetaan otomatis dari kolom)                   | `fullName`, `createdAt`                 |
| Primary key                           | `id`, `varchar(36)` berisi UUID dari aplikasi                | `id`                                    |
| **Foreign key**                       | `<nama_tabel_tunggal>_id`                                    | `user_id`, `project_id`                 |
| Kolom pelaku standar                  | `created_by`, `updated_by` (**tanpa** `_id`), berisi id user |                                         |
| Lebih dari satu FK ke tabel yang sama | `<peran>_<tabel_tunggal>_id`                                 | `approver_user_id`, `recipient_user_id` |
| Boolean                               | awalan `is_` / `has_`                                        | `is_active`                             |
| Waktu                                 | akhiran `_at`, tipe `timestamptz`                            | `created_at`, `expires_at`              |
| Tanggal saja                          | akhiran `_date`, tipe `date`                                 | `transaction_date`                      |
| Index biasa                           | `idx_<tabel>_<kolom>`                                        | `idx_sessions_user_id_created_at`       |
| Unique index                          | `uq_<tabel>_<kolom>`                                         | `uq_users_email`                        |
| Check constraint                      | `ck_<tabel>_<nama>`                                          | `ck_users_role`                         |
| Nilai status/role/tipe                | `UPPER_SNAKE_CASE` + CHECK constraint                        | `'NEW'`, `'OWNER'`                      |

FK ditulis sebagai `<tabel_tunggal>_id` **sekali** saja. Jangan membuat nama
seperti `created_by_id`, `user_id_idx`, atau `idx_users_id_id`: awalan `idx_`
menggantikan akhiran `_idx`, dan kolom pelaku memakai `_by` tanpa `_id`.

### 4.2 Kolom standar

Setiap **tabel bisnis** memakai helper `auditColumns()` di `schema.ts`, sehingga
punya kolom berikut:

| Kolom        | Tipe                                         | Isi                                           |
| ------------ | -------------------------------------------- | --------------------------------------------- |
| `id`         | `varchar(36)` PK                             | UUID                                          |
| `created_at` | `timestamptz` not null, default now          | kapan dibuat                                  |
| `updated_at` | `timestamptz` not null, otomatis tiap UPDATE | kapan terakhir diubah                         |
| `created_by` | `varchar(36)` FK → `users.id`                | siapa membuat; `NULL` = akunnya sudah dihapus |
| `updated_by` | `varchar(36)` FK → `users.id`                | siapa terakhir mengubah                       |

Isi `created_by` / `updated_by` dari user yang login (`user.id` dari DAL), **bukan**
dari input browser. Tabel baru dibuat dengan pola:

```ts
export const projects = pgTable(
  "projects",
  {
    id: id(),
    name: varchar("name", { length: 100 }).notNull(),
    householdId: reference("household_id", () => households.id).notNull(),
    ...auditColumns(),
  },
  (t) => [uniqueIndex("uq_projects_household_id_name").on(t.householdId, t.name)],
);
```

### 4.3 Daftar tabel

| Kelompok       | Tabel                               | Isi                                                                                                                                                                                                         |
| -------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Akun           | `users`                             | nama, email, `password_hash` (kosong bila hanya memakai Google), `temp_password_expires_at` (terisi = password sementara), `google_subject`, `role` (`USER` / `SUPERADMIN`), `is_active`, `session_version` |
|                | `auth_tokens`                       | tautan password baru (hanya hash)                                                                                                                                                                           |
|                | `sessions`, `login_attempts`        | perangkat yang masuk; pembatas percobaan                                                                                                                                                                    |
|                | `push_devices`                      | HP/browser yang menerima notifikasi                                                                                                                                                                         |
| Ruang Keluarga | `households`, `household_members`   | wadah data suami & istri; `OWNER` / `MEMBER`, `HUSBAND` / `WIFE`                                                                                                                                            |
|                | `invitations`                       | undangan sekali pakai (pasangan, atau pengamat bila `entrusted_fund_id` terisi)                                                                                                                             |
|                | `subscriptions`                     | langganan tahunan, satu baris per perpanjangan (masa coba ada di `households`)                                                                                                                              |
| Aset           | `asset_accounts`                    | rekening, reksa dana, emas, dst.                                                                                                                                                                            |
|                | `balance_periods`, `asset_balances` | saldo per akun per bulan (periode = tanggal 1)                                                                                                                                                              |
| Dana titipan   | `entrusted_funds`                   | dana milik keluarga yang dipegang suami/istri                                                                                                                                                               |
|                | `fund_transactions`                 | uang masuk/keluar                                                                                                                                                                                           |
|                | `fund_loans`, `loan_repayments`     | pinjaman dan cicilannya                                                                                                                                                                                     |
|                | `fund_viewers`                      | keluarga besar yang boleh melihat satu dana                                                                                                                                                                 |
|                | `fund_placements`                   | di aset mana uang satu dana disimpan; hanya untuk suami & istri (memuat nama aset)                                                                                                                          |
| Log            | `activity_logs`                     | perubahan data keuangan, untuk pemilik datanya                                                                                                                                                              |
|                | `audit_logs`                        | keamanan akun, untuk admin platform; tanpa data keuangan                                                                                                                                                    |
|                | `error_logs`, `notifications`       | masalah teknis; lonceng                                                                                                                                                                                     |

### 4.4 Menghapus data

- **Tidak ada soft delete dan tidak ada cascade.** Semua foreign key
  `RESTRICT`: data yang sudah dipakai tabel lain ditolak database saat dihapus.
- Server Action menangkap penolakan itu dengan `isForeignKeyViolation(error)`
  (`lib/db`) dan memberi pesan yang bisa dipahami, misal "Aset ini sudah punya
  catatan saldo, jadi hanya bisa ditutup."
- Yang perlu berhenti dipakai tetapi punya riwayat memakai `is_active = false`
  (aset ditutup, akun dinonaktifkan).
- Penghapusan di dana titipan tetap terlihat di `activity_logs`, sehingga
  keluarga tahu ada catatan yang dihapus.
- **Satu-satunya pengecualian: hapus akun**, oleh admin platform atau pemilik akunnya
  sendiri (Akun → Keamanan), lewat `features/users/service.ts` + `features/households/service.ts`. Semua data
  milik akun dihapus dari tabel anak ke induk dalam satu transaksi. **Tabel baru
  yang menempel ke Ruang Keluarga atau user wajib ditambahkan di sana**; bila
  lupa, hapus akun gagal karena ditolak database.

### 4.5 Aturan lain

- Jangan mengubah, mengganti nama, atau menghapus migration yang sudah dijalankan.
- Uang disimpan sebagai `bigint` bilangan bulat dalam satuan terkecil yang
  dipakai bisnis (rupiah bulat), bukan `float`/`decimal`. `SUM()` PostgreSQL
  dikembalikan sebagai string; petakan dengan `.mapWith(Number)`. Tampilan
  memakai `<Money>` (`components/money.tsx`, ikut tombol sembunyikan
  nominal) atau `formatRupiah()` (`lib/format.ts`) untuk teks.
- Semua waktu `timestamptz`. Hari kalender dihitung dengan zona waktu
  `APP_TIMEZONE` (`lib/dates.ts`), bukan zona server.
- Kolom password hanya berisi hash (bcrypt), tidak pernah teks asli.

## 5. Komponen reusable

**Aturan: selalu pakai komponen global bila ada.** Sebelum menulis UI baru,
cek `src/components/` dulu. Jangan membuat `<input>`, tabel, atau pemilih
tanggal sendiri di dalam fitur bila komponen globalnya sudah tersedia.

| Kebutuhan                                       | Pakai                                                                             | Lokasi                                           |
| ----------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------ |
| Tabel data (urut, filter, paginasi)             | `DataTable` (+ `data-table-filters`)                                              | `components/data-table/`                         |
| Input teks                                      | `Input`, `Textarea`, `Field`                                                      | `components/ui/`                                 |
| Input angka                                     | `NumberInput`                                                                     | `components/number-input.tsx`                    |
| Input tanggal                                   | `DatePicker`                                                                      | `components/date-picker.tsx`                     |
| Input password                                  | `PasswordInput`                                                                   | `components/password-input.tsx`                  |
| Form simpan data (error, toast, pindah halaman) | `ActionForm`                                                                      | `components/action-form.tsx`                     |
| Baris form: label + isian + error               | `TextField`, `FormField`                                                          | `components/text-field.tsx`                      |
| Pilihan 2 sampai 4 berbentuk tombol             | `ChoiceCards`                                                                     | `components/choice-cards.tsx`                    |
| Nominal rupiah                                  | `Money`                                                                           | `components/money.tsx`                           |
| Daftar menu, keadaan kosong, baris aksi         | `MenuList`, `EmptyState`, `ActionRow`                                             | `components/`                                    |
| Pilihan dari daftar                             | `OptionSelect`, `Select`, `Combobox`                                              | `components/option-select.tsx`, `components/ui/` |
| Tombol, kartu, dialog, tab, badge, toast        | `Button`, `Card`, `Dialog`, `AlertDialog` (konfirmasi), `Tabs`, `Badge`, `notify` | `components/ui/`, `lib/notify.ts`                |
| Judul halaman & tombol kembali                  | `PageHeader`                                                                      | `components/layout/page-header.tsx`              |
| Tombol salin                                    | `CopyButton`                                                                      | `components/copy-button.tsx`                     |
| Dialog konfirmasi aksi (dengan alasan opsional) | `ActionDialog`                                                                    | `components/action-dialog.tsx`                   |
| Badge status berwarna                           | `ToneBadge` (petakan status fitur ke tone)                                        | `components/tone-badge.tsx`                      |

Kapan membuat komponen **global** vs **per fitur**:

- **Per fitur** (`features/<fitur>/components/`): komponen yang hanya dibutuhkan
  fitur itu (form khusus, tabel khusus domain, badge status domain). Jangan
  dipaksakan menjadi global atau generik.
- **Global** (`components/`): komponen yang tidak membawa pengetahuan domain
  dan dipakai (atau jelas akan dipakai) oleh **dua fitur atau lebih**. Bila
  komponen per fitur ternyata dibutuhkan fitur lain, pindahkan ke `components/`
  dan perbarui impornya, jangan menyalinnya.
- Komponen global tidak boleh mengimpor dari `features/`.
- Komponen shadcn baru ditambahkan lewat CLI shadcn ke `components/ui/` (gaya
  `base-nova`, lihat `components.json`).

## 6. Layout & PWA

Aplikasi ini adalah **PWA yang dipakai di HP dan PC**, **tanpa sidebar**:

```
HP                                   Desktop
+-----------------------------+      +--------------------------------------------+
| logo        mata lonceng me |      | logo   Beranda Aset Titipan Akun  [+] (AB) |
+-----------------------------+      +--------------------------------------------+
| konten                      |      | konten (max-w-6xl)                         |
+-----------------------------+      +--------------------------------------------+
| Beranda Aset (+) Titipan Akun|
+-----------------------------+
```

- Menu utama hanya dari `components/layout/nav-config.ts` (dipakai `BottomNav`
  dan `HeaderNav`), maksimal lima tempat di bar bawah. Halaman lain dibuka
  dari halaman induknya, memakai `PageHeader backHref`.
- Header desktop: kartu di atas pita hijau (`bg-hero`), logo di kiri, menu berikon di
  tengah (yang aktif berbentuk pil), tombol dan avatar di kanan. Di HP header tetap polos.
- Ada dua menu: suami/istri (gambar di atas) dan admin platform (Beranda,
  Pengguna, Audit, Error, Akun; tanpa tombol Catat dan tombol mata). Keluarga besar
  melihat `/shared/[id]`: satu kolom, huruf besar, tanpa menu.
- **Warna kuning (`trust`) khusus untuk uang titipan**, hijau toska (`brand`)
  untuk milik sendiri. Jangan dipakai untuk arti lain. Naik/turun memakai
  `gain` / `loss` dan selalu disertai tanda + atau −.
- Mobile-first: isian dan tombol seragam setinggi 40px (`h-10`); teks isian 14px (`text-sm`) di HP maupun desktop (iOS yang memperbesar halaman saat fokus sengaja diabaikan). Hormati `safe-area-inset`, form
  nyaman diisi dengan satu tangan, kolom tabel lebar harus bisa di-scroll.
- Validasi form tampil sebagai teks merah di bawah isian (label dan border ikut merah),
  bukan balon bawaan browser atau toast, dan hilang begitu isiannya diubah
  (`hooks/use-field-errors.ts`, sudah terpasang di `ActionForm` dan `ActionDialog`). Server
  Action mengembalikan `fieldError(...)`. Isian wajib cukup diberi `required`: tanda `*`
  merah di label muncul sendiri. Isian opsional tanpa tanda atau tulisan apa pun. Fokus isian hanya mengubah warna border, tanpa `ring`.
- Form dikosongkan saat halamannya ditinggalkan (`hooks/use-on-leave.ts`). `ActionForm` dan
  `ActionDialog` sudah melakukannya; state tambahan di luar keduanya memakai `useOnLeave`.
- Loading selalu berupa skeleton dari `components/page-skeletons.tsx` (fallback
  `<Suspense>`). Halaman yang datanya berganti lewat URL (bulan, tab, filter) memberi
  `key` pada `<Suspense>`-nya.
- Komponen yang membaca cookie (data user login) dibungkus `<Suspense>`
  (`cacheComponents: true`), lihat ARCHITECTURE.md.
- Identitas aplikasi (nama, tagline, logo, warna) diganti di `lib/brand.ts`,
  `components/layout/logo-mark.tsx`, `app/icon.svg`, dan `app/globals.css`;
  lalu `pnpm icons:generate`.

## 7. Checklist menambah fitur

1. Tambah tabel di `src/lib/db/schema.ts` mengikuti bagian 4 (kolom standar,
   FK RESTRICT, penamaan). `pnpm db:generate --name=nama_singkat`, periksa SQL,
   `pnpm db:migrate`.
2. Data keuangan: ambil hak akses dari `features/households/access.ts`, dan
   tambahkan tabelnya ke penghapusan akun (bagian 4.4). Menu admin platform:
   tambah permission di `lib/auth/permissions.ts`.
3. Buat folder `features/<fitur>/` (`constants.ts`, `schemas.ts`, `service.ts`,
   `queries.ts`, `actions.ts`, `components/`), pola sama dengan `features/assets`.
4. Catat setiap perubahan: data keuangan lewat `logActivity` (`lib/activity.ts`,
   label di `features/activity/constants.ts`); keamanan akun lewat `logAudit`
   (`lib/audit.ts`, label di `features/audit/constants.ts`). Jangan tertukar:
   audit log dibaca admin platform.
5. Buat halaman di `src/app/(app)/<fitur>/` (hanya routing, tipis).
6. Beri jalan masuk dari halaman induknya (bagian 6).
7. Pakai komponen global (bagian 5). Server Action: ikuti 7 langkah di
   ARCHITECTURE.md bagian 3.

## 8. Commit & rilis

### 8.1 Format commit (Conventional Commits)

```
<tipe>(<scope>): <deskripsi singkat bahasa Indonesia>

[isi opsional: kenapa perubahan ini dibuat]

[BREAKING CHANGE: penjelasan, bila ada]
```

| Tipe                                                      | Dipakai untuk                      | Efek versi                                         |
| --------------------------------------------------------- | ---------------------------------- | -------------------------------------------------- |
| `feat`                                                    | fitur baru                         | minor                                              |
| `fix`                                                     | perbaikan bug                      | patch                                              |
| `perf`                                                    | peningkatan performa               | tampil di changelog, tidak menaikkan versi sendiri |
| `refactor`                                                | perapihan kode tanpa ubah perilaku | tampil di changelog, tidak menaikkan versi sendiri |
| `docs`, `style`, `test`, `build`, `ci`, `chore`, `revert` | selain di atas                     | tidak tampil, tidak menaikkan versi                |
| tipe apa pun diakhiri `!` atau ada `BREAKING CHANGE:`     | perubahan yang merusak             | major                                              |

- **Scope** = nama fitur/area dalam huruf kecil: `users`, `auth`, `data-table`, `db`.
- Contoh: `feat(users): tambah filter role`, `fix(auth): logout mencabut sesi perangkat`,
  `feat(funds)!: tanggal catatan wajib diisi`.
- Hook Husky (`.husky/commit-msg`) menjalankan commitlint dan **menolak** commit
  yang formatnya salah. Aturannya di `commitlint.config.mjs`.
- Selama versi masih di bawah 1.0, `feat` menaikkan minor dan breaking change
  juga hanya menaikkan minor (`bump-minor-pre-major`). Naik ke 1.0.0 dilakukan
  sengaja: commit kosong dengan footer `Release-As: 1.0.0`.

### 8.2 Changelog & versi otomatis (release-please)

- Setiap push ke `main`, GitHub Action `release-please` membuat/memperbarui satu
  **Release PR** berisi kenaikan versi di `package.json` dan entri `CHANGELOG.md`
  yang disusun dari commit.
- **Commit dan push yang sering TIDAK menaikkan versi.** Versi baru naik hanya
  saat Release PR di-merge; commit yang menumpuk masuk ke satu rilis.
- Saat Release PR di-merge: tag `vX.Y.Z` dan GitHub Release dibuat otomatis.
- Versi tampil di aplikasi (footer halaman login dan menu user) lewat
  `lib/version.ts`. Di build non-production ditambah 7 karakter commit.
- Syarat sekali saja di GitHub: Settings → Actions → General →
  **Allow GitHub Actions to create and approve pull requests**.

### 8.3 Memulai proyek baru dari starter

Setelah clone starter untuk proyek baru:

1. Ganti `name` di `package.json`, lalu `pnpm release:reset` (versi → `0.1.0`,
   `CHANGELOG.md` dikosongkan, manifest release-please direset).
2. Hapus tag/GitHub Release milik starter bila ikut ter-clone
   (`git tag -d vX.Y.Z`).
3. Ganti identitas di `lib/brand.ts` (nama produk, awalan cookie) dan logo.
4. `pnpm install`, isi `.env` dari `.env.example`, `pnpm db:migrate`,
   `pnpm db:create-superadmin email password "Nama"`.

Mengulang penomoran di tengah proyek: jalankan `pnpm release:reset [versi]`,
hapus tag lama, lalu commit.

## 9. Definition of done

Sebuah perubahan dianggap selesai bila:

- [ ] `pnpm typecheck` dan `pnpm lint` lolos tanpa error.
- [ ] Penamaan mengikuti bagian 3 dan 4; indentasi 2 spasi, LF.
- [ ] Memakai komponen global bila ada (bagian 5).
- [ ] Query data keuangan memakai `householdId` / `fundId` dari `features/households/access.ts`.
- [ ] Server Action data keuangan mengecek `isReadOnly` (ARCHITECTURE.md, "Masa aktif").
- [ ] Tabel baru ikut terhapus saat akun dihapus (bagian 4.4).
- [ ] Server Action: validasi zod → verifySession/permission → kepemilikan → simpan + log →
      revalidate → `ActionResult`.
- [ ] Perubahan struktur database lewat migration baru, tidak menyunting yang lama.
- [ ] Diuji di lebar layar HP dan PC.
- [ ] Commit mengikuti Conventional Commits.
