// Menyusun file Excel (.xlsx) dengan tampilan seragam: judul, kepala tabel
// berwarna, lebar kolom pas, angka berpemisah ribuan, dan tanggal sebagai
// tanggal sungguhan (bisa diurutkan dan disaring). Lembar berisi satu tabel
// tanpa judul tabel juga membekukan kepala tabelnya saat digulir.
//
// Teks selalu ditulis sebagai teks, bukan rumus, sehingga isian berawalan "="
// tidak dijalankan Excel.
//
// Referensi: https://gitlab.com/catamphetamine/write-excel-file

import writeXlsxFile, { type Cell, type Row, type Sheet } from "write-excel-file/node";

export type ExcelValue = string | number | null;

// money  : nominal rupiah
// change : selisih rupiah bertanda +/−, hijau bila naik, merah bila turun
// percent: porsi, diisi pecahan (0.25 = 25%)
// growth : persen naik/turun, diisi pecahan, berwarna seperti change
// date   : diisi "2026-12-24"
export type ExcelColumnType = "money" | "change" | "percent" | "growth" | "date";

export type ExcelColumn = {
  header: string;
  width: number; // kira-kira jumlah huruf
  type?: ExcelColumnType; // tanpa type = teks
};

export type ExcelTable = {
  heading?: string;
  notes?: string[]; // penjelasan kecil di bawah heading, satu baris tiap isi
  columns: ExcelColumn[];
  rows: ExcelValue[][];
  totals?: ExcelValue[][]; // baris ringkasan tebal, dipisah satu baris kosong
  changes?: ExcelValue[]; // baris selisih tepat di bawah totals, angkanya bertipe change
};

export type ExcelSheet = {
  name: string; // nama tab: maksimal 31 huruf, tanpa []:*?/\
  title: string;
  subtitle: string;
  tables: ExcelTable[]; // disusun dari atas ke bawah
  frozenColumns?: number; // kolom kiri yang tetap terlihat saat digeser
  hasFilter?: boolean; // tombol saring & urut; hanya untuk lembar satu tabel tanpa heading
};

// Nomor baris kepala tabel pada lembar satu tabel: di atasnya judul, keterangan,
// dan satu baris kosong.
const HEADER_ROW = 4;
// Excel menyesuaikan pemisah ribuan dan nama bulan dengan bahasa komputernya.
// "Rp" ditulis rapat seperti di aplikasi; selnya tetap angka, bisa dijumlahkan.
const NUMBER_FORMATS = {
  money: '"Rp"#,##0;-"Rp"#,##0;"Rp"0',
  change: '+"Rp"#,##0;-"Rp"#,##0;"Rp"0',
  percent: "0.0%",
  growth: "+0.0%;-0.0%;0.0%",
} as const;
const DATE_FORMAT = "dd mmm yyyy";
// Sama dengan warna naik/turun di aplikasi (app/globals.css).
const GAIN_COLOR = "#15703A";
const LOSS_COLOR = "#BE123C";
const NOTE_COLOR = "#5B6B68";
const BORDER = { borderColor: "#D5DDDB", borderStyle: "thin" } as const;
const HEADER_STYLE = {
  ...BORDER,
  fontWeight: "bold",
  textColor: "#FFFFFF",
  backgroundColor: "#0F766E",
  alignVertical: "center",
  height: 22,
} as const;
const TOTAL_STYLE = { fontWeight: "bold", backgroundColor: "#E6F2F0" } as const;

export async function toExcel(sheets: ExcelSheet[]): Promise<Buffer> {
  return writeXlsxFile(sheets.map(toSheet), { fontFamily: "Calibri", fontSize: 11 }).toBuffer();
}

function toSheet(sheet: ExcelSheet): Sheet<never> {
  const [first] = sheet.tables;
  const isSingle = sheet.tables.length === 1 && !first.heading && !first.notes?.length;
  // Lebar tiap kolom mengikuti tabel yang membutuhkan paling lebar.
  const widths: number[] = [];
  for (const { columns } of sheet.tables) {
    columns.forEach(({ width }, index) => (widths[index] = Math.max(widths[index] ?? 0, width)));
  }
  return {
    sheet: sheet.name,
    columns: widths.map((width) => ({ width })),
    stickyRowsCount: isSingle ? HEADER_ROW : undefined,
    stickyColumnsCount: sheet.frozenColumns,
    orientation: "landscape",
    showGridLines: false,
    autoFilter:
      isSingle && sheet.hasFilter
        ? {
            from: { row: HEADER_ROW, column: 1 },
            to: { row: HEADER_ROW + first.rows.length, column: first.columns.length },
          }
        : undefined,
    data: [
      [{ value: sheet.title, fontSize: 14, fontWeight: "bold" }],
      [{ value: sheet.subtitle, textColor: NOTE_COLOR }],
      ...sheet.tables.flatMap((table) => [[], ...tableRows(table)]),
    ],
  };
}

function tableRows({ heading, notes = [], columns, rows, totals = [], changes }: ExcelTable): Row[] {
  const line = (values: ExcelValue[], isTotal?: boolean, type?: "change") =>
    columns.map((column, index) => cell(values[index] ?? null, type ?? column.type, isTotal));
  return [
    ...(heading ? [[{ value: heading, fontSize: 12, fontWeight: "bold" as const }]] : []),
    ...notes.map((note) => [{ value: note, textColor: NOTE_COLOR }]),
    columns.map(({ header, type }) => ({ value: header, align: type ? "right" : "left", ...HEADER_STYLE })),
    ...rows.map((row) => line(row)),
    ...(totals.length > 0 ? [[], ...totals.map((row) => line(row, true))] : []),
    ...(changes ? [line(changes, true, "change")] : []),
  ];
}

// Sel kosong tetap diberi garis supaya tabelnya utuh.
function cell(value: ExcelValue, type: ExcelColumnType | undefined, isTotal?: boolean): Cell {
  const base = { ...BORDER, ...(isTotal ? TOTAL_STYLE : {}), alignVertical: "top" } as const;
  if (value === null || value === "") return { ...base };
  if (typeof value === "number") {
    const numberType = type === undefined || type === "date" ? "money" : type;
    const number = { ...base, value, type: Number, format: NUMBER_FORMATS[numberType] };
    if (numberType !== "change" && numberType !== "growth") return number;
    const textColor = value > 0 ? GAIN_COLOR : value < 0 ? LOSS_COLOR : undefined;
    return { ...number, textColor, fontWeight: "bold" };
  }
  if (type === "date") {
    return { ...base, value: new Date(`${value}T00:00:00Z`), type: Date, format: DATE_FORMAT };
  }
  return { ...base, value, type: String, wrap: true };
}
