# Panduan untuk Claude

SakuPasutri: PWA pencatat aset suami istri dan dana titipan keluarga. Next.js 16 (App Router, React 19, TypeScript, Tailwind v4,
shadcn/ui, PostgreSQL + Drizzle, iron-session). **Wajib** membaca dua dokumen
berikut sebelum menulis atau mengubah kode, dan mengikutinya:

1. [docs/CONVENTIONS.md](docs/CONVENTIONS.md): penamaan kode & database,
   penghapusan data, format (tab 2, LF), komponen reusable, layout PWA tanpa sidebar,
   Conventional Commits.
2. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): struktur folder, arah dependensi,
   alur data (query & Server Action), keamanan berlapis.

Next.js di proyek ini punya perubahan besar dibanding versi lama: baca
`AGENTS.md` dan dokumentasi di `node_modules/next/dist/docs/` sebelum memakai API Next.js.

## Aturan yang paling sering dilanggar

- Fungsi & variabel `camelCase`, class/type/komponen `PascalCase`, konstanta
  `UPPER_SNAKE_CASE`, file & folder `kebab-case`. Identifier berbahasa Inggris;
  komentar dan teks UI berbahasa Indonesia.
- Indentasi **2 spasi**, akhir baris **LF**, di semua jenis file.
- Tabel `snake_case` jamak. Foreign key `<tabel_tunggal>_id` (sekali `_id`);
  kolom pelaku `created_by` / `updated_by`; index `idx_<tabel>_<kolom>`.
- Tabel bisnis memakai `auditColumns()`. **Tidak ada soft delete atau cascade**:
  semua FK `RESTRICT`. Tabel baru wajib ikut dihapus di penghapusan akun
  (`features/households/service.ts` / `features/users/service.ts`).
- **Keluarga besar tidak boleh melihat aset.** Hak baca data keuangan hanya dari
  `features/households/access.ts`; `householdId` tidak pernah dari URL atau form.
- Perubahan data keuangan dicatat `logActivity`, keamanan akun `logAudit`.
  Audit log dibaca admin platform, jadi tidak boleh berisi data keuangan.
- Kabar ke pengguna lewat `createNotification` (lonceng + HP). **Tanpa nominal
  uang**: teksnya terbaca di layar kunci.
- Pakai komponen global di `src/components` (DataTable, DatePicker, NumberInput,
  PasswordInput, ActionForm, Money, ...) bila ada. Komponen khusus satu fitur
  tetap di `features/<fitur>/components`.
- UI **tanpa sidebar**: AppHeader + BottomNav (HP) / HeaderNav (desktop).
  Menu baru hanya lewat `components/layout/nav-config.ts`.
- Server Action: validasi zod → `verifySession`/`requirePermission` → cek
  kepemilikan data → simpan + log → revalidate → `ActionResult`.
- Commit mengikuti Conventional Commits: `tipe(scope): deskripsi bahasa Indonesia`.
- Sebelum menyatakan selesai: `pnpm typecheck` dan `pnpm lint` harus lolos.
- **Jangan membaca `CHANGELOG.md`** (dibuat otomatis oleh release-please dan makin
  panjang, tidak dibutuhkan untuk menulis kode) dan jangan menyuntingnya manual.
