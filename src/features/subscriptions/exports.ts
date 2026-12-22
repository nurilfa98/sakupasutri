// Isi file unduhan data milik satu Ruang Keluarga. Pemanggil wajib memakai
// household dari features/households/access.ts.

import "server-only";
import { ASSET_KIND_LABELS, OWNERSHIP_LABELS, OWNERSHIPS, type AssetKind } from "@/features/assets/constants";
import { listAssets, type AssetAccount } from "@/features/assets/queries";
import { listPeriodSummaries } from "@/features/balances/queries";
import { FUND_CATEGORY_LABELS } from "@/features/funds/constants";
import { summarizeFunds } from "@/features/funds/ledger";
import { listFunds, listLoans, listRepayments, listTransactions } from "@/features/funds/queries";
import type { Household } from "@/features/households/access";
import { formatDateOnly, zonedDateString } from "@/lib/dates";
import type { ExcelColumn, ExcelSheet, ExcelValue } from "@/lib/excel";
import { shortMonth } from "@/lib/periods";

const subtitleOf = (household: Household) =>
  `${household.name} · Diunduh ${formatDateOnly(zonedDateString(new Date()))}`;

const sumOf = (values: ExcelValue[]) =>
  values.reduce<number>((total, value) => total + (typeof value === "number" ? value : 0), 0);

type Period = Awaited<ReturnType<typeof listPeriodSummaries>>[number];

// Satu tahun yang punya catatan. Perubahannya dihitung dari bulan tercatat
// terakhir sebelum tahun itu; tahun pertama dari catatan pertamanya.
type Year = { year: string; periods: Period[]; base: Period; end: Period };

const monthLabel = ({ period }: Period) => `${shortMonth(period)} ${period.slice(0, 4)}`;
const monthIndex = ({ period }: Period) => Number(period.slice(0, 4)) * 12 + Number(period.slice(5, 7));
const amountOf = (period: Period, assetId: string) =>
  period.accounts.find((account) => account.accountId === assetId)?.amount ?? null;

// Dari tahun terbaru.
function groupByYear(periods: Period[]): Year[] {
  const years = [...new Set(periods.map(({ period }) => period.slice(0, 4)))].reverse();
  return years.map((year) => {
    const inYear = periods.filter(({ period }) => period.startsWith(year));
    const before = periods.filter(({ period }) => period.slice(0, 4) < year);
    return { year, periods: inYear, base: before.at(-1) ?? inYear[0], end: inYear[inYear.length - 1] };
  });
}

// Lembar "Ringkasan" paling kiri, lalu satu lembar per tahun dari yang terbaru.
export async function exportAssets(household: Household): Promise<ExcelSheet[]> {
  const [assets, periods] = await Promise.all([listAssets(household.id), listPeriodSummaries(household.id)]);
  // Urutannya sama dengan halaman Aset: suami, istri, lalu bersama.
  const sorted = [...assets].sort((a, b) => OWNERSHIPS.indexOf(a.ownership) - OWNERSHIPS.indexOf(b.ownership));
  const subtitle = subtitleOf(household);
  const assetColumns: ExcelColumn[] = [
    { header: "Aset", width: 30 },
    { header: "Milik", width: 11 },
    { header: "Jenis", width: 24 },
  ];
  const describe = (asset: (typeof sorted)[number]) => [
    asset.name,
    OWNERSHIP_LABELS[asset.ownership],
    ASSET_KIND_LABELS[asset.kind],
  ];

  if (periods.length === 0) {
    return [
      {
        name: "Ringkasan",
        title: "Daftar aset",
        subtitle: `${subtitle} · Belum ada saldo yang dicatat`,
        tables: [{ columns: assetColumns, rows: sorted.map(describe) }],
      },
    ];
  }

  const years = groupByYear(periods);
  // Aset yang belum pernah punya saldo ikut di lembar tahun terbaru saja.
  const recorded = new Set(periods.flatMap((period) => period.accounts.map((account) => account.accountId)));

  const yearSheets = years.map(({ year, periods: months }, position): ExcelSheet => {
    const listed = sorted.filter(
      (asset) =>
        months.some((month) => amountOf(month, asset.id) !== null) || (position === 0 && !recorded.has(asset.id)),
    );
    const total = (label: string, pick: (period: Period) => number) => [label, null, null, ...months.map(pick)];
    return {
      name: year,
      title: `Aset & saldo ${year} (per tanggal 1)`,
      subtitle,
      tables: [
        {
          columns: [
            ...assetColumns,
            ...months.map((month): ExcelColumn => ({ header: monthLabel(month), width: 19, type: "money" })),
          ],
          rows: listed.map((asset) => [...describe(asset), ...months.map((month) => amountOf(month, asset.id))]),
          totals: [
            total("Total aset", (period) => period.assets),
            total("Dikurangi dana titipan", (period) => -period.entrusted),
            total("Kekayaan bersih", (period) => period.net),
          ],
          // Selisih kekayaan bersih dari bulan tercatat sebelumnya, sama dengan di halaman Aset.
          changes: [
            "Perkembangan",
            null,
            null,
            ...months.map((month) => {
              const previous = periods[periods.indexOf(month) - 1];
              return previous ? month.net - previous.net : null;
            }),
          ],
        },
      ],
      frozenColumns: 1,
    };
  });

  return [summarySheet(sorted, years, subtitle), ...yearSheets];
}

