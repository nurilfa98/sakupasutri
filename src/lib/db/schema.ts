// Schema Drizzle = sumber kebenaran struktur database. Dari file ini
// drizzle-kit membuat file migration di database/migrations (pnpm db:generate),
// dan Drizzle memberi tipe otomatis untuk setiap query.
//
// Aturan penamaan dan penghapusan data: docs/CONVENTIONS.md. Ringkasnya:
// - Tabel snake_case jamak; kolom snake_case di DB, camelCase di Drizzle.
// - Foreign key = <nama_tabel_tunggal>_id (user_id). Kolom pelaku standar
//   created_by / updated_by (tanpa _id) berisi id user.
// - Index idx_<tabel>_<kolom>, unique uq_<tabel>_<kolom>, check ck_<tabel>_<nama>.
// - TIDAK ada soft delete dan TIDAK ada cascade. Semua foreign key RESTRICT:
//   data yang sudah dipakai tabel lain ditolak saat dihapus. Satu-satunya jalan
//   menghapus semuanya adalah hapus akun (features/users/service.ts).
// - Uang = bigint dalam rupiah utuh (tanpa sen).
//
// Catatan: file ini dibaca drizzle-kit di luar Next.js, jadi JANGAN memakai
// alias "@/" di sini (pakai import relatif).
//
// Referensi:
// - https://orm.drizzle.team/docs/sql-schema-declaration
// - https://orm.drizzle.team/docs/indexes-constraints

import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";
import { ASSET_KINDS, OWNERSHIPS } from "../../features/assets/constants";
import { FUND_CATEGORIES } from "../../features/funds/constants";
import { ROLES } from "../auth/roles";

// ---------------------------------------------------------------------------
// Helper kolom
// ---------------------------------------------------------------------------

// Kolom id bertipe VARCHAR(36) berisi UUID. UUID dibuat di sisi aplikasi
// dengan crypto.randomUUID() yang sudah tersedia di Node.js.
const id = () =>
  varchar("id", { length: 36 })
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

// Semua waktu memakai "timestamp with time zone". TIMESTAMP biasa tidak
// menyimpan zona waktu, sehingga jam 09:00 WIB dan 09:00 WITA terbaca sama.
const timestamptz = (name: string) => timestamp(name, { withTimezone: true });

const createdAt = () => timestamptz("created_at").notNull().defaultNow();

