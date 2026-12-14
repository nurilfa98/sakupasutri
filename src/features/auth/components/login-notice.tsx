// Pesan di halaman masuk menurut /login?reason=…

import { InfoIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

const NOTICES: Record<string, string> = {
  // Cookie masih ada tetapi sesinya sudah tidak berlaku (lib/auth/dal.ts).
  ended: "Sesi Anda berakhir. Silakan masuk lagi.",
  "password-reset": "Password baru tersimpan. Silakan masuk dengan password baru Anda.",
  google: "Masuk dengan Google gagal. Coba lagi, atau masuk dengan email dan password.",
  inactive: "Akun Anda dinonaktifkan.",
};

export function LoginNotice({ reason }: { reason: string | undefined }) {
  const message = reason ? NOTICES[reason] : undefined;
  if (!message) return null;
  return (
    <Alert>
      <InfoIcon />
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}