function summarySheet(assets: AssetAccount[], years: Year[], subtitle: string): ExcelSheet {
  const [current] = years;
  const latest = current.end;
  const first = years[years.length - 1].base;
  const money = (header: string): ExcelColumn => ({ header, width: 19, type: "money" });
  const change = (header: string): ExcelColumn => ({ header, width: 19, type: "change" });

  const perYear = years.map(({ year, base, end }) => {
    const months = monthIndex(end) - monthIndex(base);
    const netChange = end.net - base.net;
    return [
      year,
      monthLabel(end),
      end.assets,
      months > 0 ? end.assets - base.assets : null,
      end.entrusted,
      end.net,
      months > 0 ? netChange : null,
      months > 0 && base.net > 0 ? netChange / base.net : null,
      months > 0 ? Math.round(netChange / months) : null,
    ];
  });

  const byKind = new Map<AssetKind, number>();
  for (const { kind, amount } of latest.accounts) byKind.set(kind, (byKind.get(kind) ?? 0) + amount);

  const perAsset = assets
    .map((asset) => ({ asset, before: amountOf(current.base, asset.id), now: amountOf(latest, asset.id) }))
    .filter(({ before, now }) => before !== null || now !== null)
    .map(({ asset, before, now }) => ({ asset, before, now, delta: (now ?? 0) - (before ?? 0) }))
    .sort((a, b) => b.delta - a.delta);

  return {
    name: "Ringkasan",
    title: "Ringkasan perkembangan aset",
    subtitle,
    tables: [
      {
        heading: "Perkembangan per tahun",
        note: `Dibandingkan dengan bulan tercatat terakhir tahun sebelumnya; tahun pertama dengan catatan ${monthLabel(first)}.`,
        columns: [
          { header: "Tahun", width: 30 },
          { header: "Data sampai", width: 14 },
          money("Total aset"),
          change("Perubahan aset"),
          money("Dana titipan"),
          money("Kekayaan bersih"),
          change("Perubahan bersih"),
          { header: "Pertumbuhan", width: 15, type: "growth" },
          change("Rata-rata per bulan"),
        ],
        rows: perYear,
      },
      {
        heading: "Kekayaan bersih per pemilik (akhir tiap tahun)",
        note: "Bagian suami dan istri sudah dikurangi dana titipan yang dipegang.",
        columns: [
          { header: "Tahun", width: 30 },
          ...OWNERSHIPS.map((ownership) => money(OWNERSHIP_LABELS[ownership])),
          money("Kekayaan bersih"),
        ],
        rows: years.map(({ year, end }) => [year, ...OWNERSHIPS.map((owner) => end.byOwnership[owner]), end.net]),
      },
      {
        heading: `Komposisi aset per jenis (${monthLabel(latest)})`,
        columns: [{ header: "Jenis", width: 30 }, money("Nilai"), { header: "Porsi", width: 12, type: "percent" }],
        rows: [...byKind]
          .sort((a, b) => b[1] - a[1])
          .map(([kind, amount]) => [
            ASSET_KIND_LABELS[kind],
            amount,
            latest.assets > 0 ? amount / latest.assets : null,
          ]),
        totals: [["Total aset", latest.assets, latest.assets > 0 ? 1 : null]],
      },
      {
        heading: `Perubahan per aset (${monthLabel(current.base)} ke ${monthLabel(latest)})`,
        note: "Diurutkan dari kenaikan terbesar. Sel kosong = tidak ada saldo di bulan itu.",
        columns: [
          { header: "Aset", width: 30 },
          { header: "Milik", width: 11 },
          money(monthLabel(current.base)),
          money(monthLabel(latest)),
          change("Perubahan"),
        ],
        rows: perAsset.map(({ asset, before, now, delta }) => [
          asset.name,
          OWNERSHIP_LABELS[asset.ownership],
          before,
          now,
          delta,
        ]),
      },
    ],
    frozenColumns: 1,
  };
}

