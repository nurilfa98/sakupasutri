// Menyusun file CSV yang langsung rapi saat dibuka di Excel berbahasa Indonesia:
// pemisah titik koma, akhir baris CRLF, dan BOM supaya hurufnya terbaca benar.

export type CsvValue = string | number | null;

export function toCsv(rows: CsvValue[][]): string {
  return `\uFEFF${rows.map((row) => row.map(cell).join(";")).join("\r\n")}\r\n`;
}

function cell(value: CsvValue): string {
  if (value === null) return "";
  if (typeof value === "number") return String(value);
  // Teks berawalan = + - @ dijalankan Excel sebagai rumus. Tanda kutip di depan
  // membuatnya tetap teks. https://owasp.org/www-community/attacks/CSV_Injection
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[";\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
