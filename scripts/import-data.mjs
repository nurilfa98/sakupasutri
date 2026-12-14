// Memasukkan data awal (aset, saldo bulanan, dana titipan) dari file JSON ke Ruang
// Keluarga yang masih KOSONG. Dipakai sekali saat pindah dari Excel.
//
// Cara pakai (akunnya harus sudah terdaftar dan sudah membuat Ruang Keluarga):
//   pnpm db:import-data <email-pemilik> <file.json> --dry-run   periksa tanpa menyimpan
//   pnpm db:import-data <email-pemilik> <file.json>
//
// Bentuk file (simpan di LUAR repo, isinya data pribadi):
//   {
//     "accounts": [{ "name", "kind", "ownership", "isActive",
//                    "balances": { "2026-03-01": 1000000 } }],
//     "funds": [{ "name", "holder",
//                 "entrustedByPeriod": { "2026-03-01": 5000000 },   // opsional
//                 "transactions": [{ "direction", "amount", "description", "category", "date" }],
//                 "loans": [{ "borrowerName", "amount", "purpose", "date" }] }]
//   }
// Semua jumlah dalam rupiah utuh. `date` boleh null untuk catatan lama yang
// tanggalnya sudah tidak diketahui. Nilai kind, category, dan ownership mengikuti
// features/assets/constants.ts dan features/funds/constants.ts.

import { readFileSync } from "node:fs";
import nextEnv from "@next/env";
import postgres from "postgres";

nextEnv.loadEnvConfig(process.cwd());

const args = process.argv.slice(2).filter((arg) => arg !== "--dry-run");
const dryRun = process.argv.includes("--dry-run");
const [email, file] = args;
if (!email || !file) {
  console.error("Cara pakai: pnpm db:import-data <email-pemilik> <file.json> [--dry-run]");
  process.exit(1);
}

const data = JSON.parse(readFileSync(file, "utf8"));
const sql = postgres(process.env.DATABASE_URL);
const rupiah = (value) => `Rp${new Intl.NumberFormat("id-ID").format(value)}`;
const newId = () => crypto.randomUUID();

class DryRun extends Error {}

try {
  await sql.begin(async (tx) => {
    const [owner] = await tx`
      select u.id as user_id, m.household_id, h.name
      from users u
      join household_members m on m.user_id = u.id and m.member_role = 'OWNER'
      join households h on h.id = m.household_id
      where u.email = ${email.trim().toLowerCase()}
      for update of h`;
    if (!owner) throw new Error(`Akun ${email} belum terdaftar atau belum membuat Ruang Keluarga.`);

    const [filled] = await tx`
      select 1 from asset_accounts where household_id = ${owner.household_id}
      union all select 1 from entrusted_funds where household_id = ${owner.household_id} limit 1`;
    if (filled) throw new Error("Ruang Keluarga ini sudah berisi data. Impor dibatalkan supaya tidak ganda.");

    const actor = { created_by: owner.user_id, updated_by: owner.user_id };

    // Titipan per bulan digabung bila ada beberapa dana.
    const entrusted = new Map();
    for (const fund of data.funds ?? []) {
      for (const [period, amount] of Object.entries(fund.entrustedByPeriod ?? {})) {
        entrusted.set(period, (entrusted.get(period) ?? 0) + amount);
      }
    }

    const periodIds = new Map();
    const periods = [...new Set((data.accounts ?? []).flatMap((account) => Object.keys(account.balances)))].sort();
    for (const period of periods) {
      const id = newId();
      periodIds.set(period, id);
      await tx`insert into balance_periods ${tx({
        id,
        household_id: owner.household_id,
        period_date: period,
        entrusted_amount: entrusted.get(period) ?? null,
        ...actor,
      })}`;
    }

    const totals = new Map(periods.map((period) => [period, 0]));
    for (const [index, account] of (data.accounts ?? []).entries()) {
      const id = newId();
      await tx`insert into asset_accounts ${tx({
        id,
        household_id: owner.household_id,
        name: account.name,
        kind: account.kind,
        ownership: account.ownership,
        is_active: account.isActive ?? true,
        sort_order: index,
        ...actor,
      })}`;
      for (const [period, amount] of Object.entries(account.balances)) {
        totals.set(period, totals.get(period) + amount);
        await tx`insert into asset_balances ${tx({
          id: newId(),
          balance_period_id: periodIds.get(period),
          asset_account_id: id,
          amount,
          ...actor,
        })}`;
      }
    }

    for (const fund of data.funds ?? []) {
      const fundId = newId();
      await tx`insert into entrusted_funds ${tx({
        id: fundId,
        household_id: owner.household_id,
        name: fund.name,
        holder: fund.holder,
        ...actor,
      })}`;
      let held = 0;
      for (const [index, row] of (fund.transactions ?? []).entries()) {
        held += row.direction === "IN" ? row.amount : -row.amount;
        await tx`insert into fund_transactions ${tx({
          id: newId(),
          entrusted_fund_id: fundId,
          direction: row.direction,
          amount: row.amount,
          transaction_date: row.date ?? null,
          description: row.description,
          category: row.direction === "OUT" ? row.category : null,
          sort_order: index,
          ...actor,
        })}`;
      }
      for (const loan of fund.loans ?? []) {
        held -= loan.amount;
        await tx`insert into fund_loans ${tx({
          id: newId(),
          entrusted_fund_id: fundId,
          borrower_name: loan.borrowerName,
          amount: loan.amount,
          loan_date: loan.date ?? null,
          purpose: loan.purpose,
          ...actor,
        })}`;
      }
      if (held < 0) throw new Error(`Dana "${fund.name}" menjadi minus. Periksa lagi datanya.`);
      await tx`insert into activity_logs ${tx({
        id: newId(),
        household_id: owner.household_id,
        entrusted_fund_id: fundId,
        user_id: owner.user_id,
        action: "FUND_CREATED",
        subject: fund.name,
      })}`;
      console.log(
        `Dana "${fund.name}": ${fund.transactions?.length ?? 0} catatan, ${fund.loans?.length ?? 0} pinjaman`,
      );
      console.log(`  sisa yang dipegang ${rupiah(held)}`);
    }

    console.log(`${data.accounts?.length ?? 0} aset, ${periods.length} bulan`);
    for (const period of periods) {
      console.log(`  ${period}  kekayaan bersih ${rupiah(totals.get(period) - (entrusted.get(period) ?? 0))}`);
    }
    if (dryRun) throw new DryRun();
    console.log(`✓ Data dimasukkan ke "${owner.name}".`);
  });
} catch (error) {
  if (error instanceof DryRun) console.log("Uji coba saja, tidak ada yang disimpan.");
  else {
    console.error(error.message);
    process.exitCode = 1;
  }
} finally {
  await sql.end();
}