// DEFAULT di SQL hanya terisi saat INSERT. $onUpdate membuat Drizzle mengisi
// ulang kolom ini di setiap UPDATE.
const updatedAt = () =>
  timestamptz("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

// Foreign key RESTRICT ke kolom id tabel lain. Memakai AnyPgColumn agar tabel
// boleh saling merujuk tanpa error tipe sirkular.
const reference = (name: string, target: () => AnyPgColumn) =>
  varchar(name, { length: 36 }).references(target, { onDelete: "restrict" });

const userRef = (name: string) => reference(name, () => users.id);

// Uang dalam rupiah utuh. mode "number" aman sampai 9 kuadriliun rupiah.
const rupiah = (name: string) => bigint(name, { mode: "number" });

// Tanggal kalender tanpa jam, berupa teks "2026-12-01".
const calendarDate = (name: string) => date(name, { mode: "string" });

// Daftar nilai untuk CHECK constraint, dibuat dari konstanta yang sama dengan
// yang dipakai form dan validasi.
const inList = (column: string, values: readonly string[]) =>
  sql.raw(`"${column}" IN (${values.map((value) => `'${value}'`).join(", ")})`);

// Kolom standar SEMUA tabel bisnis (docs/CONVENTIONS.md, bagian "Kolom standar").
// Pelaku menjadi NULL bila akunnya dihapus admin platform.
const auditColumns = () => ({
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  createdBy: userRef("created_by"),
  updatedBy: userRef("updated_by"),
});

// Foto bukti (nota, kuitansi, bukti transfer) di lib/storage.ts.
const proofColumns = () => ({
  proofKey: varchar("proof_key", { length: 200 }),
  proofType: varchar("proof_type", { length: 50 }),
});

// ---------------------------------------------------------------------------
// Pengguna & sesi
// ---------------------------------------------------------------------------

// Satu user = satu role (kolom role, tanpa tabel roles). Daftar role ada di
// lib/auth/roles.ts; CHECK constraint di bawah dibuat dari daftar yang sama.
export const users = pgTable(
  "users",
  {
    id: id(),
    fullName: varchar("full_name", { length: 100 }).notNull(),
    email: varchar("email", { length: 100 }).notNull(),
    // NULL = belum pernah masuk. Terisi saat pertama masuk, karena password
    // sementaranya hanya bisa didapat dari kotak masuk email itu.
    emailVerifiedAt: timestamptz("email_verified_at"),
    // NULL = akun hanya memakai login Google.
    passwordHash: varchar("password_hash", { length: 255 }),
    // Terisi = password_hash berisi password SEMENTARA buatan sistem: berlaku sampai
    // waktu ini dan wajib diganti sebelum memakai aplikasi. NULL = password sendiri.
    tempPasswordExpiresAt: timestamptz("temp_password_expires_at"),
    // "sub" dari Google: id akun Google yang tidak pernah berubah walau
    // emailnya diganti. NULL = belum pernah login lewat Google.
    googleSubject: varchar("google_subject", { length: 255 }),
    role: varchar("role", { length: 20 }).notNull().default("USER"),
    // false = dinonaktifkan admin platform (tidak bisa login, data tetap ada).
    isActive: boolean("is_active").notNull().default(true),
    // Disimpan juga di cookie session. Setiap password diganti/di-reset, angka
    // ini dinaikkan sehingga semua session lama (di HP/laptop lain) tidak
    // berlaku lagi. Lihat lib/auth/dal.ts.
    sessionVersion: integer("session_version").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("uq_users_email").on(t.email),
    uniqueIndex("uq_users_google_subject").on(t.googleSubject),
    // Hanya boleh ada SATU superadmin (admin platform).
    uniqueIndex("uq_users_role_superadmin")
      .on(t.role)
      .where(sql`${t.role} = 'SUPERADMIN'`),
    check("ck_users_role", inList("role", ROLES)),
  ],
);

// Token sekali pakai yang dikirim lewat email. Yang disimpan hanya hash-nya,
// sehingga isi database tidak bisa dipakai untuk mengambil alih akun.
export const authTokens = pgTable(
  "auth_tokens",
  {
    id: id(),
    userId: userRef("user_id").notNull(),
    purpose: varchar("purpose", { length: 20 }).notNull(), // RESET_PASSWORD
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    expiresAt: timestamptz("expires_at").notNull(),
    usedAt: timestamptz("used_at"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("uq_auth_tokens_token_hash").on(t.tokenHash),
    index("idx_auth_tokens_user_id").on(t.userId),
    check("ck_auth_tokens_purpose", sql`${t.purpose} IN ('RESET_PASSWORD')`),
  ],
);

// Perangkat yang sedang login: SATU baris per login. `id` disimpan di cookie
// sesi; cookie hanya berlaku bila barisnya ada dan belum dicabut
// (lib/auth/dal.ts), sehingga satu perangkat bisa dikeluarkan tanpa menyentuh
// perangkat lain (session_version hanya untuk "semua perangkat", misal setelah
// ganti/reset password). Ditulis hanya saat login, logout, dan pencabutan,
// tidak di setiap request.
//
// device_id = ID acak browser (cookie tahan lama): login ulang dari browser
// yang sama bukan "perangkat baru". Baris kedaluwarsa dibersihkan berkala.
export const sessions = pgTable(
  "sessions",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: userRef("user_id").notNull(),
    deviceId: varchar("device_id", { length: 36 }).notNull(),
    // Hasil baca User-Agent, mis. "Chrome di Android".
    deviceLabel: varchar("device_label", { length: 120 }).notNull(),
    ipAddress: varchar("ip_address", { length: 45 }),
    // Perkiraan kota dari IP (header Vercel), mis. "Jakarta, Indonesia".
    location: varchar("location", { length: 100 }),
    createdAt: createdAt(),
    expiresAt: timestamptz("expires_at").notNull(),
    revokedAt: timestamptz("revoked_at"),
    // LOGOUT | REVOKED (dikeluarkan dari perangkat lain) | PASSWORD | REPLACED | LIMIT
    revokedReason: varchar("revoked_reason", { length: 20 }),
  },
  (t) => [
    index("idx_sessions_user_id_created_at").on(t.userId, t.createdAt),
    index("idx_sessions_expires_at").on(t.expiresAt),
  ],
);

// Catatan setiap percobaan login/daftar/lupa password, dipakai untuk rate
// limiting. Dipisah dari audit_logs karena isinya banyak, bisa dari email yang
// tidak terdaftar, dan dibersihkan berkala.
export const loginAttempts = pgTable(
  "login_attempts",
  {
    id: id(),
    // Email, atau kunci lain berawalan seperti "reset:<email>".
    email: varchar("email", { length: 150 }).notNull(),
    ipAddress: varchar("ip_address", { length: 45 }),
    success: boolean("success").notNull(),
    createdAt: createdAt(),
  },
  // Query rate limit selalu berbentuk "email/IP ini, sejak waktu X",
  // jadi index-nya gabungan (kolom pencarian, created_at).
  (t) => [
    index("idx_login_attempts_email_created_at").on(t.email, t.createdAt),
    index("idx_login_attempts_ip_address_created_at").on(t.ipAddress, t.createdAt),
  ],
);

// ---------------------------------------------------------------------------
// Ruang Keluarga (suami & istri)
// ---------------------------------------------------------------------------

// Wadah data satu pasangan. Semua aset dan dana titipan menempel ke sini.
export const households = pgTable("households", {
  id: id(),
  name: varchar("name", { length: 60 }).notNull(),
  // Hari terakhir masa coba (features/subscriptions/period.ts).
  trialEndsOn: calendarDate("trial_ends_on").notNull(),
  // Terisi saat suami/istri meminta perpanjangan; dikosongkan setelah diperpanjang.
  renewalRequestedAt: timestamptz("renewal_requested_at"),
  ...auditColumns(),
});

// Langganan tahunan yang sudah dibayar, satu baris per perpanjangan. Pelakunya
// admin platform. Masa aktif = yang paling akhir dari masa coba dan tabel ini.
export const subscriptions = pgTable(
  "subscriptions",
  {
    id: id(),
    householdId: reference("household_id", () => households.id).notNull(),
    startsOn: calendarDate("starts_on").notNull(),
    endsOn: calendarDate("ends_on").notNull(),
    ...auditColumns(),
  },
  (t) => [
    uniqueIndex("uq_subscriptions_household_id_starts_on").on(t.householdId, t.startsOn),
    check("ck_subscriptions_ends_on", sql`${t.endsOn} >= ${t.startsOn}`),
  ],
);

// Anggota Ruang Keluarga: melihat SEMUA data di dalamnya. Keluarga besar TIDAK
// pernah ada di tabel ini (mereka di fund_viewers), dan itulah yang membuat
// aset tidak bisa mereka buka.
export const householdMembers = pgTable(
  "household_members",
  {
    id: id(),
    householdId: reference("household_id", () => households.id).notNull(),
    userId: userRef("user_id").notNull(),
    memberRole: varchar("member_role", { length: 10 }).notNull(), // OWNER | MEMBER
    spouse: varchar("spouse", { length: 10 }).notNull(), // HUSBAND | WIFE
    createdAt: createdAt(),
  },
  (t) => [
    // Satu akun hanya punya satu Ruang Keluarga.
    uniqueIndex("uq_household_members_user_id").on(t.userId),
    // Satu suami dan satu istri per Ruang Keluarga.
    uniqueIndex("uq_household_members_household_id_spouse").on(t.householdId, t.spouse),
    check("ck_household_members_member_role", sql`${t.memberRole} IN ('OWNER', 'MEMBER')`),
    check("ck_household_members_spouse", sql`${t.spouse} IN ('HUSBAND', 'WIFE')`),
  ],
);

// ---------------------------------------------------------------------------
// Aset & saldo bulanan
// ---------------------------------------------------------------------------

export const assetAccounts = pgTable(
  "asset_accounts",
  {
    id: id(),
    householdId: reference("household_id", () => households.id).notNull(),
    name: varchar("name", { length: 60 }).notNull(),
    kind: varchar("kind", { length: 30 }).notNull(),
    ownership: varchar("ownership", { length: 10 }).notNull(), // HUSBAND | WIFE | JOINT
    note: varchar("note", { length: 200 }),
    // false = ditutup: tidak ditanyakan lagi saat mencatat saldo, riwayatnya tetap ada.
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    ...auditColumns(),
  },
  (t) => [
    uniqueIndex("uq_asset_accounts_household_id_ownership_name").on(t.householdId, t.ownership, t.name),
    check("ck_asset_accounts_kind", inList("kind", ASSET_KINDS)),
    check("ck_asset_accounts_ownership", inList("ownership", OWNERSHIPS)),
  ],
);

// Satu baris per bulan yang sudah dicatat (tanggal selalu 1).
export const balancePeriods = pgTable(
  "balance_periods",
  {
    id: id(),
    householdId: reference("household_id", () => households.id).notNull(),
    periodDate: calendarDate("period_date").notNull(),
    // Titipan yang dipegang pada tanggal itu. NULL = dihitung dari catatan Dana
    // Titipan. Terisi hanya untuk bulan lama hasil impor, ketika tanggal
    // transaksinya tidak diketahui.
    entrustedAmount: rupiah("entrusted_amount"),
    ...auditColumns(),
  },
  (t) => [
    uniqueIndex("uq_balance_periods_household_id_period_date").on(t.householdId, t.periodDate),
    check("ck_balance_periods_period_date", sql`extract(day from ${t.periodDate}) = 1`),
  ],
);

export const assetBalances = pgTable(
  "asset_balances",
  {
    id: id(),
    balancePeriodId: reference("balance_period_id", () => balancePeriods.id).notNull(),
    assetAccountId: reference("asset_account_id", () => assetAccounts.id).notNull(),
    amount: rupiah("amount").notNull(),
    ...auditColumns(),
  },
  (t) => [
    uniqueIndex("uq_asset_balances_balance_period_id_asset_account_id").on(t.balancePeriodId, t.assetAccountId),
    index("idx_asset_balances_asset_account_id").on(t.assetAccountId),
    check("ck_asset_balances_amount", sql`${t.amount} >= 0`),
  ],
);

// ---------------------------------------------------------------------------
// Dana Titipan
// ---------------------------------------------------------------------------

export const entrustedFunds = pgTable(
  "entrusted_funds",
  {
    id: id(),
    householdId: reference("household_id", () => households.id).notNull(),
    name: varchar("name", { length: 60 }).notNull(),
    description: varchar("description", { length: 200 }),
    // Siapa yang memegang uangnya: titipan mengurangi kekayaan bersih orang ini.
    holder: varchar("holder", { length: 10 }).notNull(), // HUSBAND | WIFE
    ...auditColumns(),
  },
  (t) => [
    uniqueIndex("uq_entrusted_funds_household_id_name").on(t.householdId, t.name),
    check("ck_entrusted_funds_holder", sql`${t.holder} IN ('HUSBAND', 'WIFE')`),
  ],
);

// Uang masuk (IN) dan keluar (OUT). transaction_date NULL hanya untuk data lama
// hasil impor; catatan baru wajib bertanggal (features/funds/schemas.ts).
export const fundTransactions = pgTable(
  "fund_transactions",
  {
    id: id(),
    entrustedFundId: reference("entrusted_fund_id", () => entrustedFunds.id).notNull(),
    direction: varchar("direction", { length: 3 }).notNull(), // IN | OUT
    amount: rupiah("amount").notNull(),
    transactionDate: calendarDate("transaction_date"),
    description: varchar("description", { length: 150 }).notNull(),
    category: varchar("category", { length: 20 }), // hanya untuk OUT
    counterparty: varchar("counterparty", { length: 100 }), // penerima / pemberi
    // Urutan asli data impor, untuk data yang tidak bertanggal.
    sortOrder: integer("sort_order").notNull().default(0),
    ...proofColumns(),
    ...auditColumns(),
  },
  (t) => [
    index("idx_fund_transactions_entrusted_fund_id_transaction_date").on(t.entrustedFundId, t.transactionDate),
    check("ck_fund_transactions_direction", sql`${t.direction} IN ('IN', 'OUT')`),
    check("ck_fund_transactions_amount", sql`${t.amount} > 0`),
    check("ck_fund_transactions_category", inList("category", FUND_CATEGORIES)),
  ],
);

// Pinjaman dari dana titipan. Lunas dihitung dari jumlah cicilan, tidak disimpan.
export const fundLoans = pgTable(
  "fund_loans",
  {
    id: id(),
    entrustedFundId: reference("entrusted_fund_id", () => entrustedFunds.id).notNull(),
    borrowerName: varchar("borrower_name", { length: 100 }).notNull(),
    amount: rupiah("amount").notNull(),
    loanDate: calendarDate("loan_date"), // NULL hanya untuk data impor
    purpose: varchar("purpose", { length: 150 }).notNull(),
    dueDate: calendarDate("due_date"),
    ...proofColumns(),
    ...auditColumns(),
  },
  (t) => [
    index("idx_fund_loans_entrusted_fund_id").on(t.entrustedFundId),
    check("ck_fund_loans_amount", sql`${t.amount} > 0`),
  ],
);

export const loanRepayments = pgTable(
  "loan_repayments",
  {
    id: id(),
    fundLoanId: reference("fund_loan_id", () => fundLoans.id).notNull(),
    amount: rupiah("amount").notNull(),
    repaymentDate: calendarDate("repayment_date").notNull(),
    note: varchar("note", { length: 150 }),
    ...proofColumns(),
    ...auditColumns(),
  },
  (t) => [
    index("idx_loan_repayments_fund_loan_id").on(t.fundLoanId),
    check("ck_loan_repayments_amount", sql`${t.amount} > 0`),
  ],
);

// Di aset mana uang titipan disimpan (misal Rp30 juta di reksa dana saham). Hanya
// untuk suami & istri: memuat nama aset, jadi TIDAK PERNAH ditampilkan ke keluarga
// besar. Uang titipan yang tidak tercatat di sini dianggap ada di aset cair.
export const fundPlacements = pgTable(
  "fund_placements",
  {
    id: id(),
    entrustedFundId: reference("entrusted_fund_id", () => entrustedFunds.id).notNull(),
    assetAccountId: reference("asset_account_id", () => assetAccounts.id).notNull(),
    amount: rupiah("amount").notNull(),
    ...auditColumns(),
  },
  (t) => [
    uniqueIndex("uq_fund_placements_entrusted_fund_id_asset_account_id").on(t.entrustedFundId, t.assetAccountId),
    index("idx_fund_placements_asset_account_id").on(t.assetAccountId),
    check("ck_fund_placements_amount", sql`${t.amount} > 0`),
  ],
);

// Keluarga besar yang boleh MELIHAT satu dana titipan (dan hanya itu).
export const fundViewers = pgTable(
  "fund_viewers",
  {
    id: id(),
    entrustedFundId: reference("entrusted_fund_id", () => entrustedFunds.id).notNull(),
    userId: userRef("user_id").notNull(),
    createdBy: userRef("created_by"),
    createdAt: createdAt(),
    // Terakhir membuka halaman dana ini, supaya pengelola tahu siapa yang sudah melihat.
    lastSeenAt: timestamptz("last_seen_at"),
  },
  (t) => [
    uniqueIndex("uq_fund_viewers_entrusted_fund_id_user_id").on(t.entrustedFundId, t.userId),
    index("idx_fund_viewers_user_id").on(t.userId),
  ],
);

// Undangan sekali pakai lewat tautan. entrusted_fund_id terisi = undangan
// pengamat dana titipan; kosong = undangan pasangan ke Ruang Keluarga.
export const invitations = pgTable(
  "invitations",
  {
    id: id(),
    householdId: reference("household_id", () => households.id).notNull(),
    entrustedFundId: reference("entrusted_fund_id", () => entrustedFunds.id),
    inviteeName: varchar("invitee_name", { length: 100 }).notNull(),
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    expiresAt: timestamptz("expires_at").notNull(),
    acceptedAt: timestamptz("accepted_at"),
    acceptedBy: userRef("accepted_by"),
    createdBy: userRef("created_by"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("uq_invitations_token_hash").on(t.tokenHash),
    index("idx_invitations_household_id").on(t.householdId),
    index("idx_invitations_entrusted_fund_id").on(t.entrustedFundId),
  ],
);

// ---------------------------------------------------------------------------
// Log (append-only)
// ---------------------------------------------------------------------------

// Riwayat perubahan data keuangan, untuk pemilik datanya sendiri:
// - entrusted_fund_id terisi → tampil di "Riwayat" dana titipan, termasuk bagi
//   keluarga besar (catatan yang dihapus tetap terlihat di sini).
// - kosong → aset & Ruang Keluarga, hanya untuk suami & istri.
// Sengaja TIDAK digabung ke audit_logs: admin platform tidak perlu tahu isi
// keuangan pengguna.
export const activityLogs = pgTable(
  "activity_logs",
  {
    id: id(),
    householdId: reference("household_id", () => households.id).notNull(),
    entrustedFundId: reference("entrusted_fund_id", () => entrustedFunds.id),
    userId: userRef("user_id"), // NULL = akun pelaku sudah dihapus
    action: varchar("action", { length: 40 }).notNull(),
    // Kalimat ringkas tentang datanya, misal "Renovasi dapur".
    subject: varchar("subject", { length: 200 }).notNull(),
    oldValues: jsonb("old_values"),
    newValues: jsonb("new_values"),
    createdAt: createdAt(),
  },
  (t) => [
    index("idx_activity_logs_household_id_created_at").on(t.householdId, t.createdAt),
    index("idx_activity_logs_entrusted_fund_id_created_at").on(t.entrustedFundId, t.createdAt),
  ],
);

// Jejak keamanan akun: login, ganti password, dan tindakan admin platform.
// Tidak boleh memuat data keuangan (itu di activity_logs).
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: id(),
    // Pelaku. NULL bila pelakunya belum login (misalnya percobaan login gagal).
    userId: userRef("user_id"),
    action: varchar("action", { length: 100 }).notNull(),
    entityName: varchar("entity_name", { length: 50 }).notNull(),
    entityId: varchar("entity_id", { length: 36 }).notNull(),
    // jsonb (bukan json): disimpan biner sehingga bisa di-query dan di-index.
    oldValues: jsonb("old_values"),
    newValues: jsonb("new_values"),
    ipAddress: varchar("ip_address", { length: 45 }), // 45 = panjang maksimal IPv6
    createdAt: createdAt(),
  },
  (t) => [
    index("idx_audit_logs_entity_name_entity_id").on(t.entityName, t.entityId),
    index("idx_audit_logs_user_id").on(t.userId),
    index("idx_audit_logs_created_at").on(t.createdAt),
  ],
);