// Lembar "Ringkasan" berisi posisi tiap dana, lembar "Catatan" berisi satu baris
// per catatan. Di lembar Catatan, total "Masuk" dikurangi "Keluar" = uang yang
// dipegang.
export async function exportFunds(household: Household): Promise<ExcelSheet[]> {
  const funds = await listFunds(household.id);
  const summaries = await summarizeFunds(funds.map((fund) => fund.id));
  const records = (await Promise.all(funds.map((fund) => listRecords(fund.id, fund.name)))).flat();

  const overview = funds.map((fund) => {
    const summary = summaries.get(fund.id)!;
    return [
      fund.name,
      OWNERSHIP_LABELS[fund.holder],
      summary.received,
      summary.spent,
      summary.lent,
      summary.repaid,
      summary.outstanding,
      summary.held,
    ];
  });
  const received = sumOf(records.map((row) => row[7]));
  const spent = sumOf(records.map((row) => row[8]));
  const subtitle = subtitleOf(household);

  return [
    {
      name: "Ringkasan",
      title: "Ringkasan dana titipan",
      subtitle,
      tables: [
        {
          columns: [
            { header: "Dana", width: 30 },
            { header: "Dipegang oleh", width: 15 },
            { header: "Uang masuk", width: 19, type: "money" },
            { header: "Uang keluar", width: 19, type: "money" },
            { header: "Dipinjamkan", width: 19, type: "money" },
            { header: "Cicilan kembali", width: 19, type: "money" },
            { header: "Masih dipinjam", width: 19, type: "money" },
            { header: "Uang dipegang", width: 19, type: "money" },
          ],
          rows: overview,
          totals:
            overview.length > 0
              ? [["Total", null, ...[2, 3, 4, 5, 6, 7].map((index) => sumOf(overview.map((row) => row[index])))]]
              : [],
        },
      ],
      frozenColumns: 1,
    },
    {
      name: "Catatan",
      title: "Catatan dana titipan",
      subtitle,
      tables: [
        {
          columns: [
            { header: "Dana", width: 24 },
            { header: "Tanggal", width: 14, type: "date" },
            { header: "Jenis", width: 14 },
            { header: "Keterangan", width: 40 },
            { header: "Kategori", width: 17 },
            { header: "Nama", width: 22 },
            { header: "Jatuh tempo", width: 14, type: "date" },
            { header: "Masuk", width: 19, type: "money" },
            { header: "Keluar", width: 19, type: "money" },
          ],
          rows: records,
          totals:
            records.length > 0
              ? [
                  ["Total", null, null, null, null, null, null, received, spent],
                  ["Uang dipegang", null, null, null, null, null, null, received - spent, null],
                ]
              : [],
        },
      ],
      hasFilter: records.length > 0,
    },
  ];
}

// Semua catatan satu dana, dari yang paling lama. Data impor tanpa tanggal
// berada paling atas, menurut urutan aslinya.
async function listRecords(fundId: string, fundName: string): Promise<ExcelValue[][]> {
  const [transactions, loans] = await Promise.all([listTransactions(fundId), listLoans(fundId)]);
  const repayments = await listRepayments(loans.map((loan) => loan.id));
  const loanById = new Map(loans.map((loan) => [loan.id, loan]));
  // Query mengurutkan dari yang terbaru, jadi yang bertanggal dibalik.
  const ordered = [
    ...transactions.filter((item) => item.transactionDate === null),
    ...transactions.filter((item) => item.transactionDate !== null).reverse(),
  ];

  const records = [
    ...ordered.map((item) => {
      const isIn = item.direction === "IN";
      return [
        fundName,
        item.transactionDate,
        isIn ? "Uang masuk" : "Uang keluar",
        item.description,
        item.category && FUND_CATEGORY_LABELS[item.category],
        item.counterparty,
        null,
        isIn ? item.amount : null,
        isIn ? null : item.amount,
      ];
    }),
    ...[...loans]
      .reverse()
      .map((loan) => [
        fundName,
        loan.loanDate,
        "Pinjaman",
        loan.purpose,
        null,
        loan.borrowerName,
        loan.dueDate,
        null,
        loan.amount,
      ]),
    ...[...repayments].reverse().map((item) => {
      const loan = loanById.get(item.fundLoanId)!;
      return [
        fundName,
        item.repaymentDate,
        "Cicilan",
        item.note ?? `Cicilan: ${loan.purpose}`,
        null,
        loan.borrowerName,
        null,
        item.amount,
        null,
      ];
    }),
  ];
  // Urutan stabil: pada tanggal yang sama, pinjaman tercatat sebelum cicilannya.
  const dateOf = (row: ExcelValue[]) => String(row[1] ?? "");
  return records.sort((a, b) => dateOf(a).localeCompare(dateOf(b)));
}
