// Baris hak cipta di halaman masuk/daftar. Nama perusahaan membuka situsnya di
// tab baru. Tanpa versi aplikasi (versi ada di menu Akun).

import { COMPANY_NAME, COMPANY_URL, COPYRIGHT_YEAR } from "@/lib/brand";

export function CompanyCopyright({ className }: { className?: string }) {
  return (
    <p className={className}>
      © {COPYRIGHT_YEAR}{" "}
      <a
        href={COMPANY_URL}
        target="_blank"
        rel="noopener noreferrer"
        // pointer-events-auto: induknya di halaman masuk PC sengaja tidak menerima klik.
        className="pointer-events-auto font-medium underline-offset-4 hover:underline"
      >
        {COMPANY_NAME}
      </a>
    </p>
  );
}