// Catatan error aplikasi (server dan browser): apa yang gagal, di mana, siapa
// terdampak, dan versi aplikasinya. Satu baris = satu kejadian; kejadian sama
// dikelompokkan lewat `fingerprint`. Isinya tidak boleh memuat data sensitif
// (lib/error-log.ts membersihkannya).
//
// user_id sengaja TANPA foreign key: menghapus pengguna tidak boleh
// terhambat (atau menghapus) catatan error.
export const errorLogs = pgTable(
  "error_logs",
  {
    id: id(),
    createdAt: createdAt(),
    // Kode error Next.js (sama dengan yang tampil di halaman error).
    // Null untuk error yang tidak punya kode.
    digest: varchar("digest", { length: 100 }),
    // Hash nama + pesan (angka/UUID diseragamkan) + baris stack pertama.
    fingerprint: varchar("fingerprint", { length: 40 }).notNull(),
    // SERVER_ACTION | PAGE | ROUTE | CRON | CLIENT | EXTERNAL
    source: varchar("source", { length: 20 }).notNull(),
    errorName: varchar("error_name", { length: 100 }),
    message: varchar("message", { length: 1000 }).notNull(),
    stack: text("stack"),
    // Nama fungsi/route/cron yang gagal, misal "createUser".
    actionName: varchar("action_name", { length: 150 }),
    path: varchar("path", { length: 500 }), // tanpa query string
    method: varchar("method", { length: 10 }),
    appVersion: varchar("app_version", { length: 40 }), // hash commit deploy
    userId: varchar("user_id", { length: 36 }),
    role: varchar("role", { length: 20 }),
    userAgent: varchar("user_agent", { length: 200 }),
    // Info tambahan yang aman (id data, status HTTP, kode database).
    context: jsonb("context"),
    // NEW | RESOLVED | IGNORED, diatur admin per fingerprint.
    status: varchar("status", { length: 10 }).notNull().default("NEW"),
    resolvedAt: timestamptz("resolved_at"),
    // Admin yang menandai selesai/abaikan. Tanpa FK, sama alasannya dengan user_id.
    resolverUserId: varchar("resolver_user_id", { length: 36 }),
    note: varchar("note", { length: 500 }),
  },
  (t) => [
    check("ck_error_logs_status", sql`${t.status} IN ('NEW', 'RESOLVED', 'IGNORED')`),
    check("ck_error_logs_source", sql`${t.source} IN ('SERVER_ACTION', 'PAGE', 'ROUTE', 'CRON', 'CLIENT', 'EXTERNAL')`),
    index("idx_error_logs_created_at").on(t.createdAt),
    index("idx_error_logs_fingerprint_created_at").on(t.fingerprint, t.createdAt),
    index("idx_error_logs_digest").on(t.digest),
  ],
);

