// Membuat atau mengangkat akun SUPERADMIN, yaitu admin platform (menu Pengguna,
// Audit Log, Error Log). Role ini tidak bisa diberikan dari UI dan hanya boleh
// ada SATU. Akun admin tidak punya Ruang Keluarga dan tidak bisa mencatat
// keuangan; untuk itu pakai akun lain yang didaftarkan seperti biasa.
//
// Cara pakai (setelah pnpm db:migrate):
//   Buat akun baru      : pnpm db:create-superadmin admin@contoh.com passwordRahasia "Nama Anda"
//   Angkat akun yang ada: pnpm db:create-superadmin akun-anda@contoh.com
//                         (hanya bila belum punya Ruang Keluarga / dana yang dipantau)
//
// Password yang diketik di terminal tersimpan di riwayat shell. Setelah masuk,
// ganti lewat menu Akun → Keamanan.

import nextEnv from "@next/env";
import bcrypt from "bcryptjs";
import postgres from "postgres";

nextEnv.loadEnvConfig(process.cwd());

const [rawEmail, password, fullName = "Superadmin"] = process.argv.slice(2);

if (!rawEmail) {
  console.error('Cara pakai: pnpm db:create-superadmin <email> [<password> ["Nama Lengkap"]]');
  process.exit(1);
}
if (password !== undefined && password.length < 8) {
  console.error("Password minimal 8 karakter.");
  process.exit(1);
}

const email = rawEmail.trim().toLowerCase();
const sql = postgres(process.env.DATABASE_URL);

function fail(message) {
  console.error(message);
  process.exitCode = 1;
}

try {
  // Dijaga juga oleh uq_users_role_superadmin di database.
  const [superadmin] = await sql`select email from users where role = 'SUPERADMIN' limit 1`;
  const [existing] = await sql`
    select id,
      exists (select 1 from household_members m where m.user_id = users.id)
        or exists (select 1 from fund_viewers v where v.user_id = users.id) as uses_finance
    from users where email = ${email} limit 1`;

  if (superadmin) {
    fail("Akun superadmin sudah ada. Hanya satu akun superadmin yang diizinkan.");
  } else if (existing && password) {
    fail(`Email ${email} sudah terdaftar. Jalankan tanpa password untuk mengangkat akun itu.`);
  } else if (existing?.uses_finance) {
    fail(`${email} dipakai untuk mencatat atau memantau keuangan. Pakai email lain untuk akun admin.`);
  } else if (existing) {
    await sql`update users set role = 'SUPERADMIN', updated_at = now() where id = ${existing.id}`;
    console.log(`✓ ${email} sekarang menjadi SUPERADMIN. Data akunnya tidak berubah.`);
  } else if (!password) {
    fail(`Email ${email} belum terdaftar. Sertakan password untuk membuat akun baru.`);
  } else {
    // Cost 12, sama dengan src/lib/auth/password.ts
    const passwordHash = await bcrypt.hash(password, 12);
    await sql`
      insert into users (id, full_name, email, password_hash, role, email_verified_at)
      values (${crypto.randomUUID()}, ${fullName}, ${email}, ${passwordHash}, 'SUPERADMIN', now())`;
    console.log(`✓ Akun SUPERADMIN dibuat: ${email}`);
  }
} finally {
  await sql.end();
}
