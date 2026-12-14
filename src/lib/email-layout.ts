// Tampilan bersama semua email aplikasi: judul, kalimat, tombol, lalu catatan
// kecil. Menghasilkan versi HTML dan teks polos dari isi yang sama.
//
// Email dibuat dengan gaya inline karena aplikasi email membuang <style>.

import "server-only";
import { PRODUCT_NAME } from "@/lib/brand";
import { escapeHtml, type EmailMessage } from "@/lib/email";
import { env } from "@/lib/env";

type EmailContent = {
  to: string;
  subject: string;
  paragraphs: string[];
  rows?: [label: string, value: string][];
  button?: { label: string; href: string };
  notes?: string[];
};

export function appUrl(path: string) {
  return new URL(path, env.NEXT_PUBLIC_APP_URL).toString();
}

export function composeEmail({ to, subject, paragraphs, rows = [], button, notes = [] }: EmailContent): EmailMessage {
  const text = [
    ...paragraphs,
    ...(rows.length > 0 ? [rows.map(([label, value]) => `${label}: ${value}`).join("\n")] : []),
    ...(button ? [`${button.label}:\n${button.href}`] : []),
    ...notes,
    PRODUCT_NAME,
  ].join("\n\n");

  const table = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:4px 12px 4px 0;color:#5A6663;">${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`,
    )
    .join("");

  const html = `
<div style="background:#FAFAF7;padding:24px;font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#17211F;">
  <div style="max-width:480px;margin:0 auto;background:#FFFFFF;border:1px solid #E4E7E1;border-radius:16px;padding:24px;">
    <p style="margin:0 0 16px;font-size:18px;font-weight:bold;color:#0F766E;">${escapeHtml(PRODUCT_NAME)}</p>
    ${paragraphs.map((line) => `<p style="margin:0 0 16px;">${escapeHtml(line)}</p>`).join("")}
    ${table ? `<table style="border-collapse:collapse;margin:0 0 16px;">${table}</table>` : ""}
    ${
      button
        ? `<p style="margin:0 0 16px;"><a href="${escapeHtml(button.href)}" style="display:inline-block;background:#0F766E;color:#FFFFFF;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:12px;">${escapeHtml(button.label)}</a></p>
    <p style="margin:0 0 16px;font-size:13px;color:#5A6663;word-break:break-all;">Tombol tidak bisa dibuka? Salin alamat ini ke browser: ${escapeHtml(button.href)}</p>`
        : ""
    }
    ${notes.map((line) => `<p style="margin:0 0 8px;font-size:13px;color:#5A6663;">${escapeHtml(line)}</p>`).join("")}
  </div>
</div>`;

  return { to, subject, text, html };
}
