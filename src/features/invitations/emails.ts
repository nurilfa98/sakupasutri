// Email undangan (opsional, bila pengundang mengisi alamat emailnya).

import "server-only";
import { PRODUCT_NAME } from "@/lib/brand";
import type { EmailMessage } from "@/lib/email";
import { composeEmail } from "@/lib/email-layout";

export function invitationEmail(input: {
  to: string;
  inviteeName: string;
  inviterName: string;
  fundName: string | null;
  householdName: string;
  url: string;
}): EmailMessage {
  return composeEmail({
    to: input.to,
    subject: `${input.inviterName} mengundang Anda ke ${PRODUCT_NAME}`,
    paragraphs: [
      `Halo ${input.inviteeName},`,
      input.fundName
        ? `${input.inviterName} mengajak Anda memantau pemakaian dana titipan "${input.fundName}".`
        : `${input.inviterName} mengajak Anda bergabung ke Ruang Keluarga "${input.householdName}".`,
    ],
    button: { label: "Buka undangan", href: input.url },
    notes: [
      "Tautan berlaku 7 hari dan hanya untuk satu orang. Jangan diteruskan ke orang lain.",
      "Tidak mengenal pengirimnya? Abaikan email ini.",
    ],
  });
}