// ---------------------------------------------------------------------------
// Notifikasi
// ---------------------------------------------------------------------------

// Pemberitahuan di lonceng (features/notifications): kabar sekali lewat untuk
// satu pengguna. Hilang dari lonceng setelah dibuka (read_at diisi); baris
// lama dibersihkan berkala.
export const notifications = pgTable(
  "notifications",
  {
    id: id(),
    userId: userRef("user_id").notNull(),
    // Jenis kabar, nilai KAPITAL bebas per fitur, mis. INVITATION_ACCEPTED.
    kind: varchar("kind", { length: 30 }).notNull(),
    title: varchar("title", { length: 120 }).notNull(),
    body: varchar("body", { length: 300 }),
    // Halaman tujuan di dalam aplikasi, misal "/funds/<id>".
    href: varchar("href", { length: 200 }).notNull(),
    // Pengenal kabar yang hanya boleh dikirim sekali, misal pengingat bulanan.
    // Cron yang terpanggil dua kali tidak membuat kabar ganda.
    dedupeKey: varchar("dedupe_key", { length: 80 }),
    createdAt: createdAt(),
    readAt: timestamptz("read_at"),
  },
  (t) => [
    index("idx_notifications_user_id_read_at_created_at").on(t.userId, t.readAt, t.createdAt),
    uniqueIndex("uq_notifications_user_id_dedupe_key").on(t.userId, t.dedupeKey),
  ],
);

// HP/browser yang menerima notifikasi walau aplikasinya tertutup (Web Push),
// satu baris per akun per perangkat. device_id sama dengan di tabel sessions:
// perangkat yang keluar atau dikeluarkan ikut dihapus dari sini. Sesi yang habis
// sendiri TIDAK menghapusnya, supaya keluarga yang jarang membuka aplikasi tetap
// mendapat kabar.
export const pushDevices = pgTable(
  "push_devices",
  {
    id: id(),
    userId: userRef("user_id").notNull(),
    deviceId: varchar("device_id", { length: 36 }).notNull(),
    // Alamat kirim dan kunci enkripsi yang dibuat browser.
    endpoint: varchar("endpoint", { length: 1000 }).notNull(),
    publicKey: varchar("public_key", { length: 100 }).notNull(),
    authSecret: varchar("auth_secret", { length: 50 }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("uq_push_devices_endpoint").on(t.endpoint),
    uniqueIndex("uq_push_devices_user_id_device_id").on(t.userId, t.deviceId),
    index("idx_push_devices_device_id").on(t.deviceId),
  ],
);
